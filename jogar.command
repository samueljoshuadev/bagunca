#!/bin/bash
# Dois cliques neste arquivo: liga o Bagunça e abre a tela da TV no navegador.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Falta o Node.js neste computador. Baixe em https://nodejs.org e tente de novo."
  read -r -p "Aperte Enter para fechar."
  exit 1
fi
[ -d node_modules ] || npm install --no-audit --no-fund
(sleep 1.5 && open "http://localhost:3210/tv") &
node server.js
