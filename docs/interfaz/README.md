# Interfaz por módulos (I1 a I6)

La nueva interfaz se hace en seis hitos (I1 a I6, issues 99 a 130). El plan completo vive en el
proyecto «Constructora» en Claude (*Plan por hitos de interfaz (I1 a I6)*); aquí queda lo que se
decide y lo que usa el código.

| Archivo | Qué es | Estado |
| --- | --- | --- |
| `inventario-rutas.md` | Las 37 rutas: a qué módulo van, su acción principal y sus acciones secundarias | Hecho (issue 99) |
| `arbol-navegacion.md` | Módulos, secciones y pantallas; qué ve cada rol | Propuesta, por aprobar (issue 100); ya implementada en I3 |
| `maqueta/index.html` | Maqueta navegable: marco, buscar empleados, alta, ficha y requisición por estado | Lista para probar (issue 101); también en https://claude.ai/artifact/1KuijnxdCRaR73nCo8nnwM |
| `prueba-maqueta.md` | Guion de la prueba con almacenista, residente y administración | Por hacer las sesiones (issue 101) |
| `guia.md` | Guía de interfaz: cómo se hace una pantalla nueva (H10 a H17), con la lista de accesibilidad | Hecho (issue 130); la decisión, en ADR-017 |

## Piezas de interfaz (I2)

En `frontend/src/components/ui/`. Se ven todas con sus estados en `/muestrario` (solo en
desarrollo, con `make front`, sin iniciar sesión).

| Pieza | Para qué | Primera pantalla que la usa |
| --- | --- | --- |
| `EncabezadoPagina` | Migas, título, estado, «Más acciones» y la acción principal | Requisición, Requisiciones, Nueva requisición, Reportes |
| `MenuAcciones` | «Más acciones ▾» con teclado; las peligrosas al final | Requisición |
| `Pestanas` | Pestañas con teclado; la ruta guarda la pestaña en `?vista=` | Reportes |
| `DialogoConfirmar` | Confirmar lo que no se deshace, con motivo opcional u obligatorio | Requisición (rechazar, cerrar, cancelar) |
| `BarraFiltros` | Filtros de una búsqueda con «Quitar filtros» | Requisiciones |
| `PieAcciones` | Barra fija al pie de una captura larga | Nueva requisición; en I5, la captura de documentos, el conteo y los costos de la apertura |
| `Cajon` | Panel lateral; también el menú en tablet y teléfono (I3) | Reportar un problema, menú |

## Navegación por módulos (I3)

- El árbol vive en `frontend/src/components/menu.ts` (`MODULOS`): módulo › sección › pantalla, con
  el mismo permiso que exige la ruta. Una pantalla nueva se agrega ahí y aparece sola en el
  panel, en las migas y en Ctrl+K. Sus fichas y ediciones van en `hijas` para que las migas
  regresen a la búsqueda.
- El marco (`Marco.tsx` y `components/navegacion/`) pinta la columna, el panel, las migas, Ctrl+K y
  «Mi cuenta». Las pantallas ya no pasan `migas` a `EncabezadoPagina`; una ficha pone su folio con
  `useNombreFicha(folio)`.
- En los e2e se navega con `irA(page, 'Almacén', 'Existencias')` de `e2e/apoyo.ts`; si el menú
  cambia, se ajusta ahí.

## Catálogos separados (I4)

Cada catálogo tiene cuatro rutas: buscar (`/…`), alta (`/…/alta`), ficha (`/…/$id`) y editar
(`/…/$id/editar`). La alta va antes que la ficha en el árbol de rutas y en las `hijas` del menú,
para que «alta» no se lea como un id.

- **Buscar**: `EncabezadoPagina` con la acción de alta, `BarraFiltros` y la tabla; el nombre o la
  clave lleva a la ficha. Los filtros viven en la dirección (`useFiltrosEnUrl`, `useTextoEnUrl`
  para el texto, que espera 250 ms): se comparten y «Atrás» regresa a la búsqueda filtrada.
- **Alta y editar**: `PaginaFormulario` (título, la tarjeta con los campos y al pie «Cancelar» y la
  acción). Al guardar se navega a la ficha con el aviso en el estado del historial
  (`state: { aviso }`), que la ficha muestra con `useAvisoDeLlegada`.
- **Ficha**: `Ficha` con el nombre (también en las migas), su estado, «Editar» y «Más acciones»
  (lo peligroso con `DialogoConfirmar`), y pestañas en `?pestana=`: Datos (`ListaDatos`), las
  relacionadas e Historial (`Historial`, de `GET /api/v1/historial/{entidad}/{id}`).
- Un catálogo de una sola tabla se define una vez con `DefinicionSencilla` (`Sencillo.tsx`) y de ahí
  salen sus cuatro pantallas: así están proveedores y los catálogos de obra.
- En los e2e, `altaCliente` y `altaFrente` de `e2e/apoyo.ts` dan de alta lo que otras pruebas
  necesitan; `pestana(page, 'Historial')` abre una pestaña de la ficha.

## Documentos por estado (I5)

Un documento tiene folio y estado: requisición, pedido, documento del almacén, conteo, apertura y
carga de migración. Sus piezas están en `frontend/src/components/documento/`.

