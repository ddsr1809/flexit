# Servidor compartido (d2600): flexit y flextest

Los dos entornos viven en el servidor de d2600 (`216.238.90.94`, Ubuntu 24.04, 2 vCPU, 4 GB),
junto con otras apps. Cada entorno es un proyecto de Docker Compose en su carpeta y Apache, que
ya es el proxy de todo el servidor, los publica con HTTPS.

| Entorno | Dominio | Carpeta | Puerto local | Rama |
| --- | --- | --- | --- | --- |
| flexit (producción) | `flexit.d2600.com` | `/opt/flexit` | `127.0.0.1:8082` | `main` |
| flextest (pruebas) | `flextest.d2600.com` | `/opt/flextest` | `127.0.0.1:8083` | `testing` |

## Lo que ya hay en el servidor y no se toca

| Qué | Dónde |
| --- | --- |
| Apache (proxy y certificados de certbot de `*.d2600.com`) | 80, 443 |
| tubehub (`relay-prod`, `relay-test`) | `127.0.0.1:8080`, `8081`, `/opt/tubehub` |
| Correo (Postfix, Dovecot) | 25, 587, 143, 993 |
| MariaDB, PHP | `127.0.0.1:3306` |
| Túnel SSH inverso (usuario `tunnel`, necesita `GatewayPorts yes`) | 18808, 18096 |

Memoria asignada a flexit (límites de Docker): flexit 768 MB app + 320 MB base, flextest 512 MB
app + 192 MB base. Si el servidor se queda corto, `cd /opt/flextest && docker compose stop` libera
unos 700 MB mientras no se use.

## Preparación (una sola vez, como root en el servidor)

El usuario `deploy` (solo entra con llave) y las carpetas `/opt/flexit` y `/opt/flextest` ya se
crearon junto con las llaves de GitHub Actions. `deploy` está en el grupo `docker`, lo que en la
práctica equivale a root: la ventaja de un usuario propio es poder revocar sus llaves sin tocar
las de root.

### 1. Permiso para instalar los timers de operación

Cada despliegue corre `instalar-operacion.sh` con `sudo -n`:

```bash
echo 'deploy ALL=(root) NOPASSWD: /opt/flexit/instalar-operacion.sh, /opt/flextest/instalar-operacion.sh' > /etc/sudoers.d/flexit-deploy
chmod 440 /etc/sudoers.d/flexit-deploy && visudo -cf /etc/sudoers.d/flexit-deploy
```

### 2. Secretos y `.env` de cada entorno

```bash
preparar() {  # preparar <entorno> <puerto> <APP_ENTORNO> <emisor 2FA> <app> <pg> <shared_buffers> <effective_cache>
  local e=$1 d=/opt/$1
  install -d -m 750 -o deploy -g deploy "$d"
  install -d -m 700 -o deploy -g deploy "$d/secrets" "$d/datos"
  for s in pg_postgres_password pg_migrador_password pg_app_password; do
    [ -s "$d/secrets/$s" ] || openssl rand -base64 32 | tr -d '/+=\n' > "$d/secrets/$s"
  done
  # PostgreSQL las lee dentro del contenedor con su propio usuario: 644 en una carpeta 700.
  chown deploy:deploy "$d"/secrets/* && chmod 644 "$d"/secrets/pg_*
  if [ -f "$d/.env" ]; then echo "$d/.env ya existe: no se toca"; return; fi
  local inicial; inicial=$(openssl rand -base64 18 | tr -d '/+=')
  cat > "$d/.env" <<EOF
PROYECTO=$e
PUERTO=$2
DIR_DATOS=$d/datos
IMAGEN=ghcr.io/ddsr1809/flexit
APP_ENTORNO=$3
APP_MEMORIA=$5
PG_MEMORIA=$6
PG_SHARED_BUFFERS=$7
PG_EFFECTIVE_CACHE=$8
PG_WORK_MEM=4MB
PG_MAINTENANCE_WORK_MEM=32MB
PRUEBA_PG_MEMORIA=384m
PRUEBA_APP_MEMORIA=640m
JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=60 -XX:+ExitOnOutOfMemoryError -XX:ReservedCodeCacheSize=64m -Xss512k
APP_LLAVE_SEGUNDO_FACTOR=$(openssl rand -base64 32)
APP_SEGUNDO_FACTOR_EMISOR=$4
DB_CONTRASENA=$(cat "$d/secrets/pg_app_password")
DB_MIGRADOR_CONTRASENA=$(cat "$d/secrets/pg_migrador_password")
APP_INICIAL_EMPRESA=RM Alemán
APP_INICIAL_RFC=
APP_INICIAL_USUARIO=admin
APP_INICIAL_NOMBRE=Administración
APP_INICIAL_CONTRASENA=$inicial
EOF
  chown deploy:deploy "$d/.env" && chmod 600 "$d/.env"
  echo "$e: contraseña inicial de admin = $inicial  (guárdala; se borra del .env tras el primer arranque)"
}
preparar flextest 8083 preproduccion Flextest 512m 192m 48MB 128MB
preparar flexit   8082 produccion    Flexit   768m 320m 128MB 256MB
```

Guarda en el gestor de contraseñas la `APP_LLAVE_SEGUNDO_FACTOR` de cada `.env`: si se pierde,
cada quien vuelve a dar de alta su segundo factor (`segundo-factor.md`).

### 3. Sitios de Apache con HTTPS

Desde tu máquina, en la carpeta del repositorio (los dominios ya apuntan a `216.238.90.94`):

```bash
scp -r infra/apache root@216.238.90.94:/tmp/flexit-apache
ssh root@216.238.90.94 '/tmp/flexit-apache/instalar-sitio.sh flextest.d2600.com 8083 && /tmp/flexit-apache/instalar-sitio.sh flexit.d2600.com 8082 && rm -rf /tmp/flexit-apache'
```

El script revisa que el dominio apunte al servidor y que el puerto no lo use otro sitio, saca el
certificado (se renueva solo con `certbot.timer`) y solo activa la configuración si
`apache2ctl configtest` la acepta. Hasta el primer despliegue, Apache responde 503.

### 4. Respaldos (cuando exista el bucket)

Sin `respaldo.env` el entorno funciona, pero sin respaldos (el despliegue lo avisa). Para
activarlos: `respaldo.env` en cada carpeta desde `infra/compose/respaldo.env.ejemplo`
(`RESTIC_HOST=flexit` o `flextest`, una carpeta del bucket por entorno, `RESTAURACION_MENSUAL=si`
solo en flexit), la llave de restic en `secrets/restic_password` y `./respaldo.sh --iniciar`
como `deploy`. Ver `respaldos.md`.

## Despliegues

Los hacen los workflows con los *environments* `flextest` y `flexit` de GitHub (secretos
`DEPLOY_SSH_KEY` y `DEPLOY_KNOWN_HOSTS`; variables `DEPLOY_HOST`, `DEPLOY_USER` y `APP_URL`):
copian la definición con `infra/scripts/copiar-entorno.sh <host> <entorno>` y corren
`/opt/<entorno>/desplegar.sh <sha>`.

A mano, como `deploy` en el servidor: `/opt/flextest/desplegar.sh <sha>`,
`/opt/flextest/revertir.sh`, `cd /opt/flextest && docker compose logs -f app`.

Después del primer arranque de cada entorno, borra las líneas `APP_INICIAL_*` de su `.env`.
