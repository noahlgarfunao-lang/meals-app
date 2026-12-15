#!/usr/bin/env bash
# Despliegue de Meals en un servidor Ubuntu/Debian limpio, con HTTPS automático.
#   sudo ./deploy/setup.sh meals.tudominio.com tu@email.com "smtps://usuario:clave@smtp.proveedor.com:465" "Meals <no-reply@tudominio.com>"
# Antes: el DNS del dominio (registro A) debe apuntar a la IP de este servidor.
set -euo pipefail
cd "$(dirname "$0")/.."

DOMAIN="${1:-}"; ADMIN_EMAIL="${2:-}"; SMTP_URL="${3:-}"; MAIL_FROM="${4:-Meals <no-reply@${1:-localhost}>}"
[ -n "$DOMAIN" ] || { echo "Uso: sudo ./deploy/setup.sh <dominio> [email-admin] [smtp-url] [remitente]"; exit 1; }
[ "$(id -u)" -eq 0 ] || { echo "Ejecútalo con sudo"; exit 1; }

if ! command -v docker >/dev/null; then
  echo "→ Instalando Docker…"; curl -fsSL https://get.docker.com | sh
fi

if [ ! -f .env ]; then
  echo "→ Creando .env con secretos aleatorios…"
  cat > .env <<ENV
DOMAIN=$DOMAIN
JWT_SECRET=$(openssl rand -hex 32)
ADMIN_TOKEN=$(openssl rand -hex 24)
ADMIN_EMAIL=$ADMIN_EMAIL
SMTP_URL=$SMTP_URL
MAIL_FROM=$MAIL_FROM
ANTHROPIC_API_KEY=
ENV
  chmod 600 .env
else
  echo "→ .env ya existe, no se toca"
fi

if command -v ufw >/dev/null && ufw status | grep -q active; then ufw allow 80,443/tcp >/dev/null; ufw allow 443/udp >/dev/null; fi

echo "→ Construyendo y arrancando…"
docker compose up -d --build
docker compose exec -T app node seed.js || true

# Copia de seguridad diaria (conserva 14)
BACKUPS=/var/backups/meals
mkdir -p "$BACKUPS"
cat > /etc/cron.daily/meals-backup <<CRON
#!/bin/sh
cd $(pwd) && docker compose exec -T app sh -c 'rm -f /app/data/backup.db; node --disable-warning=ExperimentalWarning -e "new (require(\"node:sqlite\").DatabaseSync)(\"/app/data/leanmeals.db\").exec(\"VACUUM INTO \x27/app/data/backup.db\x27\")"' \
 && docker compose cp app:/app/data/backup.db $BACKUPS/meals-\$(date +%F).db \
 && ls -1t $BACKUPS/meals-*.db | tail -n +15 | xargs -r rm
CRON
chmod +x /etc/cron.daily/meals-backup

echo
echo "✓ Listo. En 1-2 minutos estará en https://$DOMAIN (el certificado se pide y renueva solo)."
echo "  Token del importador de TikTok: $(grep ^ADMIN_TOKEN .env | cut -d= -f2)"
[ -n "$SMTP_URL" ] || echo "  ⚠ Sin SMTP_URL no se envían emails. Edita .env y ejecuta: docker compose up -d"
echo "  Actualizar en el futuro:  git pull && docker compose up -d --build"
