# Inventario de rutas (I1 · issue 99)

Última revisión: 8 dic 2026, contra `frontend/src/rutas.tsx` y `frontend/src/components/menu.ts`
de la rama `development`.

Hay **37 rutas que se pueden abrir**: `/login` y 36 dentro del marco (38 con `/pedidos/faltantes`,
que se separó de `/pedidos` en I6). El plan decía 41 porque
contaba también la raíz, el marco privado (`privado`), la pantalla de «No encontramos esa pantalla»
y la redirección del login; esas cuatro no son pantallas y no van al menú.

Cómo leer la tabla:

- **Lugar nuevo**: módulo › sección del árbol propuesto (`arbol-navegacion.md`). «(desde …)»
  quiere decir que la pantalla no va en el panel: se llega desde otra, con migas para regresar.
- **Tipo**: *buscar* (filtros y tabla), *alta*, *ficha*, *editar*, *documento* (tiene folio y
  estados), *captura* (renglones de un documento), *bandeja* (cosas por atender), *reporte*,
  *proceso* (un paso que se hace una vez). «+ form» marca las pantallas que hoy mezclan la búsqueda
  con un formulario.
- **Botones hoy**: `<Boton>` en el archivo de la pantalla (incluye los de confirmar y «No»).
- **Acción principal**: el único botón relleno a la derecha del título. Lo demás va en «Más
  acciones ▾»; lo peligroso queda al final de ese menú y pide confirmación (†).
- **Hito**: en qué hito de interfaz cambia la pantalla. Todas reciben el menú nuevo y las migas en
  I3; aquí se anota el cambio propio de cada una.

## Sesión e inicio

| # | Ruta | Pantalla hoy | Lugar nuevo | Tipo | Permiso | Botones hoy | Acción principal | Más acciones | Hito |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `/login` | Iniciar sesión | fuera del marco | — | público | 4 | Entrar | — | no cambia |
| 2 | `/` | Inicio: «Mis pendientes» según el rol, accesos «Nuevo…» y recientes (I6) | Inicio | panel | todos | 0 | — (cada pendiente lleva a su búsqueda filtrada) | Accesos «Nuevo…» según permisos | I6 (hecho) |

## Obra

| # | Ruta | Pantalla hoy | Lugar nuevo | Tipo | Permiso | Botones hoy | Acción principal | Más acciones | Hito |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | `/contratos` | Contratos; el alta va en la misma página | Obra › Contratos › Buscar | buscar + form | todos (el residente, solo los suyos) | 0 + formulario | Nuevo contrato (`sistema:administrar`) → `/contratos/alta` | — | I4 |
| 4 | `/contratos/$contratoId` | Contrato: datos, lotes, residentes y precio | Obra › Contratos (desde la búsqueda) | ficha | todos (alcance) | 5 | Editar datos → `/contratos/$id/editar` | Agregar lote · Residentes · Precio por prototipo (pasan a pestañas) | I4 |
| 5 | `/historico/lote/$unidadId` | Histórico por lote | Obra › Contratos (desde la ficha del lote) | ficha | `costo:ver-propio`, `costo:ver-todo` o `sistema:administrar` | 0 | — | — | I3 |
| 6 | `/paquetes` | Paquetes y equivalencia Ruba ↔ RM | Obra › Paquetes › Buscar | buscar + form | `estructura:ver-todo` | 4 | Alta de paquete → `/paquetes/alta` | Equivalencia (pestaña de la ficha) | I4 |
| 7 | `/catalogos` | Catálogos: clientes, frentes, prototipos, unidades y categorías | Obra › Catálogos de obra | buscar + form (5 pestañas) | `estructura:ver-todo` | 0 + formularios | Alta según la pestaña | — | I4 |

## Almacén

