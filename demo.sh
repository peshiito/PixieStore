#!/usr/bin/env bash
# Demo pública para mostrar la tienda y el panel con datos inventados (docs/demo-guia.md).
# Todo simulado: el backend corre con Backend/.env.demo (DEMO_MODE=si, sin claves, base pixie_demo).
# Uso: ./demo.sh  (Ctrl+C lo apaga todo). Para empezar de cero: cd Backend && npm run demo:reset
set -euo pipefail
cd "$(dirname "$0")"
LOGS=$(mktemp -d)
API=http://localhost:4110
pids=()
cleanup() { kill "${pids[@]}" 2>/dev/null || true; echo; echo "Demo apagada."; }
trap cleanup EXIT INT TERM

[ -f Backend/.env.demo ] || (cd Backend && npm run demo:reset)

(cd Backend && exec npm run demo >"$LOGS/backend.log" 2>&1) & pids+=($!)
url() { grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$1" | head -1; }
# Túnel rápido de Cloudflare con reintentos (si se piden muy seguidos contesta 429). Deja la URL en
# TUNNEL_URL (sin subshell, así Ctrl+C también lo apaga).
tunnel() {
  local port=$1 log=$2
  for try in 1 2 3 4 5; do
    cloudflared tunnel --url "http://localhost:$port" >"$log" 2>&1 & local pid=$!
    for _ in $(seq 1 25); do
      [ -n "$(url "$log" || true)" ] && { pids+=("$pid"); TUNNEL_URL=$(url "$log"); return; }
      kill -0 "$pid" 2>/dev/null || break
      sleep 1
    done
    kill "$pid" 2>/dev/null || true
    sleep $((try * 8))
  done
  return 1
}

for _ in $(seq 1 60); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' "$API/api/health" || true)" = 200 ] && break
  sleep 1
done
curl -sf -o /dev/null "$API/api/health" || { echo "El backend de la demo no arrancó: $LOGS/backend.log"; exit 1; }
# Primero los túneles (todavía sin nada atrás): la tienda se arma con su link para la vista previa.
tunnel 4173 "$LOGS/tunel-tienda.log" || { echo "Cloudflare no dio el túnel de la tienda."; exit 1; }
T=$TUNNEL_URL
tunnel 4174 "$LOGS/tunel-panel.log" || { echo "Cloudflare no dio el túnel del panel."; exit 1; }
P=$TUNNEL_URL

echo "Armando la tienda y el panel…"
(cd Frontend && SITE_URL=$T npm run build >"$LOGS/build-tienda.log" 2>&1)
(cd Panel && npm run build >"$LOGS/build-panel.log" 2>&1)
(cd Frontend && API_TARGET=$API exec npx vite preview --port 4173 --strictPort >"$LOGS/tienda.log" 2>&1) & pids+=($!)
(cd Panel && API_TARGET=$API exec npx vite preview --port 4174 --strictPort >"$LOGS/panel.log" 2>&1) & pids+=($!)

cat <<MSG

  Demo lista (todo inventado, no se cobra ni se carga nada):
    Tienda: $T
    Panel:  $P
  Los links andan mientras esto siga abierto (tardan ~30 s en responder la primera vez).
  Registros: $LOGS

MSG
wait
