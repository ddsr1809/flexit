# Árbol de navegación (I1 · issue 100)

**Estado: propuesta, pendiente de aprobar por la constructora.** Se aprueba en la revisión de la
maqueta (`prueba-maqueta.md`). Lo que cambie en esa revisión se anota al final, en «Cambios
acordados», y este archivo pasa a «Aprobado» con la fecha.

**Ya está en el código (I3)**, en `frontend/src/components/menu.ts`, con estas opciones por
omisión mientras se aprueba: Materiales y Cierre de mes en Almacén, Empleados en `/personas`,
«Nuevo documento» como sección del Almacén (un renglón por tipo) y solo las rutas que ya existen
(las marcadas «(nueva)» llegaron en I4, con sus fichas y ediciones). Un cambio del árbol se hace
en `menu.ts` y en `irA` de los e2e.

## Reglas

1. **Dos niveles visibles**: una columna de módulos y un panel con las pantallas del módulo abierto.
   Nunca más de tres niveles (módulo › sección › acción).
2. **A lo más 8 módulos.** Los que llegan con H10 a H17 entran como secciones de un módulo que ya
   existe, salvo Presupuestos.
3. **Un módulo aparece solo si el usuario puede abrir al menos una de sus pantallas**, con los
   mismos permisos que hoy (`rutas.tsx`). Nadie ve un módulo vacío.
4. **Lo de hitos futuros se ve apagado**, con su hito («Llega en H13»), solo para quien tendrá el
   permiso. Así el menú no cambia de forma cuando llegan.
5. **Buscar y dar de alta son entradas distintas** del submenú y llevan a rutas distintas.
6. **Las fichas no van en el panel**: se llega desde su búsqueda y las migas regresan.
7. «Reportar un problema», «Mis reportes», «Segundo factor» y «Cerrar sesión» van en **Mi cuenta**,
   al pie de la columna.

## Árbol

Entre corchetes, la ruta. «(nueva)» marca rutas que se crearon en I4; cada catálogo tiene además
su ficha (`/…/$id`) y su edición (`/…/$id/editar`). «apagado» marca lo de hitos futuros.

```text
Inicio                                    [/]
  Mis pendientes                          (I6, hecho)
  Nuevo… y recientes                      (I6, hecho)

Obra
  Contratos
    Buscar contratos                      [/contratos]
    Nuevo contrato                        [/contratos/alta] (nueva)
  Paquetes
    Buscar paquetes                       [/paquetes]
    Alta de paquete                       [/paquetes/alta] (nueva)
  Catálogos de obra                       [/catalogos?vista=…]  (alta, ficha y editar en /catalogos/$tipo/…)
  Control de obra                         apagado · H13–H14
  Estimaciones                            apagado · H17

Presupuestos                              apagado · H10–H12
  Costos, matrices y presupuesto          apagado

Almacén
  Existencias                             [/existencias]   (kárdex desde el renglón)
  Documentos
    Buscar documentos                     [/movimientos]
    Nuevo ▸ Recepción · Vale · Devolución de obra · Devolución a proveedor ·
            Traspaso · Reasignación · Merma · Ajuste de costo
                                          [/movimientos/nuevo/$tipo]
    Por autorizar                         [/autorizaciones]
  Préstamos                               [/prestamos]
  Inventario físico
    Conteos                               [/conteos]
    Apertura                              [/aperturas]
  Cierre de mes                           [/cierre]
  Materiales                              (por decidir: aquí o en Compras)
    Buscar materiales                     [/materiales]
    Alta de material                      [/materiales/alta] (nueva)

Compras
  Requisiciones
    Buscar requisiciones                  [/requisiciones]
    Nueva requisición                     [/requisiciones/nueva]
  Pedidos
    Buscar pedidos                        [/pedidos]
    Falta comprar                         [/pedidos/faltantes] (I6, solo compras)
  Proveedores
    Buscar proveedores                    [/proveedores]
    Alta de proveedor                     [/proveedores/alta] (nueva)
  Cotizaciones                            apagado · H15

Personal
  Empleados
    Buscar empleados                      [/personas]
    Dar de alta                           [/personas/alta] (nueva, con POST /api/v1/personas)
    Para revisar                          [/personas?revisar=true]
  Destajo                                 apagado · H16

Reportes
  Por contrato                            [/reportes?vista=contratos]  (ficha: /reportes/contratos/$id)
  Costo agrupado                          [/reportes?vista=agrupado]
  Avisos de presupuesto                   [/reportes?vista=avisos]
  Requisición vs surtido                  [/reportes?vista=surtido]
  Valor del inventario                    [/reportes?vista=inventario]
  Estabilización                          [/estabilizacion]

Administración
  Usuarios
    Buscar usuarios                       [/usuarios]
    Alta de usuario                       [/usuarios/alta] (nueva)
  Migración
    Cargas                                [/migracion]
    Alias                                 [/migracion/alias]
  Incidentes                              [/incidentes]  (quien atiende)

Mi cuenta (pie de la columna)
  Reportar un problema                    (diálogo, desde cualquier pantalla)
  Mis reportes                            [/incidentes]
  Segundo factor                          (diálogo)
  Cerrar sesión
```

