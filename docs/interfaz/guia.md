# Guía de interfaz (I6 · issue 130)

Cómo se hace una pantalla nueva en flexit. La siguen los módulos de H10 a H17 (presupuestos,
control de obra, cotizaciones, destajo, estimaciones). La decisión de fondo está en
[ADR-017](../decisiones/ADR-017-interfaz-por-modulos.md); las piezas, en `README.md`.

## 1. Antes de escribir código

Responde estas cuatro preguntas. Si alguna no tiene respuesta clara, la pantalla todavía no está
lista para hacerse:

1. **¿Qué tarea es?** Buscar, dar de alta, ver una ficha, editar, capturar un documento, revisar
   un reporte o atender una bandeja. Una pantalla hace **una** de esas.
2. **¿Dónde vive?** Módulo › sección › pantalla del árbol (`arbol-navegacion.md`). A lo más 8
   módulos y tres niveles.
3. **¿Quién la abre?** El mismo permiso en la ruta (`rutas.tsx`), en el menú (`menu.ts`) y en el
   servicio del backend (`@PreAuthorize`). El menú solo esconde; quien decide es el backend.
4. **¿Cuál es su acción principal?** Una sola, a la derecha del título. Si hay varias, las demás
   van en «Más acciones».

## 2. Navegación

- **Una pantalla nueva se agrega en `MODULOS` de `frontend/src/components/menu.ts`** con su
  permiso (`permiso` o `alguno`) y sus `claves` (las palabras con que alguien la buscaría en
  Ctrl+K). Con eso aparece sola en el panel, en las migas, en Ctrl+K y en «Recientes».
- **Las fichas y ediciones no van en el panel:** van en `hijas` de su búsqueda, para que las migas
  regresen a ella. La alta va antes que la ficha (`/…/alta` antes de `/…/$id`).
- **Un alta lleva `nuevo: true`:** sale en los accesos «Nuevo…» del Inicio y la tecla N lleva a
  ella desde la búsqueda de su misma sección.
- **Lo que llega en otro hito** se declara apagado con su hito (`{ texto, hito: 'H13–H14' }` o un
  módulo con `hito` y `alguno`). Nadie ve un módulo vacío.
- **En los e2e se navega con `irA(page, 'Módulo', 'Pantalla')`** de `e2e/apoyo.ts`. Si el menú
  cambia, se ajusta ahí y no en cada prueba.

## 3. Tipos de pantalla

| Tipo | Ruta | Piezas | Acción principal |
| --- | --- | --- | --- |
| Buscar | `/…` | `EncabezadoPagina`, `BarraFiltros`, `Tabla`, `Paginacion` | El alta (`EnlaceBoton`) |
| Alta y editar | `/…/alta`, `/…/$id/editar` | `PaginaFormulario` | Guardar (al pie, con «Cancelar») |
| Ficha | `/…/$id` | `Ficha`, `ListaDatos`, `Historial` | Editar |
| Documento | `/…/$id` | `Documento`, `useConfirmar`, `HistorialDocumento` | La que toca según su estado |
| Captura larga | `/…/nuevo`, `/…/$id/editar` | `PieAcciones` fijo al pie | Guardar (en la barra) |
| Reporte | `/reportes?vista=…` | `Pestanas` con la vista en la dirección | Exportar, si aplica |
| Bandeja | `/…` | `EncabezadoPagina`, `Tabla` con casillas | Hacer lo elegido (n) |

### Buscar

- **Los filtros viven en la dirección.** La ruta declara `validateSearch` con
  `textoDeBusqueda`, `numeroDeBusqueda`, `siDeBusqueda` y `opcionDeBusqueda` (que solo acepta las
  claves de una lista, como los estados). La pantalla recibe `filtros` y los cambia con
  `useFiltrosEnUrl`; el texto, con `useTextoEnUrl` (espera 250 ms). La página va en `?pagina=` y
  empieza en 1. Así se comparte la búsqueda, «Atrás» regresa a ella y el Inicio puede llevar a
  una búsqueda ya filtrada.
- **Cambiar un filtro regresa a la primera página** (`pagina: undefined`).
- **El nombre o el folio de cada renglón lleva a la ficha.** No hay botones por renglón salvo que
  la acción sea lo único que se hace ahí (una bandeja).
- **Nada de formularios en la búsqueda.** Si hace falta capturar, es otra ruta.

### Documento

- Las acciones se declaran como `OpcionDocumento` con `puede` tomado de `acciones` del backend:
  la interfaz no calcula si algo se puede. Lo que no se puede por estado o permiso **no aparece**;
  solo se ve apagado, con su razón, lo que se puede pero todavía no («Guarda primero lo
  capturado»).
- Cancelar, rechazar, cerrar, revertir y retirar firmas son peligrosas: van al final de «Más
  acciones» y piden confirmación con `useConfirmar` (con `motivo` si el backend lo pide).
