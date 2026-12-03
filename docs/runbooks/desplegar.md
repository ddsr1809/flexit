# Desplegar

Los dos entornos viven en el servidor compartido de d2600 (`servidor-compartido.md`):

| Rama | Entorno | URL | Carpeta |
| --- | --- | --- | --- |
| `testing` | flextest | https://flextest.d2600.com | `/opt/flextest` |
| `main` | flexit | https://flexit.d2600.com | `/opt/flexit` |

## Automático

Cada push a `testing` o a `main` (normalmente al fusionar un PR) corre `ci`; si todo queda en
verde, su último job llama a `desplegar.yml` para el entorno de esa rama. El flujo de un cambio:
`development` → PR a `testing` → se prueba en flextest → PR a `main` → flexit.

Qué hace `desplegar.yml`, en orden:

1. Construye la imagen `ghcr.io/ddsr1809/flexit:<sha>`, la escanea con Trivy (crítica o alta con
   parche bloquea) y la publica. Si esa versión ya está publicada no la vuelve a construir.
2. Entra al servidor por SSH como `deploy`, con la llave y la huella del servidor guardadas en el
   environment de GitHub (`flextest` o `flexit`).
3. Copia `compose.yml`, los scripts, los timers y `db-init/` a `/opt/<entorno>`
   (`copiar-entorno.sh`) e instala los timers (`instalar-operacion.sh`).
4. Si el entorno tiene `respaldo.env` y ya había una versión, saca un respaldo
   `antes-de-desplegar`.
5. `desplegar.sh`: descarga la imagen con el token de la ejecución, levanta la base si hace falta,
   corre las migraciones (la misma imagen con el perfil `migrar` y el rol `migrador`), arranca la
   versión nueva y espera hasta 2 minutos a `/actuator/health/readiness`. Si no responde, regresa
   sola a la anterior y el workflow queda en rojo.
6. Comprueba desde internet que `/api/v1/version` responde con el SHA nuevo.
7. Etiqueta la imagen con el nombre del entorno (`:flextest`, `:flexit`).

## A mano

*Actions › desplegar › Run workflow*: elegir la rama del entorno (`testing` para flextest, `main`
para flexit; los environments de GitHub rechazan cualquier otra), el entorno y, si se quiere
desplegar otra versión, su SHA completo. Sirve para volver a desplegar o para regresar a una
versión anterior.

## Qué revisar después

*Actions › ci* (o *desplegar*) en verde, `https://<dominio>/api/v1/version` y en el servidor:

```bash
tail /opt/flexit/despliegues.log
tail /opt/flexit/operacion.log      # el respaldo antes de desplegar
cd /opt/flexit && docker compose ps
```

Si la versión nueva tiene un problema que no se ve en la revisión de salud: `revertir.md`.