Las vistas de Reportes (`?vista=`) se ligan a la URL con la pieza `Pestanas` de I2; hoy la pestaña
vive solo en la pantalla.

## Qué ve cada rol

Calculado con los permisos de `Rol.java` y las reglas de `rutas.tsx` (sin contar Inicio, Mi cuenta
ni lo apagado).

| Rol | Módulos | Pantallas del panel |
| --- | --- | --- |
| Almacenista | Obra, Almacén, Compras | Contratos, Paquetes, Catálogos · Existencias, Documentos, Préstamos, Inventario físico, Materiales · Requisiciones, Pedidos |
| Residente | Obra, Almacén, Compras, Reportes | Contratos (los suyos) · Existencias, Documentos, Por autorizar, Préstamos, Inventario físico, Materiales · Requisiciones · Reportes |
| Coordinación | Obra, Almacén, Compras, Reportes | Todo Obra · Almacén sin Cierre de mes · Requisiciones, Pedidos · Reportes y Estabilización |
| Compras | Obra, Almacén, Compras, Reportes | Todo Obra · Almacén sin Por autorizar ni Cierre · todo Compras · Reportes |
| Dirección | Obra, Almacén, Compras, Reportes | Todo Obra · Almacén sin Cierre de mes · Requisiciones, Pedidos · Reportes y Estabilización |
| Administración | Obra, Almacén, Compras, Personal, Reportes, Administración | Todo Obra · Almacén sin Por autorizar · Pedidos, Proveedores · Empleados · Reportes y Estabilización · Usuarios, Migración, Incidentes |

Con los permisos de hoy, administración **no** ve Requisiciones (no tiene ninguno de
`VER_REQUISICIONES`). El árbol no cambia permisos; si se quiere que la vea, es una decisión aparte.

## Diferencias con el plan de interfaz

- **8 módulos, no 7.** El plan ponía Presupuestos, Control de obra, Destajo y Estimaciones como
  módulos aparte; con ellos serían 11 y se rompe la regla de 8. Aquí Presupuestos es módulo (H10 a
  H12 son grandes), Control de obra y Estimaciones van en Obra y Destajo va en Personal.
- **Reportes por vista.** Las cinco pestañas de `/reportes` se vuelven entradas del panel, así un
  residente llega a «Por contrato» en dos clics.
- **Incidentes en dos lugares.** Quien atiende los encuentra en Administración; los demás ven los
  suyos en Mi cuenta › Mis reportes. Es la misma ruta.
- **Préstamos**, **Existencias**, **Aperturas**, **Pedidos** y **Migración** también mezclan buscar
  con un formulario; el plan solo nombraba siete catálogos para I4. Se separan con el mismo patrón,
  en I4 o I5 (ver `inventario-rutas.md`).
- **El inventario tiene 37 rutas, no 41** (el plan contaba la raíz, el marco y dos que no son
  pantallas).

## Para decidir en la revisión

- [ ] ¿Se aprueban los 8 módulos y su orden?
- [ ] ¿Materiales va en Almacén (lo consulta el almacén a diario) o en Compras (lo da de alta
      compras)?
- [ ] ¿Cierre de mes se queda en Almacén o pasa a Administración? Solo lo abre administración.
- [ ] ¿La dirección de Empleados se queda en `/personas` o pasa a `/empleados`?
- [ ] ¿Administración debe ver Requisiciones? (cambio de permisos, fuera de la interfaz)

## Cambios acordados

_Se llena en la revisión._
