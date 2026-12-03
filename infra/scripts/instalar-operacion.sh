#!/usr/bin/env bash
# Deja en este servidor los timers de operación del entorno de esta carpeta: respaldo diario,
# prueba mensual de restauración y latido a Uptime Kuma. Las unidades son plantillas de systemd
# (constructora-respaldo@<entorno>.timer…), así que varios entornos conviven en un servidor.
# Idempotente: lo corre cada despliegue (copiar-entorno.sh) después de copiar los scripts, así que
# un servidor ya preparado también recibe los cambios.
#   sudo /opt/<entorno>/instalar-operacion.sh        (p. ej. sudo /opt/flexit/instalar-operacion.sh)
set -euo pipefail
DIR_APP=${DIR_APP:-$(dirname "$(readlink -f "$0")")}
ENTORNO=$(basename "$DIR_APP")
[[ $EUID -eq 0 ]] || { echo "Correr con sudo" >&2; exit 1; }
[[ $ENTORNO =~ ^[a-z0-9-]+$ && $DIR_APP == "/opt/$ENTORNO" ]] ||
  { echo "El entorno tiene que vivir en /opt/<nombre> (está en $DIR_APP)" >&2; exit 1; }

valor_env() { grep -E "^$1=" "$DIR_APP/.env" 2>/dev/null | tail -1 | cut -d= -f2- || true; }
DIR_DATOS=$(valor_env DIR_DATOS)
DIR_DATOS=${DIR_DATOS:-/mnt/datos}

command -v restic >/dev/null || DEBIAN_FRONTEND=noninteractive apt-get install -y -q restic >/dev/null
install -d -o deploy -g deploy -m 700 "$DIR_DATOS/respaldos"
# Solo si no existen: la fecha de restauraciones.log vacío cuenta como "desde cuándo" para vigilar.sh.
for bitacora in operacion.log restauraciones.log; do
  [[ -e $DIR_APP/$bitacora ]] || touch "$DIR_APP/$bitacora"
done
chown deploy:deploy "$DIR_APP/operacion.log" "$DIR_APP/restauraciones.log"

cambio=no
for unidad in "$DIR_APP"/systemd/constructora-*@.service "$DIR_APP"/systemd/constructora-*@.timer; do
  destino=/etc/systemd/system/$(basename "$unidad")
  if ! cmp -s "$unidad" "$destino"; then
    install -m 644 "$unidad" "$destino"
    cambio=si
  fi
done
[[ $cambio == si ]] && systemctl daemon-reload

systemctl enable --now "constructora-vigilar@$ENTORNO.timer" >/dev/null 2>&1

if [[ -f $DIR_APP/respaldo.env ]]; then
  chown deploy:deploy "$DIR_APP/respaldo.env"
  chmod 600 "$DIR_APP/respaldo.env"
  systemctl enable --now "constructora-respaldo@$ENTORNO.timer" >/dev/null 2>&1
  if grep -qE '^RESTAURACION_MENSUAL=si' "$DIR_APP/respaldo.env"; then
    systemctl enable --now "constructora-restauracion@$ENTORNO.timer" >/dev/null 2>&1
  else
    systemctl disable --now "constructora-restauracion@$ENTORNO.timer" >/dev/null 2>&1 || true
  fi
  echo "Operación de $ENTORNO instalada en $(hostname): latido, respaldo diario$(grep -qE '^RESTAURACION_MENSUAL=si' "$DIR_APP/respaldo.env" && echo ' y prueba mensual de restauración')."
else
  systemctl disable --now "constructora-respaldo@$ENTORNO.timer" \
    "constructora-restauracion@$ENTORNO.timer" >/dev/null 2>&1 || true
  echo "::warning::$ENTORNO en $(hostname) no tiene respaldo.env: respaldos desactivados (docs/runbooks/respaldos.md)"
fi
