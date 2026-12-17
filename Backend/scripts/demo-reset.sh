#!/usr/bin/env bash
# Deja la DEMO como nueva: base pixie_demo vacía + datos inventados (prisma/demo/seed.ts).
# Crea .env.demo la primera vez, SIN claves (JADH y Chytapay simulados). Nunca toca la base "pixie".
set -euo pipefail
cd "$(dirname "$0")/.."

val() { grep -E "^$1=" .env | head -1 | cut -d= -f2-; }
ROOT_PASS=$(val MYSQL_ROOT_PASSWORD)
DB_USER=$(val MYSQL_USER)
DB_URL=$(val DATABASE_URL)
DEMO_URL="${DB_URL%/*}/pixie_demo"

if [ ! -f .env.demo ]; then
  cat > .env.demo <<ENV
# Demo pública (scripts/demo-reset.sh). Todo simulado: NO poner claves de JADH ni de Chytapay.
NODE_ENV=development
PORT=4110
CORS_ORIGIN=http://localhost:4173
DATABASE_URL=$DEMO_URL
DEMO_MODE=si
# Visitante → Cloudflare/cloudflared → vite preview → backend: la IP real es la 2.ª desde el final.
TRUST_PROXY=2
CHYTAPAY_MODE=mock
FULFILLMENT_MODE=jadh
JADH_MODE=mock
BINANCE_MODE=mock
UPLOADS_DIR=uploads-demo
ENV
  echo "Creado .env.demo"
fi
if grep -qE '^JADH_API_KEY=.+' .env.demo; then echo "ERROR: .env.demo no puede tener JADH_API_KEY" >&2; exit 1; fi

docker compose --env-file .env exec -T mysql mysql -uroot -p"$ROOT_PASS" -e "
  DROP DATABASE IF EXISTS pixie_demo;
  CREATE DATABASE pixie_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  GRANT ALL PRIVILEGES ON pixie_demo.* TO '$DB_USER'@'%';" 2>/dev/null
rm -rf uploads-demo

DATABASE_URL="$DEMO_URL" npx prisma migrate deploy
npx tsx --env-file=.env.demo prisma/demo/seed.ts