- La pestaña Historial sale de `/api/v1/historial/{entidad}/{id}`: el módulo publica su
  `FuenteHistorial` con quién la ve.

## 4. Mis pendientes

Si el módulo nuevo deja trabajo esperando a alguien (algo por autorizar, por revisar, por
firmar), ese trabajo sale en el Inicio:

1. **Backend:** en el paquete `aplicacion` del módulo, un `@Component` que implementa
   `FuentePendientes` (de `compartido`). Cuenta con las **mismas consultas** de su bandeja o
   búsqueda (mismo alcance por contrato, sin lo que la persona capturó si es para autorizar) y
   solo agrega la clave si a la persona le toca (`Autorizacion.tiene(...)`); si no le toca, no la
   manda, ni en cero. Una prueba en el `Criterio…Test` del hito por cada rol que la ve y uno que
   no.
2. **Frontend:** la clave en `PENDIENTES` de `features/inicio/pendientes.ts`, en su lugar por
   urgencia, con su texto, una línea de ayuda y el destino: la búsqueda con el filtro puesto
   (`a('/presupuestos', undefined, { estado: 'por-revisar' })`).
3. La descripción de `clave` en `FuentePendientes.Pendiente` (y `make api`) dice qué claves hay.

Cualquier cambio guardado vuelve a contar los pendientes (el `MutationCache` de `main.tsx`); no
hace falta invalidarlos a mano.

## 5. Teclado

- **Atajos del marco:** Ctrl+K busca, N es nuevo, / va al filtro, ? muestra los atajos y Esc
  cierra. No se usan otras letras sueltas: chocarían con lo que se escribe.
- **Para que / encuentre el filtro,** los filtros van dentro de `BarraFiltros` (que es
  `role="search"`) o el campo es `type="search"`.
- **Todo se alcanza con Tab** en el orden en que se lee. Los diálogos y cajones se abren desde el
  estado de la pantalla y regresan el foco solos (`useRegresoDeFoco`).
- **Atajos propios de una pantalla:** solo si la tarea lo pide (capturar cientos de renglones) y
  con Ctrl o Alt, documentados en el diálogo de atajos.

## 6. Accesibilidad

Lista para revisar cada pantalla antes del PR:

- [ ] Un solo `h1` (el título del encabezado) y un `h2` por sección.
- [ ] Cada campo con su etiqueta (`Campo`, `Seleccion`, `Area` la ponen); los grupos de casillas
      con `fieldset` y `legend`.
- [ ] Los botones de solo ícono llevan `aria-label`; los íconos, `aria-hidden`.
- [ ] Nada se distingue solo por el color: el estado lleva su palabra («Vencido», «Urgente»).
- [ ] Contraste: texto normal con `text-texto` o `text-tenue` (5.9:1 sobre blanco). `text-tenue/60`
      y menos, solo para lo apagado. Las orillas de los campos con `border-borde-campo` (3.3:1).
- [ ] Foco visible: las piezas ya lo traen; lo propio usa `focus-visible:outline-2
      focus-visible:outline-marca`. Nunca `outline-none` sin un reemplazo.
- [ ] Los resultados que cambian solos («124 requisiciones», «Guardado») van en `aria-live` (el
      `resultado` de `BarraFiltros`, `Aviso`).
- [ ] Las tablas con `Tabla` (encabezados `th`); sin tablas para acomodar cosas.
- [ ] El título de la pestaña lo pone el marco con el nombre de la pantalla o el folio de la
      ficha (`useNombreFicha`).

## 7. Tablet del almacén

- Por debajo de 1024 px el menú es un cajón y los filtros se apilan: no fijes anchos.
- Botones y renglones de al menos 44 px de alto (`min-h-11`); los menús y el panel crecen a 48
  px con el dedo (`pointer-coarse:min-h-12`).
- En las capturas largas, «Guardar» va en `PieAcciones`, siempre a la vista sobre el teclado.
- Nada que solo se vea al pasar el cursor.

## 8. Textos

- Español de México, de tú, cortos. Los botones dicen lo que hacen: «Autorizar», «Armar pedido»,
  no «Aceptar» ni «Procesar».
- «Más acciones» para el menú; «Nuevo …» o «Alta de …» para dar de alta; «Buscar …» para la
  búsqueda en el panel.
- Una confirmación dice qué pasa y si se puede deshacer; si pide motivo, dice para qué se guarda.
- Los errores dicen qué hacer, no el código: el backend manda el mensaje en `ErrorNegocio`.

## 9. Pruebas

- Testing Library por rol y nombre (`getByRole('button', { name: 'Autorizar' })`), nunca por
  clase. Una prueba por estado del documento que cambie la acción principal.
- Las reglas (quién puede, el alcance) se prueban en el backend; la interfaz prueba que muestra lo
  que el backend dice.
- Un e2e por pantalla nueva con `irA`, en escritorio y en teléfono (el proyecto «telefono» usa el
  cajón).