| # | Ruta | Pantalla hoy | Lugar nuevo | Tipo | Permiso | Botones hoy | Acción principal | Más acciones | Hito |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 | `/existencias` | Existencias y alta de almacén | Almacén › Existencias | buscar + form | consulta de inventario¹ | 1 | — | Dar de alta un almacén (`sistema:administrar`) | I4 |
| 9 | `/kardex/$materialId` | Kárdex | Almacén › Existencias (desde el renglón) | ficha | consulta de inventario¹ | 0 | — | — | I3 |
| 10 | `/movimientos` | Documentos; filtros en la dirección (`?tipo=`, `?estado=`, `?almacen=`, `?folio=`, `?pagina=`) | Almacén › Documentos › Buscar | buscar | consulta de inventario¹ | 2 | Nuevo ▾ (Recepción, Vale, Devolución de obra, Devolución a proveedor, Traspaso, Reasignación, Merma, Ajuste de costo) | — | I5 e I6 (filtros) |
| 11 | `/movimientos/nuevo/$tipo` | Captura de un documento | Almacén › Documentos › Nuevo | captura | `movimiento:capturar` | 6 | Guardar y aplicar, o Guardar y enviar a autorizar (según el tipo) | Guardar borrador | I5 |
| 12 | `/movimientos/$id` | Documento | Almacén › Documentos (desde la búsqueda) | documento | consulta de inventario¹ | 11 | Según estado: Enviar a autorizar · Autorizar · Entregar / Aplicar | Corregir · Imprimir · Devolución · Rechazar † · Cancelar † | I5 |
| 13 | `/movimientos/$id/editar` | Corregir documento | Almacén › Documentos | captura | `movimiento:capturar` | 6 | Igual que la captura | Guardar borrador | I5 |
| 14 | `/autorizaciones` | Autorizaciones | Almacén › Documentos › Por autorizar | bandeja | `vale:autorizar` o `documento:autorizar` | 2 | Autorizar (n) | Elegir todos | I5 e I6 (encabezado) |
| 15 | `/prestamos` | Préstamos de herramienta; prestar va abajo. `?vencidos=true` abre con «Solo vencidos» (I6) | Almacén › Préstamos | buscar + form | consulta de inventario¹ | 5 | Prestar (`movimiento:capturar`) | Por renglón: Regresó · Se perdió † | pendiente |
| 16 | `/conteos` | Conteo físico | Almacén › Inventario físico › Conteos | buscar | consulta de inventario¹ | 1 | Abrir conteo de hoy | — | I5 |
| 17 | `/conteos/$id` | Conteo | Almacén › Inventario físico (desde la lista) | documento | consulta de inventario¹ | 3 | Guardar · Cerrar conteo (según haya cambios) | Cancelar conteo † | I5 |
| 18 | `/aperturas` | Apertura de almacén; abrir va abajo | Almacén › Inventario físico › Apertura | buscar + form | consulta de inventario¹ | 1 | Abrir un almacén | — | I5 |
| 19 | `/aperturas/$id` | Apertura (885 líneas) | Almacén › Inventario físico (desde la lista) | documento en pasos | consulta de inventario¹ | 17 | Según el paso: Guardar costos · Firmar · Firmar y aplicar | Volver a traer del Excel · Agregar uno que no estaba · Marcar en 0 lo no encontrado · Retirar firmas † · Cancelar apertura † | I5 |
| 20 | `/cierre` | Cierre de mes | Almacén › Cierre de mes | proceso | `sistema:administrar` | 1 | Cerrar {mes} | — | I3 |
| 21 | `/materiales` | Materiales; alta y conversiones en la misma página | Almacén › Materiales › Buscar (por decidir²) | buscar + form | todos (alta: `catalogo:editar`) | 6 | Alta de material → `/materiales/alta` | Conversiones (pestaña de la ficha) | I4 |

## Compras

