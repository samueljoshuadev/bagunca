#!/bin/bash
# Execute no Finder ou com bash jogar.command
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 22 ? 1 : 0)'; then
  echo "É necessário Node.js 22 ou superior."
  read -r -p "Aperte Enter para fechar."
  exit 1
fi
if ! node -e 'require("ws"); require("qrcode")' 2>/dev/null; then
  echo "Na pasta do projeto, execute npm ci --ignore-scripts antes de jogar. Consulte o README."
  read -r -p "Aperte Enter para fechar."
  exit 1
fi
export PORT="${PORT:-3210}"
node server.js &
pid=$!
trap 'kill "$pid" 2>/dev/null' INT TERM EXIT
for ((i=0; i<50; i++)); do
  sleep 0.15
  kill -0 "$pid" 2>/dev/null || break
  if curl -fsS "http://localhost:$PORT/tv" >/dev/null 2>&1; then
    open "http://localhost:$PORT/tv"
    break
  fi
done
wait "$pid"
