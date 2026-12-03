#!/usr/bin/env bash
# Despliega una versión en el entorno de esta carpeta. Lo llama GitHub Actions por SSH:
#   /opt/<entorno>/desplegar.sh <sha-de-la-imagen>        (p. ej. /opt/flextest/desplegar.sh)
#
# 1. Descarga la imagen.  2. Aplica migraciones con el rol migrador (misma imagen, perfil migrar).
# 3. Arranca la versión nueva.  4. Si no está sana en 2 minutos, regresa a la anterior.
# Como toda migración es compatible hacia atrás, regresar la imagen no exige regresar la base.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib-operacion.sh
source "$(dirname "$(readlink -f "$0")")/lib-operacion.sh"
cd "$DIR_APP"

NUEVA=${1:?Uso: desplegar.sh <version>}
ANTERIOR=$(cat .version 2>/dev/null || true)
export VERSION=$NUEVA

# Bitácora propia de despliegues (la de lib-operacion.sh es operacion.log).
registrar() { echo "[$(date -u +%FT%TZ)] $*" | tee -a despliegues.log; }

registrar "Desplegando $NUEVA (anterior: ${ANTERIOR:-ninguna})"
docker compose pull --quiet app

registrar "Migraciones"
# La base tiene que estar arriba antes de migrar (en el primer despliegue todavía no existe).
docker compose up -d --wait db
docker compose run --rm --no-deps -e SPRING_PROFILES_ACTIVE=prod,migrar app

docker compose up -d --remove-orphans

if esperar_app; then
  echo "$NUEVA" > .version
  [[ -n "$ANTERIOR" && "$ANTERIOR" != "$NUEVA" ]] && echo "$ANTERIOR" > .version.anterior
  registrar "Listo: $NUEVA está sana"
  # Solo imágenes sin etiqueta de más de una semana: no toca las de otras apps del servidor.
  docker image prune -f --filter "until=168h" >/dev/null || true
  exit 0
fi

registrar "La versión $NUEVA no pasó la revisión de salud"
docker compose logs --tail 80 app || true
if [[ -n "$ANTERIOR" ]]; then
  registrar "Regresando a $ANTERIOR"
  VERSION=$ANTERIOR docker compose up -d --no-deps app
fi
exit 1
