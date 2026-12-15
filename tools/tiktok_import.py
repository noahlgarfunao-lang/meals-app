#!/usr/bin/env python3
"""
Importador de recetas en vídeo (TikTok u otros) -> base de datos de Meals.

Por cada vídeo:
  1. descarga (si le das URLs) con yt-dlp, junto con el texto/descripción del vídeo
  2. saca fotogramas con ffmpeg (y elige uno como foto de la receta)
  3. transcribe el audio con faster-whisper (si está instalado)
  4. Claude lee fotogramas + descripción + transcripción y devuelve la receta estructurada
  5. la sube a la app por la API de administrador (foto, ingredientes, pasos, macros, sección Fit/Cheet)

Requisitos:  pip install requests anthropic yt-dlp faster-whisper   (+ ffmpeg instalado)
Variables:   ANTHROPIC_API_KEY, LM_URL (def. http://localhost:3000), LM_ADMIN_TOKEN (el mismo ADMIN_TOKEN del servidor)

Uso:
  python tools/tiktok_import.py --urls enlaces.txt          # un enlace de TikTok por línea
  python tools/tiktok_import.py --folder ./videos           # vídeos .mp4 ya descargados
  python tools/tiktok_import.py --urls enlaces.txt --dry-run   # solo muestra el JSON, no sube nada
"""
import argparse, base64, glob, json, os, re, subprocess, sys, tempfile
import requests

LM_URL = os.environ.get("LM_URL", "http://localhost:3000").rstrip("/")
TOKEN = os.environ.get("LM_ADMIN_TOKEN", "")
MODEL = os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-4-5")
N_FRAMES = 6

SYSTEM = """Eres nutricionista y editor de recetas. Recibes fotogramas de un vídeo de cocina, su descripción y la transcripción del audio.
Devuelve SOLO un JSON con esta forma (en español de España):
{"title": str, "section": "fit"|"cheat", "meal": "desayuno"|"comida"|"cena"|"snack", "description": str (1-2 frases),
 "emoji": str, "ingredients": [{"name": str, "qty": number|null, "unit": str}], "steps": [str],
 "kcal": int, "protein": int, "carbs": int, "fat": int  (por ración, estimados),
 "time_min": int, "servings": int, "fit_alt_id": int|null, "photo_frame": int (índice 0-based del fotograma donde mejor se ve el plato terminado)}
Reglas: "cheat" si es un capricho (frito, mucho queso/azúcar, >750 kcal por ración); "fit" si es equilibrado.
Si es cheat, elige fit_alt_id de la lista de recetas Fit que te paso (la más parecida) o null.
No inventes ingredientes que no se vean ni se oigan; si dudas de una cantidad, usa qty null. Pasos claros y numerados mentalmente."""


def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout


def download(url, outdir):
    run(["yt-dlp", "-o", os.path.join(outdir, "video.%(ext)s"), "--write-info-json", "--no-playlist", url])
    video = next(p for p in glob.glob(os.path.join(outdir, "video.*")) if not p.endswith(".json"))
    info = {}
    j = os.path.join(outdir, "video.info.json")
    if os.path.exists(j):
        info = json.load(open(j, encoding="utf-8"))
    return video, (info.get("description") or info.get("title") or ""), info.get("webpage_url", url)


def frames(video, outdir):
    dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).strip() or 10)
    paths = []
    for i in range(N_FRAMES):
        t = dur * (i + 0.5) / N_FRAMES
        p = os.path.join(outdir, f"f{i}.jpg")
        run(["ffmpeg", "-y", "-ss", f"{t:.2f}", "-i", video, "-frames:v", "1", "-vf", "scale=720:-2", "-q:v", "3", p])
        paths.append(p)
    return paths


def transcribe(video):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return ""
    segs, _ = WhisperModel("small", compute_type="int8").transcribe(video, language="es")
    return " ".join(s.text.strip() for s in segs)


def fit_list():
    try:
        r = requests.get(f"{LM_URL}/api/recipes?section=fit", timeout=15).json()
        return [{"id": x["id"], "title": x["title"]} for x in r["recipes"]]
    except Exception:
        return []


def ask_claude(frame_paths, caption, transcript, fits):
    import anthropic
    content = []
    for i, p in enumerate(frame_paths):
        content.append({"type": "text", "text": f"Fotograma {i}:"})
        content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(open(p, "rb").read()).decode()}})
    content.append({"type": "text", "text": f"Descripción del vídeo:\n{caption}\n\nTranscripción:\n{transcript}\n\nRecetas Fit disponibles:\n{json.dumps(fits, ensure_ascii=False)}"})
    msg = anthropic.Anthropic().messages.create(model=MODEL, max_tokens=2500, system=SYSTEM, messages=[{"role": "user", "content": content}])
    text = msg.content[0].text
    return json.loads(text[text.index("{"): text.rindex("}") + 1])


def upload(recipe, photo, source):
    recipe["source_url"] = source
    files = {"image": ("foto.jpg", open(photo, "rb"), "image/jpeg")}
    r = requests.post(f"{LM_URL}/api/admin/recipes", headers={"x-admin-token": TOKEN}, data={"data": json.dumps(recipe, ensure_ascii=False)}, files=files, timeout=60)
    if r.status_code == 409:
        print("   · ya existía, se omite")
    elif not r.ok:
        raise RuntimeError(f"{r.status_code} {r.text}")
    else:
        print(f"   ✓ subida como receta #{r.json()['id']}")


def process(video, caption, source, fits, dry):
    with tempfile.TemporaryDirectory() as tmp:
        fr = frames(video, tmp)
        recipe = ask_claude(fr, caption, transcribe(video), fits)
        best = fr[min(max(int(recipe.pop("photo_frame", 0)), 0), len(fr) - 1)]
        print(f"   → {recipe['title']} [{recipe['section']}] {recipe.get('kcal')} kcal")
        if dry:
            print(json.dumps(recipe, ensure_ascii=False, indent=2))
        else:
            upload(recipe, best, source)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--urls"); ap.add_argument("--folder"); ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    if not (a.urls or a.folder):
        ap.error("indica --urls o --folder")
    if not a.dry_run and not TOKEN:
        sys.exit("Falta LM_ADMIN_TOKEN")
    fits = fit_list()
    jobs = []
    if a.urls:
        jobs += [("url", u.strip()) for u in open(a.urls, encoding="utf-8") if u.strip() and not u.startswith("#")]
    if a.folder:
        jobs += [("file", p) for p in sorted(glob.glob(os.path.join(a.folder, "*.mp4")))]
    for kind, ref in jobs:
        print(f"• {ref}")
        try:
            if kind == "url":
                with tempfile.TemporaryDirectory() as d:
                    video, caption, source = download(ref, d)
                    process(video, caption, source, fits, a.dry_run)
            else:
                cap = os.path.splitext(ref)[0] + ".txt"  # opcional: texto del vídeo junto al mp4
                process(ref, open(cap, encoding="utf-8").read() if os.path.exists(cap) else os.path.basename(ref), None, fits, a.dry_run)
        except Exception as e:
            print(f"   ✗ {e}")


if __name__ == "__main__":
    main()
