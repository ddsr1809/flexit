# ADR-017 · Interfaz por módulos: una pantalla por tarea, una acción principal

**Contexto.** Hasta H9 la interfaz creció pantalla por pantalla: un menú plano de 21 entradas, la
búsqueda y el formulario de alta en la misma página, y documentos con hasta 17 botones sueltos.
Con H10 a H17 llegan unos 15 módulos más (presupuestos, control de obra, cotizaciones, destajo,
estimaciones) que reemplazan a OPUS. La constructora pidió una interfaz inspirada en OPUS (el
explorador por módulos) sin copiarla: nada de cinta de botones ni ventanas encimadas. Los hitos de
interfaz I1 a I6 (issues 99 a 130) la rehicieron; esta decisión fija el patrón para lo que sigue.

**Decisión.**

- **Menú por módulos:** una columna de módulos (a lo más 8) y el panel del módulo abierto, con
  secciones y pantallas; en pantallas angostas, un cajón. El árbol vive en `menu.ts` con el mismo
  permiso que cada ruta. Lo que llega en otro hito se ve apagado con su hito. Ctrl+K busca en el
  mismo árbol.
- **Una pantalla, una tarea, una dirección:** buscar (`/…`), dar de alta (`/…/alta`), la ficha
  (`/…/$id`) y editar (`/…/$id/editar`) son rutas distintas. Los filtros de una búsqueda y la
  pestaña de una ficha viven en la dirección.
- **Una acción principal visible:** a la derecha del título; lo demás en «Más acciones», con lo
  peligroso al final y con confirmación. En un documento, la acción principal es la que toca según
  su estado, y lo que se puede hacer lo dice el backend (`acciones`): la interfaz no muestra
  botones apagados.
- **El Inicio es por rol («Mis pendientes»):** cada módulo cuenta lo que le toca a la persona con
  un bean `FuentePendientes` y las mismas consultas de sus bandejas; `GET /api/v1/pendientes` los
  junta. Cada pendiente lleva a su búsqueda ya filtrada. Además, accesos «Nuevo…» según permisos y
  las pantallas recientes (en el navegador, por usuario).
- **Teclado y accesibilidad como parte del patrón:** atajos N, / y ? además de Ctrl+K; foco
  visible, contraste AA en los colores de la marca y título de pestaña por pantalla. Las piezas de
  `components/ui` (Radix sin estilos + Tailwind) los traen hechos.
- **Sin cambiar reglas de negocio:** la interfaz cambia dónde están las cosas, no qué consultas,
  validaciones o permisos hay. El backend solo creció en lo que la interfaz necesitaba: el alta de
  empleados, el historial por registro y los pendientes.

**Consecuencias.**

- Una pantalla nueva de H10 en adelante sigue `docs/interfaz/guia.md`: se agrega al árbol, usa las
  piezas y, si deja trabajo esperando, publica su `FuentePendientes`.
- Hay más rutas (cada catálogo tiene cuatro) y más archivos por catálogo, a cambio de pantallas
  cortas, enlaces que se comparten y «Atrás» que funciona.
- Los pendientes se cuentan en cada visita al Inicio y cada 5 minutos con las consultas de las
  bandejas (con su tope de 200 renglones); si algún día pesan, cada fuente puede pasar a un
  `count(*)` sin cambiar la API.
- Las recientes no viajan entre computadoras ni se respaldan: son una comodidad del navegador.
- Préstamos, Aperturas, Migración e Incidentes todavía llevan un formulario en la búsqueda; se
  separan con este patrón cuando se toquen.