| # | Ruta | Pantalla hoy | Lugar nuevo | Tipo | Permiso | Botones hoy | Acción principal | Más acciones | Hito |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 22 | `/requisiciones` | Requisiciones; filtros en la dirección (`?estado=`, `?contrato=`, `?folio=`, `?pagina=`) | Compras › Requisiciones › Buscar | buscar | ver requisiciones³ | 2 | Nueva requisición (`requisicion:crear`) | — | I5 e I6 (filtros) |
| 23 | `/requisiciones/nueva` | Nueva requisición | Compras › Requisiciones › Nueva | captura | `requisicion:crear` | 5 | Guardar y enviar a autorizar | Guardar borrador | I5 |
| 24 | `/requisiciones/$id` | Requisición | Compras › Requisiciones (desde la búsqueda) | documento | ver requisiciones³ | 12 | Según estado: Enviar a autorizar · Autorizar y apartar · Surtir (vale) | Corregir · Apartar lo que llegó · Rechazar † · Cerrar † · Cancelar † | I5 |
| 25 | `/requisiciones/$id/editar` | Corregir requisición | Compras › Requisiciones | captura | `requisicion:crear` | 5 | Guardar y enviar a autorizar | Guardar sin enviar | I5 |
| 26 | `/pedidos` | Buscar pedidos; filtros en la dirección (`?estado=`, `?proveedor=`, `?folio=`, `?pagina=`) | Compras › Pedidos › Buscar pedidos | buscar | ver pedidos⁴ | 0 | Armar pedido → `/pedidos/faltantes` (`pedido:crear`) | — | I6 |
| 26b | `/pedidos/faltantes` | Falta comprar: lo autorizado que el almacén no cubre, por proveedor; se eligen renglones y se arma el pedido (I6, antes arriba de `/pedidos`) | Compras › Pedidos › Falta comprar | captura | `pedido:crear` | 1 por proveedor | Armar pedido (por proveedor) | — | I6 |
| 27 | `/pedidos/$id` | Pedido | Compras › Pedidos (desde la búsqueda) | documento | ver pedidos⁴ | 10 | Según estado: Marcar enviado · Recibir · Cerrar con lo recibido | Corregir · Imprimir · Cancelar † | I5 |
| 28 | `/proveedores` | Proveedores; alta en la misma página | Compras › Proveedores › Buscar | buscar + form | `catalogo:editar` | 0 + formulario | Alta de proveedor → `/proveedores/alta` | — | I4 |

## Personal

| # | Ruta | Pantalla hoy | Lugar nuevo | Tipo | Permiso | Botones hoy | Acción principal | Más acciones | Hito |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 29 | `/personas` | Personas; el formulario de cambio va entre los filtros y la tabla | Personal › Empleados › Buscar | buscar + form | `personas:administrar` | 3 | Dar de alta → `/personas/alta` (nuevo: hoy solo entran por la migración) | Para revisar (filtro guardado) | I4 |

La ruta se queda en `/personas` porque la API y el código se llaman así; en el menú se lee
«Empleados». Si la constructora prefiere que la dirección diga `/empleados`, se cambia en I4 con
una redirección.

## Reportes

| # | Ruta | Pantalla hoy | Lugar nuevo | Tipo | Permiso | Botones hoy | Acción principal | Más acciones | Hito |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 30 | `/reportes` | Reportes: Por contrato, Costo agrupado, Avisos de presupuesto, Requisición vs surtido, Valor del inventario | Reportes › una entrada por pestaña | reporte | ver reportes⁵ (cada pestaña con su permiso) | 0 | — | — | I2 (pestañas en la URL) e I3 |
| 31 | `/reportes/contratos/$id` | Costo por contrato | Reportes › Por contrato (desde la lista) | reporte | `costo:ver-propio` o `costo:ver-todo` | 2 | — | Asignar presupuesto · Conciliación | I3 |
| 32 | `/estabilizacion` | Estabilización | Reportes › Estabilización | reporte | `costo:ver-todo`, `sistema:administrar` o `incidente:atender` | 0 | — | Ir a Incidentes | I3 |

## Administración

