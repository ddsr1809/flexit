#!/usr/bin/env bash
# Publica un entorno de flexit en el Apache de un servidor compartido: crea el sitio, saca el
# certificado de Let's Encrypt (webroot, se renueva solo con certbot.timer) y activa HTTPS.
# Idempotente: correrlo otra vez rehace el sitio desde la plantilla y conserva el certificado.
#
#   sudo ./instalar-sitio.sh <dominio> <puerto> [correo-para-lets-encrypt]
#   p. ej. sudo ./instalar-sitio.sh flextest.d2600.com 8083
#
# Necesita junto a él sitio.conf.plantilla. Ver docs/runbooks/servidor-compartido.md.
set -euo pipefail
DOMINIO=${1:?Uso: instalar-sitio.sh <dominio> <puerto> [correo]}
PUERTO=${2:?Uso: instalar-sitio.sh <dominio> <puerto> [correo]}
CORREO=${3:-}
PLANTILLA="$(dirname "$(readlink -f "$0")")/sitio.conf.plantilla"
SITIO=/etc/apache2/sites-available/$DOMINIO.conf

[[ $EUID -eq 0 ]] || { echo "Correr con sudo" >&2; exit 1; }
[[ $DOMINIO =~ ^[a-z0-9.-]+$ ]] || { echo "Dominio inválido: $DOMINIO" >&2; exit 1; }
[[ $PUERTO =~ ^[0-9]+$ ]] || { echo "Puerto inválido: $PUERTO" >&2; exit 1; }
[[ -r $PLANTILLA ]] || { echo "Falta $PLANTILLA" >&2; exit 1; }
[[ -r /etc/letsencrypt/options-ssl-apache.conf ]] ||
  { echo "Falta /etc/letsencrypt/options-ssl-apache.conf (¿está instalado python3-certbot-apache?)" >&2; exit 1; }

# El dominio tiene que apuntar a este servidor o Let's Encrypt no lo valida.
ips_servidor=" $(hostname -I) "
apunta=no
for ip in $(getent ahosts "$DOMINIO" | awk '{print $1}' | sort -u); do
  [[ $ips_servidor == *" $ip "* ]] && apunta=si
done
[[ $apunta == si ]] || { echo "$DOMINIO no apunta a este servidor ($ips_servidor)" >&2; exit 1; }

# Ningún otro sitio puede usar ya ese puerto.
otro=$(grep -rlE "127\.0\.0\.1:$PUERTO(/|\b)" /etc/apache2/sites-enabled/ 2>/dev/null |
  xargs -r readlink -f | grep -v "^$SITIO$" || true)
[[ -z $otro ]] || { echo "El puerto $PUERTO ya lo usa: $otro" >&2; exit 1; }

generar() { sed -e "s/@DOMINIO@/$DOMINIO/g" -e "s/@PUERTO@/$PUERTO/g" "$PLANTILLA"; }

# Escribe el sitio y lo deja activo solo si Apache acepta la configuración completa.
aplicar() {
  local respaldo
  respaldo=$(mktemp)
  [[ -f $SITIO ]] && cp "$SITIO" "$respaldo" || : >"$respaldo"
  cat >"$SITIO"
  a2ensite -q "$DOMINIO" >/dev/null
  if ! apache2ctl configtest 2>/dev/null; then
    apache2ctl configtest || true
    if [[ -s $respaldo ]]; then cp "$respaldo" "$SITIO"; else a2dissite -q "$DOMINIO" >/dev/null; rm -f "$SITIO"; fi
    rm -f "$respaldo"
    echo "Apache rechazó la configuración de $DOMINIO; se dejó como estaba" >&2
    exit 1
  fi
  rm -f "$respaldo"
  systemctl reload apache2
}

a2enmod -q proxy proxy_http headers rewrite ssl >/dev/null
install -d -m 755 /var/www/acme

if [[ ! -s /etc/letsencrypt/live/$DOMINIO/fullchain.pem ]]; then
  echo "1/3 Sitio solo HTTP para validar el dominio"
  generar | sed '/^# --- HTTPS/,$d' | aplicar
  echo "2/3 Certificado de Let's Encrypt"
  registro=(--register-unsafely-without-email)
  [[ -n $CORREO ]] && registro=(-m "$CORREO")
  certbot certonly --webroot -w /var/www/acme -d "$DOMINIO" --non-interactive --agree-tos \
    "${registro[@]}" --deploy-hook "systemctl reload apache2"
else
  echo "1-2/3 El certificado de $DOMINIO ya existe"
fi

echo "3/3 Sitio con HTTPS → 127.0.0.1:$PUERTO"
generar | aplicar
echo "Listo: https://$DOMINIO → 127.0.0.1:$PUERTO (mientras la app no esté arriba, Apache responde 503)"
