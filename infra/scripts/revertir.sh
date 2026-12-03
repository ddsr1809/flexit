#!/usr/bin/env bash
# Regresa a la versión anterior en unos segundos (ver docs/runbooks/revertir.md).
#   /opt/<entorno>/revertir.sh            → a la de .version.anterior
#   /opt/<entorno>/revertir.sh <version>  → a una versión concreta
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib-operacion.sh
source "$(dirname "$(readlink -f "$0")")/lib-operacion.sh"
cd "$DIR_APP"
DESTINO=${1:-$(cat .version.anterior)}
ACTUAL=$(cat .version)
echo "Revirtiendo $ACTUAL → $DESTINO"
VERSION=$DESTINO docker compose up -d --no-deps app
if esperar_app; then
  echo "$DESTINO" > .version
  echo "$ACTUAL" > .version.anterior
  echo "[$(date -u +%FT%TZ)] Revertido a $DESTINO" | tee -a despliegues.log
  exit 0
fi
echo "La versión $DESTINO tampoco responde: ver docs/runbooks/incidente.md" >&2
exit 1
