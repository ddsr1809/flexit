# Prueba de la maqueta (I1 · issue 101)

La maqueta es `docs/interfaz/maqueta/index.html`: se abre con doble clic en cualquier navegador,
sin servidor y sin internet. Para quien no tiene el repositorio, la misma maqueta está publicada en
https://claude.ai/artifact/1KuijnxdCRaR73nCo8nnwM (privada hasta que se comparta). No llama a la API ni guarda nada; los datos son inventados. La barra
amarilla de arriba no es parte de la interfaz: sirve para elegir el rol y el estado de la
requisición durante la prueba.

## Qué se quiere saber

1. ¿Cada quien encuentra su pantalla en **dos clics o menos**, o con Ctrl+K?
2. ¿Se entiende que **buscar y dar de alta** son lugares distintos?
3. ¿La **acción principal** de la requisición es la que la persona esperaba en cada estado? ¿Encuentra
   lo demás en «Más acciones»?
4. ¿El **árbol de módulos** tiene sentido para cada rol? En especial: ¿dónde buscaría Materiales?
5. ¿Sirve en la **tablet** del almacén (menú como cajón, botones abajo en el alta)?

## Quiénes

| Persona | Rol en la maqueta | Por qué |
| --- | --- | --- |
| Almacenista del frente piloto | Almacenista | Surte requisiciones y usa la tablet |
| Un residente | Residente | Crea y envía requisiciones |
| Administración | Administración | Es la única que ve Empleados y Usuarios |
| (Recomendado) Coordinación | Coordinación | Es quien autoriza requisiciones; sin ella el paso «Por autorizar» lo hace quien conduce la prueba |

Una sesión por persona, de 20 a 30 minutos, en su equipo de trabajo (la tablet para el
almacenista). Conduce una persona y otra anota; si es una sola, que grabe la pantalla con permiso.

## Cómo conducir

- Antes de empezar: «Probamos la pantalla, no a ti. Si algo no se entiende, es culpa de la pantalla».
- Lee la tarea en voz alta y no señales dónde está nada. Pide que piense en voz alta.
- Si se atora más de un minuto, anota «ayuda» y muéstrale; sigue con la siguiente tarea.
- Antes de cada persona pulsa **Reiniciar** y elige su rol.

## Tareas

### Administración (rol Administración)

1. «Busca a Carlos Medina y dime su NSS.»
2. «Llegó un trabajador nuevo, Juan Pérez Soto. Dalo de alta.» (Primero con NSS `76059932110`, que
   ya existe: ¿entiende el aviso y llega a la ficha del que ya existe? Luego con otro NSS.)
3. «Muéstrame los empleados que faltan de revisar.»
4. «¿Dónde darías de alta un material nuevo?» (No se completa: solo dónde lo busca.)
5. «Abre la pantalla de usuarios sin usar el menú.» (Ctrl+K.)

### Residente (rol Residente; estado Borrador)

1. «Abre la requisición REQ-2027-0042.»
2. «Ya está lista: mándala a autorizar.»
3. «¿Cómo cancelarías una requisición que ya no se necesita?» (Que llegue a «Más acciones», no que
   la cancele.)
4. «¿Dónde ves cuánto llevas gastado en tu contrato?»

### Coordinación (rol Coordinación; estado Por autorizar)

1. «Te llegó una requisición para autorizar: autorízala.»
2. Pulsa Reiniciar, pon el estado en Por autorizar: «Ahora recházala porque falta el lote».

### Almacenista (rol Almacenista; estado Autorizada; en la tablet)

1. «Abre el menú y busca la requisición REQ-2027-0042.»
2. «Súrtela.»
3. «¿Dónde harías una recepción de compra?» (Que llegue a Almacén › Documentos › Nuevo.)
4. «¿Dónde ves la existencia de cemento?»

## Qué anotar por tarea

| Tarea | ¿La hizo? (sí / con ayuda / no) | Clics o tiempo | Dónde buscó primero | Lo que dijo |
| --- | --- | --- | --- | --- |
| | | | | |

Al final, tres preguntas: ¿qué fue lo más fácil?, ¿qué fue lo más confuso?, ¿qué extrañas de la
pantalla de hoy?

## Cómo se decide

- **Aprobado** si cada tarea la hacen al menos dos de tres personas sin ayuda, y nadie tarda más de
  dos clics en llegar a su pantalla de todos los días.
- Lo que falle se corrige en `arbol-navegacion.md` (sección «Cambios acordados») y en la maqueta,
  y se vuelve a probar solo esa parte.
- Las respuestas de la sección «Para decidir en la revisión» del árbol se anotan ahí con la fecha.

## Resultados

_Se llena después de las sesiones: fecha, quién probó (solo el rol, sin nombres), tareas
completadas y los cambios que salieron._