| # | Ruta | Pantalla hoy | Lugar nuevo | Tipo | Permiso | Botones hoy | Acción principal | Más acciones | Hito |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 33 | `/usuarios` | Usuarios; «Dar de alta» va debajo de la tabla | Administración › Usuarios › Buscar | buscar + form | `usuarios:administrar` | 8 | Alta de usuario → `/usuarios/alta` | En la ficha: Restablecer segundo factor † · Desactivar o reactivar † · Borrar † | I4 |
| 34 | `/migracion` | Migración: subir archivo y cargas | Administración › Migración › Cargas | buscar + subir | `sistema:administrar` | 1 | Subir y validar | Ver alias | I5 |
| 35 | `/migracion/alias` | Alias | Administración › Migración › Alias | buscar | `sistema:administrar` | 3 | — | Por renglón: Cambiar · Olvidar † | I3 |
| 36 | `/migracion/$cargaId` | Carga de migración | Administración › Migración (desde Cargas) | documento | `sistema:administrar` | 9 | Según estado: Confirmar | Volver a validar · Aceptar sugerencias · Revertir † | I5 |
| 37 | `/incidentes` | Incidentes | Administración › Incidentes (quien atiende) y Mi cuenta › Mis reportes (todos) | bandeja | todos (quien atiende ve todos) | 5 | Resolver (`incidente:atender`) | Clasificar · Agregar nota · Reabrir · Descartar † | I5 |

**Notas**

1. Consulta de inventario: `existencias:ver`, `movimiento:capturar`, `vale:autorizar` o
   `documento:autorizar` (`consultaInventario` en `rutas.tsx`).
2. Materiales puede ir en Almacén o en Compras; es la primera decisión de la revisión del árbol.
3. Ver requisiciones: `VER_REQUISICIONES` en `menu.ts`.
4. Ver pedidos: `VER_PEDIDOS` en `menu.ts`.
5. Ver reportes: `VER_REPORTES` en `menu.ts`.

## Lo que deja el inventario

- **12 pantallas mezclan buscar con un formulario** (las marcadas «+ form», «+ armar» o
  «+ subir»). Siete son los
  catálogos de I4; Existencias, Préstamos, Aperturas, Migración y Pedidos se resuelven en I4 o I5
  con el mismo patrón.
- **Las pantallas con más botones son documentos**: Apertura 17, Requisición 12, Movimiento 11,
  Pedido 10, Carga 9, Usuarios 8. Con una acción principal y «Más acciones» ninguna pasa de dos
  botones visibles (criterio de I5).
- **12 rutas no van en el panel**: ficha de contrato, histórico por lote, kárdex, costo por
  contrato, las fichas de los documentos (movimiento, conteo, apertura, requisición, pedido y
  carga) y las dos rutas de editar. Se llega a ellas desde su lista y regresan por las migas.
- **Hecho en I5:** las fichas de los seis documentos (requisición, pedido, movimiento, conteo,
  apertura y carga) con una acción principal según su estado y lo demás en «Más acciones»; la
  apertura en pasos; «Nuevo documento ▾» en `/movimientos`; `/pedidos/$id/editar` (nueva). Las
  búsquedas con formulario (préstamos, aperturas, pedidos, migración, incidentes) quedan para I6.
- **Hecho en I6:** Inicio por rol («Mis pendientes», «Nuevo…», recientes); «Falta comprar» sale de
  `/pedidos` a su ruta, `/pedidos/faltantes`; los filtros de documentos, requisiciones y pedidos
  viven en la dirección, así el Inicio lleva directo a lo que toca. Siguen con formulario en la
  búsqueda: Préstamos (prestar), Aperturas (abrir), Migración (subir) e Incidentes (atender en la
  misma página). Se resuelven con el patrón de la guía (`guia.md`) cuando se toquen.
- **Nuevas en I4** (hechas): `/…/alta`, `/…/$id` y `/…/$id/editar` para los siete catálogos; los
  catálogos de obra en `/catalogos/$tipo/…`. Ninguna ruta de hoy desaparece: las que cambian de
  forma conservan su dirección.
