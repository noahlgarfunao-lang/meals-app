# Meals

Web app de recetas **Fit** y **Cheet Meal**: cuentas con verificación de email y recuperar contraseña, foto de perfil, valoraciones 1–5,
guardados, colecciones anidadas, **edición de tu propia versión de cada receta guardada (con "revertir al original")**, planings semanales
(a mano, algoritmo o IA), lista de la compra, niveles (Starter → Champ → Star → Legend) y PRO.

## En local (Windows: doble clic en INICIAR-WINDOWS.bat · Mac/Linux: ./iniciar.sh)
```bash
npm install
npm run seed     # 12 recetas Fit + 8 Cheet Meal de ejemplo
npm start        # http://localhost:3000
npm test         # 46 comprobaciones de la API
```
Sin `SMTP_URL`, los emails (verificación, recuperar contraseña) se imprimen en la consola del servidor.

## Publicarla con HTTPS y dominio (casi automático)
Necesitas (1) un servidor Ubuntu/Debian con IP pública (un VPS de 5 €/mes basta), (2) un dominio con un registro **A** hacia esa IP,
(3) una cuenta de email transaccional (Resend, Brevo, Mailgun… te dan una URL SMTP y los registros DNS SPF/DKIM).
```bash
git clone <tu-repo> meals && cd meals
sudo ./deploy/setup.sh meals.tudominio.com tu@email.com "smtps://usuario:clave@smtp.proveedor.com:465" "Meals <no-reply@tudominio.com>"
```
El script instala Docker, genera los secretos, levanta la app con **Caddy** (certificado HTTPS de Let's Encrypt, se pide y renueva solo),
carga las recetas de ejemplo y programa una copia de seguridad diaria. Actualizar: `git pull && docker compose up -d --build`.

## Importar recetas de TikTok
`tools/tiktok_import.py` (instrucciones en su cabecera). Usa el `ADMIN_TOKEN` que imprime `setup.sh`:
```bash
export LM_URL=https://meals.tudominio.com LM_ADMIN_TOKEN=... ANTHROPIC_API_KEY=sk-...
python tools/tiktok_import.py --urls enlaces.txt --dry-run   # revisar
python tools/tiktok_import.py --urls enlaces.txt
```

## Diseño y marca
Colores y tipografías: variables CSS al inicio de `public/css/app.css` (las mismas que en Foundations de Figma).
Logo: `public/img/logo-wordmark.png` (cabecera), `icon-*.png`, `favicon.png`, `apple-touch-icon.png` y `manifest.webmanifest` (instalable en el móvil).

## Variables de entorno
`PORT`, `DATA_DIR`, `APP_URL`, `DOMAIN`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_TOKEN`, `SMTP_URL`, `MAIL_FROM`, `ANTHROPIC_API_KEY`. Ver `.env.example`.

## Pendiente
Cobro real de PRO (Stripe).