- **`Documento`**: el título con el folio (también en las migas), las insignias de estado, la
  acción principal y «Más acciones», y abajo las pestañas en `?pestana=` (Renglones, lo surtido o
  recibido, Historial). Con `imprimible`, «Imprimir» va en el menú e imprime la primera pestaña.
- **Las acciones** se declaran como `OpcionDocumento` con `puede` (lo que el backend dice en
  `acciones` del documento): la primera que se puede y no es peligrosa ni `soloMenu` es la
  principal; las demás van al menú, las peligrosas al final. Con `a` la acción lleva a otra ruta
  (como principal se dibuja como enlace).
- **`useConfirmar`**: un solo `DialogoConfirmar` para cancelar, rechazar, cerrar, revertir o
  firmar; con `motivo`, pide el texto y no deja confirmar sin él.
- **`HistorialDocumento`**: la pestaña Historial de `/api/v1/historial/{entidad}/{id}` (entidades
  `requisiciones`, `pedidos`, `movimientos`, `conteos`, `aperturas`, `cargas`), con los nombres de
  los estados y las fechas legibles.
- **Capturas largas** (vale, requisición, conteo, costos de la apertura): «Guardar» va en
  `PieAcciones`, con el resumen a la izquierda.
- **La apertura va en pasos** (Conteo, Revisión, Firmas) y abre en el que toca según su estado
  (`pasoInicial`); la pestaña inicial de cualquier documento se pasa a
  `usePestanaEnUrl(pestanas, predeterminada)`.

## Inicio por rol y pulido (I6)

- **«Mis pendientes»** (`features/inicio/`): `GET /api/v1/pendientes` regresa, por clave, cuánto
  le toca a la persona; cada módulo lo cuenta con un bean `FuentePendientes` y las mismas
  consultas de sus bandejas. `PENDIENTES` (`pendientes.ts`) dice el texto, el orden y a qué
  búsqueda filtrada lleva cada clave; una clave que no esté ahí no se muestra. El total se ve
  sobre «Inicio» en la columna, y cualquier cambio guardado lo vuelve a contar (`main.tsx`).
- **«Nuevo…»:** las pantallas del árbol con `nuevo: true` que la persona puede abrir.
- **Recientes** (`navegacion/recientes.ts`): las últimas 6 pantallas, por usuario y en el
  navegador; la misma ruta con otros filtros cuenta una vez. Las guarda el marco, que también pone
  el título de la pestaña.
- **Atajos** (`navegacion/atajos.ts`): N (el alta de la sección de la búsqueda, o Ctrl+K con
  «nuevo»), / (el filtro de la búsqueda, o Ctrl+K), ? (la lista, también en «Mi cuenta») y Esc. No
  cuentan mientras se escribe ni con un diálogo o menú abierto.
- **Filtros en la dirección** también en Documentos, Requisiciones y Pedidos; `Paginacion` para el
  pie de las tablas. «Falta comprar» pasó a `/pedidos/faltantes`.
- **Accesibilidad:** «Saltar al contenido», foco visible por omisión, sin animaciones para quien
  las desactivó, orilla de campos `borde-campo` (3.3:1) y verde de éxito más oscuro (5.1:1). En
  tablet, menús y panel de 48 px con el dedo.

## Hitos

| Hito | Qué entrega | Issues |
| --- | --- | --- |
| I1 · Mapa y maqueta | Inventario de rutas, árbol aprobado, maqueta probada | 99–101 |
| I2 · Piezas de interfaz | `EncabezadoPagina`, `MenuAcciones`, `Pestanas`, `DialogoConfirmar`, `BarraFiltros`, `PieAcciones`, `Cajon` | 102–107 |
| I3 · Navegación por módulos | `menu.ts` como árbol, columna de módulos y panel, migas, Ctrl+K, helper e2e `irA` | 108–112 |
| I4 · Catálogos separados | Buscar, alta, ficha y editar en 7 catálogos; `POST /api/v1/personas`; historial | 113–119 |
| I5 · Documentos por estado | Acción principal según estado, «Más acciones», pestañas, captura con barra fija | 120–125 |
| I6 · Inicio por rol y pulido | Mis pendientes, accesos, atajos, tablet, accesibilidad, guía y ADR-017 (hecho) | 126–130 |

## Reglas para todas las pantallas nuevas

La versión completa, con la lista de accesibilidad, está en `guia.md`.

1. Una pantalla, una tarea: buscar, dar de alta, ver la ficha y editar son rutas distintas.
2. Una acción principal visible; lo demás en «Más acciones». Lo peligroso al final y con
   confirmación.
3. Las acciones dependen del estado y del permiso que ya decide el backend (`acciones` de cada
   documento); la interfaz no muestra botones apagados.
4. La interfaz no cambia consultas, validaciones ni permisos.
5. Con las piezas de I2: `EncabezadoPagina` arriba, `BarraFiltros` en las búsquedas, `PieAcciones`
   en las capturas largas y `DialogoConfirmar` para lo peligroso. Los diálogos y cajones se abren
   desde el estado de la pantalla; el foco regresa solo.
