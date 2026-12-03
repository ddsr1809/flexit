# Revertir una versión

Tiempo esperado: menos de 2 minutos (criterio de H7).

## Lo más rápido: en el servidor

Como root en el servidor de d2600, siempre a través del usuario `deploy` (dueño de los archivos
del entorno):

```bash
sudo -u deploy /opt/flexit/revertir.sh         # a la versión anterior (.version.anterior)
sudo -u deploy /opt/flexit/revertir.sh <sha>   # a una versión concreta (ver despliegues.log)
```

Para flextest, lo mismo con `/opt/flextest`. La imagen anterior sigue en el servidor (no se
borran imágenes con etiqueta), así que no hace falta descargar nada.

## Desde GitHub (sin SSH)

*Actions › desplegar › Run workflow*, desde la rama del entorno (`main` para flexit), con el SHA
completo de la versión a la que se regresa. Saca un respaldo antes, igual que un despliegue
normal. Ojo: el siguiente push a esa rama vuelve a desplegar lo último de la rama.

## Y la base

La base no se revierte: todas las migraciones son compatibles hacia atrás (ADR-003), así que la
imagen anterior funciona con el esquema nuevo. Si una migración rompió **datos**, no se improvisa
SQL en el servidor: se restaura el respaldo `antes-de-desplegar` de esa versión (`restaurar.md`,
"En sitio") y se abre un issue. Lo capturado entre el despliegue y la restauración se vuelve a
capturar desde los vales de papel (`incidente.md`).
