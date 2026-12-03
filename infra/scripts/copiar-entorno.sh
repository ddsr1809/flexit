#!/usr/bin/env bash
# Copia la definición del entorno a su carpeta del servidor (/opt/<entorno>) y deja instalada la
# operación. Lo corren los workflows de despliegue desde el runner, con la llave SSH del entorno:
#   infra/scripts/copiar-entorno.sh <host> <entorno> [--monitoreo]
#   p. ej.  infra/scripts/copiar-entorno.sh 216.238.90.94 flextest
# El usuario es DEPLOY_USER (deploy si no se indica). Con --monitoreo además levanta Uptime Kuma
# (ADR-013), solo en un servidor propio.
set -euo pipefail
cd "$(dirname "$0")/../.."
HOST=${1:?Uso: copiar-entorno.sh <host> <entorno> [--monitoreo]}
ENTORNO=${2:?Uso: copiar-entorno.sh <host> <entorno> [--monitoreo]}
[[ $ENTORNO =~ ^[a-z0-9-]+$ ]] || { echo "Entorno inválido: $ENTORNO" >&2; exit 1; }
USUARIO=${DEPLOY_USER:-deploy}
DESTINO="$USUARIO@$HOST"
DIR="/opt/$ENTORNO"

chmod +x infra/scripts/*.sh infra/db/init/*.sh
# db-init se monta en el contenedor de Postgres y su entrypoint la lista como el usuario postgres
# (uid 999, ajeno a deploy): con 0750 falla "Permission denied" y la base nunca arranca. No guarda
# secretos (los scripts leen las contraseñas de /run/secrets), así que va 0755; /opt/<entorno>
# sigue en 0750 y protege el resto. install -d también corrige el modo si la carpeta ya existe.
# shellcheck disable=SC2029  # DIR y USUARIO se expanden aquí a propósito (ya validados)
ssh "$DESTINO" "test -d $DIR || { echo '::error::Falta $DIR en el servidor (docs/runbooks/servidor-compartido.md)'; exit 1; }
  install -d -m 0750 $DIR/systemd && install -d -m 0755 $DIR/db-init"
scp -pq infra/compose/compose.yml infra/compose/Caddyfile infra/scripts/*.sh infra/scripts/conteos.sql \
  "$DESTINO:$DIR/"
scp -pq infra/systemd/constructora-* "$DESTINO:$DIR/systemd/"
scp -pq infra/db/init/*.sh "$DESTINO:$DIR/db-init/"
# shellcheck disable=SC2029
# sudo -n: si falta la regla de sudoers falla de inmediato en lugar de quedarse esperando contraseña.
ssh "$DESTINO" "sudo -n $DIR/instalar-operacion.sh"

if [[ ${3:-} == --monitoreo ]]; then
  # shellcheck disable=SC2029
  ssh "$DESTINO" "sudo -n install -d -o $USUARIO -g $USUARIO -m 0750 /opt/monitoreo"
  scp -pq infra/monitoreo/compose.yml "$DESTINO:/opt/monitoreo/compose.yml"
  ssh "$DESTINO" "cd /opt/monitoreo && docker compose pull -q && docker compose up -d --remove-orphans" ||
    echo "::warning::No se pudo actualizar Uptime Kuma en $HOST"
fi
