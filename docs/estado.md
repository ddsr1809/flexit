# Estado del proyecto

Última actualización: 9 dic 2026 · Hito en curso: **H9 · Estabilización** (semanas 16 y 17) ·
Interfaz: **I6 · Inicio por rol y pulido** (I1 espera las sesiones de prueba)

## H1 · issues 1 a 11

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 1 | Repositorio, protección de main, plantillas, CODEOWNERS, Dependabot | Hecho en el código; falta crear el repositorio y correr `tools/github/configurar-repo.sh` | `.github/`, runbook `primer-arranque.md` |
| 2 | Esqueleto Spring Boot 4.1 + Modulith + wrapper + ModularidadTest | Hecho | `ModularidadTest`, `ArquitecturaTest` |
| 3 | Docker Compose local y Makefile | Hecho | `make dev`, `make sql` |
| 4 | Flyway con roles app y migrador; V001 y V002 | Hecho | `Migraciones.java`, `tools/pruebas-sql` |
| 5 | CI: formato, pruebas con Testcontainers, cobertura, gitleaks | Hecho | `ci.yml` |
| 6 | Terraform de preproducción, firewall, DNS; cloud-init endurecido | Hecho en el código; falta el primer `apply` | `infra/terraform/` |
| 7 | Dockerfile, imagen en GHCR con Trivy, despliegue automático a preproducción | Hecho en el código; falta el primer despliegue | `Dockerfile`, `release.yml`, `desplegar.sh` |
| 8 | Login, sesión JDBC, CSRF, Argon2, roles y permisos | Hecho | `AutenticacionTest` |
| 9 | Seguridad por empresa: RLS, contexto por conexión, pruebas con dos empresas | Hecho | `SeguridadPorEmpresaTest`, `tools/pruebas-sql` |
| 10 | Bitácora con trigger JSONB; folios por tipo y año | Hecho | `BitacoraYFoliosTest`, `tools/pruebas-sql` |
| 11 | Frontend: Vite, rutas, login, marco, cliente OpenAPI | Hecho | `npm test`, Playwright en CI |

### Qué ya se verificó y qué no

- **Verificado:** las migraciones y las defensas de la base (15 pruebas SQL contra PostgreSQL 16:
  RLS en lectura y escritura, permisos del rol app, bitácora sin contraseñas, folios sin huecos,
  bloqueo a los 5 intentos); el frontend (tipos, lint, 11 pruebas, build) y los selectores de
  Playwright contra una API simulada; Dockerfile, scripts, compose y workflows con sus linters.
- **Se verifica por primera vez en CI:** la compilación y las pruebas del backend Java (el entorno
  donde se escribió no llegaba a Maven Central) y el flujo completo de Playwright. `terraform
  validate` y `terraform fmt` también corren en CI.
- **Criterios de aceptación de H1 pendientes de demostrar en preproducción:** PR fusionado visible
  en menos de 15 minutos; prueba de dos empresas en verde; `ModularidadTest` en verde.

## Decisiones de esta etapa

- Flyway por su API con rol migrador y app en modo validar (ADR-003).
- Acciones de GitHub fijadas por SHA tras el ataque a trivy-action (ADR-005).
- Login con usuario y contraseña; segundo factor (TOTP) para administración y dirección queda
  para H7, antes de producción.
- Sin JPA todavía: H1 usa JdbcClient. Spring Data JPA entra en H2 con los catálogos.
- `traceId` en logs: por ahora un identificador por petición (`X-Request-Id`); el rastreo con
  OpenTelemetry entra con la observabilidad del mes 2.
- Almacenamiento de objetos (S3) y respaldos con restic: en H4 (fotos de merma) y H7.

## H2 · issues 12 a 16

Hito en curso: **H2 · Catálogos y estructura** (semanas 3 y 4).

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 12 | estructura: cliente, frente, contrato (API + pantallas) | Hecho | `CriterioH2Test`, pantalla Contratos y Catálogos |
| 13 | estructura: unidad de obra, tipo de unidad, prototipo; alcance por contrato | Hecho | `CriterioH2Test.elResidenteSoloVeLosLotesDeSuContrato`, `ClaveUnidadTest` |
| 14 | estructura: paquetes, contrato_paquete y equivalencia Ruba ↔ RM | Hecho | `CriterioH2Test`, pantalla Paquetes |
| 15 | catalogo: unidades de medida, conversiones, categorías | Hecho | `ConversionesTest`, `tools/pruebas-sql` |
| 16 | catalogo: materiales con búsqueda y proveedores | Hecho | `CriterioH2Test`, e2e `estructura.spec.ts` |

### Qué ya se verificó y qué no

- **Verificado:** migraciones V003 a V005 y 19 pruebas SQL nuevas contra PostgreSQL 16 (FK
  compuestas que impiden ligar datos de otra empresa, un lote por frente, equivalencia solo cliente
  ↔ propio, unidades del sistema de solo lectura, búsqueda con pg_trgm, bitácora); cada consulta
  de los repositorios corrida a mano contra una base con datos; el código nuevo compilado contra
  firmas de las APIs; la lógica de claves de lote y conversiones; frontend (tipos, lint, 19 pruebas,
  build) y el e2e del demo en Chrome contra una API simulada, en escritorio y teléfono.
- **Se verifica por primera vez en CI:** compilación y pruebas del backend con Spring
  (`CriterioH2Test`, `ModularidadTest`, `ContratoApiTest`), formato con spotless y el e2e contra
  la app real. `frontend/openapi.json` se escribió a mano con la forma que publica springdoc: correr
  `make api` con el backend arriba y revisar que el diff sea vacío.
- **Criterio de aceptación de H2 pendiente de demostrar en preproducción:** capturar a mano un
  contrato con 3 lotes y 5 materiales; el residente solo ve los lotes de su contrato. Demo: alta
  del contrato 60-KZ7-MF6-C002-2026 con dos lotes y búsqueda de un material por nombre parcial.

### Corrección de H1 encontrada al correr las pruebas por primera vez

Con una sesión abierta, cada petición agotaba el pool de conexiones: leer el usuario en sesión
carga la sesión de la base, esa conexión preguntaba otra vez por el usuario y así en cadena hasta
tomar las 20 conexiones (`CannotGetJdbcConnectionException`, y de ahí 27 pruebas en rojo).
`ContextoEmpresa.actual()` ya no vuelve a leer el contexto mientras lo está leyendo; la prueba es
`ContextoEmpresaTest`. `make sql` usa el cliente de la imagen de PostgreSQL si la máquina no
tiene `psql`.

Después, dos ajustes más para Spring Boot 4 / Spring 7: `ManejadorErrores` va antes que el
manejador de Problem Details de Boot (si no, los errores de validación salían sin `codigo` ni
`campos`), y las pruebas de RLS y permisos revisan el mensaje de PostgreSQL en la causa raíz,
porque Spring 7 ya no lo copia en la excepción traducida.

### Decisiones de esta etapa

- `usuario_contrato` quedó como `estructura.contrato_usuario` (ADR-006).
- JdbcClient también para catálogos; versión e `If-Match` en todo cambio (ADR-007).
- Permisos nuevos: `catalogo:editar` (compras y administración) y `estructura:ver-todo` (todos
  menos residente). La estructura la escribe `sistema:administrar`.
- Unidades de medida y conversiones generales son del sistema (`empresa_id` NULL), visibles para
  todas las empresas y de solo lectura para la app; cada empresa agrega las suyas.
- Clasificaciones de costo: las 8 razones del almacén, como catálogo fijo del sistema.
- Nombres de materiales, clientes, proveedores y paquetes se comparan normalizados
  (`compartido.normalizar`: sin acentos, mayúsculas, espacios simples): "CEMENTO  GRÍS" es el mismo
  material que "Cemento gris".

## H3 · issues 17 a 20 y 42 a 45

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 17 | importacion: motor de carga (subir, filas, reporte, confirmar) | Hecho | `CriterioH3Test`, pantalla Migración |
| 42 | Esquema `migracion`, perfiles por hoja y lectura en streaming | Hecho | V006, `LibroXlsxTest`, `tools/pruebas-sql/migracion.sql` |
| 43 | Motor de reglas: normalización, alias, cuarentena, versión de reglas, idempotencia y reversa | Hecho | `ImportadoresTest`, `CriterioH3Test` |
| 44 | Pantallas: cargas, orden, cuarentena, alias, bitácora | Hecho | e2e `migracion.spec.ts` |
| 18 | Importadores de frentes, contratos, lotes, prototipos y paquetes | Hecho | `ImportadoresTest` |
| 19 | Importadores de materiales y proveedores | Hecho | `ImportadoresTest`, `CriterioH3Test` |
| 45 | Importador de personas (SUA, destajo, almacén) con sugerencias de parecido | Hecho | `ImportadoresTest`, pantalla Personas |
| 20 | Carga de los datos en preproducción y validación con coordinación | Pendiente: lo hace administración | `docs/runbooks/migracion-catalogos.md` |

### Qué ya se verificó y qué no

- **Verificado:** V006 y 13 pruebas SQL nuevas contra PostgreSQL 16 (RLS de `migracion` y
  `persona`, idempotencia por sha256, reversa que no toca otra empresa ni borra si algo usa lo
  creado, sin empresa no corre); el dominio (lector, reglas e importadores, Java puro) con 24
  pruebas sobre las muestras anonimizadas; el orden de carga completo contra los **tres Excel
  reales** en una simulación en memoria (resultados en el runbook), y que subirlos por segunda vez
  no crea nada; el código de aplicación compilado contra firmas de las APIs de Spring; frontend
  (tipos, lint, 25 pruebas, build) y las pantallas en Chrome contra una API simulada, en
  escritorio y a 412 px.
- **Se verifica por primera vez en CI:** `CriterioH3Test` (por HTTP real: orden de carga, subir el
  mismo archivo dos veces, cuarentena, confirmar, revertir, `CARGA_EN_USO`, permisos y otra
  empresa), el formato con spotless y el e2e contra la app real. `frontend/openapi.json` se escribió
  a mano: correr `make api` y revisar el diff.

### Decisiones de esta etapa

- Lector de .xlsx propio (StAX), archivo en `migracion.archivo` hasta S3, proceso en la misma
  petición; el segundo plano llega en H5 (ADR-008).
- `persona` en `organizacion`, permiso `personas:administrar` (solo administración); reversa por
  `origen_carga` con funciones `SECURITY DEFINER` (ADR-009).
- La relación lote → contrato no está en ningún Excel: la decide coordinación en la cuarentena, por
  manzana, o con una hoja "Lotes" (frente, contrato, manzana, lote, prototipo).
- Paquetes: la equivalencia Ruba ↔ RM es por sección (los renglones de las dos listas no se
  corresponden). Un concepto repetido en la misma sección es otro paquete ("… (2)").
- Precio de referencia de materiales: ponderado sin IVA y neto de descuento desde Entradas. Los que
  no tienen entradas con precio entran sin él (advertencia), salvo que se capture en la cuarentena.
- Un apodo del destajo o del almacén nunca se da de alta solo; uno del SUA sí, salvo que se parezca
  a otra persona (≥ 0.85).

## H4 · issues 21 a 31

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 21 | Almacenes, saldo y kardex (esquema y repositorios) | Hecho | V007, `tools/pruebas-sql/inventario.sql` |
| 22 | Recepción con costo promedio, conversión de unidad, descuento y flete | Hecho | `CosteoTest`, `CriterioH4Test` |
| 23 | Vale con bloqueo de fila y costo congelado; autorización del residente o coordinación | Hecho | `CriterioH4Test` |
| 24 | Prueba de concurrencia de 50 salidas simultáneas | Hecho | `CriterioH4Test.cincuentaSalidasSimultaneasNoDejanNegativo` |
| 25 | Reparto entre varias unidades | Hecho | `CosteoTest`, `CriterioH4Test.unBoteRepartidoEntre18LotesSumaExacto`, `reparto.test.ts` |
| 26 | Devolución de obra y devolución a proveedor | Hecho | `CriterioH4Test.devolverYCancelarRegresanExistenciaYCosto` |
| 27 | Traspaso entre almacenes y reasignación entre lotes, con autorización | Hecho | pantalla Documentos |
| 28 | Merma con foto y préstamo de herramienta | Hecho | pantalla Préstamos; `compartido.archivo` |
| 29 | Ajuste de costo por diferencia de factura | Hecho | `CosteoTest.elAjusteDeFacturaSeDivideEntreAlmacenYVales` |
| 30 | Conteo físico y ajuste; cierre de mes | Hecho | pantallas Conteo físico y Cierre de mes |
| 31 | Pantallas de almacén | Hecho | e2e `inventario.spec.ts`, `Buscador.test.tsx` |

### Qué ya se verificó y qué no

- **Verificado:**
  - V007 y 29 pruebas SQL nuevas contra PostgreSQL 16: existencia nunca negativa, kardex que ni
    el dueño de las tablas modifica, salida sin contrato, lote de otro contrato, quien captura no
    autoriza, documento aplicado inmutable, mes cerrado, conteo, merma sin foto y RLS.
  - El dominio de costeo (Java puro) con 15 pruebas.
  - **Los servicios reales contra PostgreSQL**, sin Spring, con un JdbcClient mínimo sobre JDBC
    (fuera del repositorio): 18 escenarios, de la recepción al cierre de mes. Incluye 60 vales
    de 1 saco contra 50 sacos en hilos simultáneos (pool de 20 conexiones): aplican 50, se
    rechazan 10, la existencia queda en 0 y el kardex suma 0, en tres corridas. Al final, para
    cada material y almacén, existencia = Σ kardex y valor = Σ importes.
  - El código compilado contra firmas de las APIs de Spring y con google-java-format 1.28.
  - Frontend: tipos, lint, 34 pruebas y build. Pantallas en Chrome contra una API simulada, en
    escritorio y a 412 px.
- **Se verifica por primera vez en CI:** `CriterioH4Test` por HTTP real, con Spring
  (`@PreAuthorize`, transacciones y el pool de Hikari), `ModularidadTest` con las APIs nuevas, el
  formato con spotless y el e2e `inventario.spec.ts`. `frontend/openapi.json` se generó desde los
  records de Java con las convenciones de springdoc: correr `make api` y revisar el diff.
- **Criterio de aceptación de H4 pendiente de demostrar en preproducción:** el almacenista captura
  una semana real del Excel (unos 500 movimientos) en menos de 4 horas.

### Decisiones de esta etapa

- **Un almacén por frente** (CORCELES, PALERMO, GRANADA). Un vale solo va a lotes del frente
  de su almacén. Si el material está en otro almacén, se traspasa primero.
- **El vale lo autoriza el residente del contrato o coordinación** (permiso nuevo
  `vale:autorizar`), en grupo desde la bandeja. Traspaso, reasignación, merma y ajuste de costo
  los autoriza coordinación o dirección. Nadie autoriza lo que capturó (regla 5, también en la
  base).
- **Ajuste de costo por factura:** lo que queda en el almacén ajusta el promedio; lo que ya salió
  se carga como ajuste a los lotes de los vales posteriores a la recepción, en proporción a lo que
  cada uno conserva (ADR-010).
- Valuación con valor y existencia en el saldo; el costo de obra en `inventario.cargo`. Es la
  fuente de los reportes de H6 (ADR-010).
- Préstamo: aparta existencia (`saldo.prestado`). Una pérdida crea una merma que coordinación
  autoriza.
- Conteo a ciegas: quien cuenta no ve la existencia del sistema. Lo cierra administración, y no
  quien lo abrió. Mientras está abierto, el almacén no aplica movimientos.
- Cierre de mes en orden, sin documentos pendientes del mes. No se reabre desde la app.
- Fotos de merma en `compartido.archivo` (base de datos), detrás de `compartido.Almacenamiento`.
  Pasan a S3 en H7.
- Cancelar un vale o una recepción aplicados crea su inverso (devolución o devolución al
  proveedor). Los demás documentos aplicados se corrigen a mano con su inverso.
- Rendimiento del frontend: cada pantalla se carga bajo demanda (`lazyRouteComponent`). El JS
  inicial baja de 590 a 440 kB (de 180 a 140 kB comprimido).

## H5 · issues 46 a 51

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 46 | Esquema `historico` con RLS y la vista de costo que une histórico y vivo | Hecho | V008, `tools/pruebas-sql/historico.sql` |
| 47 | Histórico de entradas y valuación ponderada sin IVA, con precios estimados | Hecho | `ImportadoresHistoricoTest`, `CriterioH5Test` |
| 48 | Histórico de salidas: reparto de lotes, "Sin asignar", devoluciones, reasignaciones | Hecho | `ImportadoresHistoricoTest`, `CriterioH5Test` |
| 49 | Histórico de Semanal, faltantes diarios y préstamos | Hecho | `ImportadoresHistoricoTest` |
| 50 | Histórico del SUA: altas, asistencia diaria, asignaciones, doble asistencia | Hecho | `ImportadoresHistoricoTest`, `CriterioH5Test` |
| 51 | Histórico de destajo: pagos parciales, montos compartidos, "sobre importe" | Hecho | `ImportadoresHistoricoTest`, `CriterioH5Test` |
| — | Conciliación de totales y la historia del lote (demo) | Hecho | pantalla de la carga, *Contratos › lote* |
| — | Carga de los Excel en preproducción y validación con administración | Pendiente: lo hace administración | `docs/runbooks/migracion-historico.md` |

### Qué ya se verificó y qué no

- **Verificado:**
  - V008 y 21 pruebas SQL nuevas contra PostgreSQL 16: histórico inmutable incluso para el dueño,
    solo la reversa borra (y solo lo de su empresa, nunca sin empresa), FK compuestas (lote de otro
    contrato, carga o persona de otra empresa), cuarentena que no entra, vistas de costo con el RLS
    de quien consulta.
  - El dominio (Java puro): 9 pruebas nuevas sobre las muestras `muestra-historico-*.xlsx`, una por
    regla; las 24 de H3 siguen en verde.
  - **El orden de carga completo (H3 + H5) con los tres Excel reales, por los servicios reales
    contra PostgreSQL** como rol `app` con RLS, sin Spring (un JdbcClient mínimo sobre JDBC, fuera
    del repositorio): 15 cargas, más de 13,000 renglones de histórico, todas las conciliaciones de
    totales en 0, la demo del lote, permisos que ocultan importes y datos personales, la reversa
    que respeta dependencias y el archivo que se vuelve a subir. Resultados en el runbook.
  - El escenario de `CriterioH5Test` corrido por el servicio real contra PostgreSQL da los mismos
    conteos que la prueba espera.
  - El código compilado contra firmas de las APIs de Spring y con google-java-format 1.28.
  - Frontend: tipos, lint, 40 pruebas (6 nuevas) y build.
- **Se verifica por primera vez en CI:** `CriterioH5Test` por HTTP real con Spring,
  `ModularidadTest` con el módulo nuevo `historico`, spotless y los e2e existentes.
  `frontend/openapi.json` se escribió a mano con las convenciones de springdoc: correr `make api`
  y revisar el diff.
- **Criterio de aceptación de H5 pendiente de demostrar en preproducción:** cargar los Excel,
  resolver la cuarentena (unas 120 decisiones), verificar 30 renglones al azar y la demo del lote
  Mza 16 Lote 34.

### Decisiones de esta etapa

- **El histórico vive aparte del kardex**, en el esquema `historico` y su módulo; los reportes
  suman histórico y vivo por `reportes.v_costo_unidad` (ADR-011).
- **Valuación del histórico: ponderado acumulado** de las entradas hasta la fecha de la salida,
  sin IVA. Antes de la primera entrada o sin entradas, costo estimado (ADR-011).
- **"Sin asignar" es la salida sin lote** (`unidad_obra_id` nulo), con el contrato si la manzana es
  de uno solo. Las salidas al propio almacén quedan sin frente.
- **Una decisión de lote vale para el grupo**: todos los renglones con el mismo frente, manzana y
  lote escritos igual (en el destajo, toda la columna).
- **Paquetería y solicitantes del almacén no bloquean**: advertencias que se ligan con alias
  (`paquete` es una entidad de alias nueva). Trabajadores del destajo y personas del SUA sí.
- **Una carga vigente por tipo de histórico** (el SUA, por mes). Una carga que el histórico usa no
  se revierte mientras siga confirmado lo que depende de ella.
- El SUA se sube con su mes y el destajo con el año de sus semanas; el mes del SUA tiene que
  coincidir con el de sus hojas.
- Se migran también los vales no entregados (153), marcados: no suman al costo.
- Además de las reglas de transformación del plan, dos que salieron de los Excel reales: las
  cantidades de Salidas capturadas como fórmula (`=1/3`, 413 renglones) se evalúan igual que los
  pagos del destajo, y un renglón de subtotales `=SUM(…)` en el destajo no es un pago.
- La carga sigue en la misma petición: Salidas valida en 1.8 s y confirma en 1.9 s.

## H6 · issues 32 a 38 y 52

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 32 | Requisición por contrato y lote, con autorización (quien pide no autoriza) | Hecho | V009, `CriterioH6Test`, `tools/pruebas-sql/abastecimiento.sql` |
| 33 | Reserva al autorizar; el vale ligado la consume y el vale suelto no la toma | Hecho | `CriterioH6Test`, `abastecimiento.sql` |
| 34 | Faltantes por proveedor sugerido y pedido a proveedor | Hecho | `CriterioH6Test`, `AvanceTest` |
| 35 | Recepción contra pedido que aparta para la requisición más urgente | Hecho | `CriterioH6Test` |
| 36 | Presupuesto por lote con aviso al 80% y al 100% | Hecho | `CriterioH6Test`, `SemaforoTest` |
| 37 | Reportes de costo por contrato, lote, paquete, razón y mes (histórico + vivo) | Hecho | `CriterioH6Test`, `reportes.spec.ts` |
| 38 | Exportación a Excel de cada reporte | Hecho | `LibroExcelTest`, `reportes.spec.ts` |
| 52 | Conciliación de un contrato contra la hoja de su frente, con cada diferencia explicada | Hecho | `ConciliacionHojaTest`, runbook |
| — | Prueba de carga p95 < 500 ms | Script listo; falta correrla en preproducción | `make carga` |
| — | La junta del miércoles con el reporte del sistema | Pendiente: dirección | `docs/runbooks/abastecimiento-y-reportes.md` |

### Qué ya se verificó y qué no

- **Verificado:**
  - V009 y 29 pruebas SQL nuevas contra PostgreSQL 16: reservado = suma de reservas, la app no
    borra reservas, ligas de vale y recepción con el mismo material, lo recibido no pasa de lo
    pedido, documentos cerrados que no cambian, vistas con el RLS de quien consulta.
  - **El ciclo completo por los servicios reales contra PostgreSQL** como rol `app` con RLS, sin
    Spring: recepción, requisición de 12 sacos para dos lotes y pintura, reserva de 10, vale suelto
    rechazado, faltantes, pedido, recepción parcial que aparta, vale ligado que consume lo
    apartado, avance 88.24%, cierre de pedido que regresa el faltante, alcance del residente,
    conteo que recorta reservas, y al final existencia = Σ kardex y reservado = Σ reservas.
  - **La conciliación con el Excel real de almacén**: CORCELES, PALERMO y GRANADA, sistema +
    efectos = hoja en cada lote (0.5–2.2 s); el recálculo de la hoja coincide con los valores
    guardados en sus 225 columnas de lote. Resultados en el runbook.
  - Reportes sobre el histórico sembrado desde el Excel real: 28–97 ms cada uno con un usuario;
    los .xlsx abren en LibreOffice y openpyxl.
  - El código compilado contra firmas de las APIs de Spring y con google-java-format 1.28.
  - Frontend: tipos, lint, 51 pruebas (11 nuevas) y build.
- **Se verifica por primera vez en CI:** `CriterioH6Test` por HTTP real con Spring,
  `ModularidadTest` con los módulos `abastecimiento` y `reportes` usando `InventarioApi` y
  `AbastecimientoApi`, spotless y el e2e `reportes.spec.ts`. `frontend/openapi.json` se generó
  desde las clases compiladas imitando a springdoc (verificado contra los endpoints existentes):
  correr `make api` y revisar el diff.
- **Criterio de aceptación de H6 pendiente de demostrar en preproducción:** el ciclo con usuarios
  reales sin tocar Excel, la conciliación de un contrato con dirección y `make carga` contra
  preproducción.

### Decisiones de esta etapa

- **La reserva es de inventario** (`inventario.reserva`, un renglón por renglón de requisición) y
  `saldo.reservado` es su suma por trigger. Abastecimiento aparta y libera por `InventarioApi`
  (ADR-012).
- **Lo surtido y lo recibido se calculan** de los documentos aplicados ligados por renglón, netos
  de devoluciones. Un documento ligado no se corrige: se cancela.
- **Faltante = pendiente − (apartado o en vale) − por recibir.** Compras lo ve agrupado por el
  último proveedor del material (sistema; si no, histórico del Excel).
- **Recibir contra pedido crea y aplica la recepción** con el precio del pedido y aparta lo
  recibido por urgencia y fecha requerida.
- **Presupuesto por lote** en `unidad_obra.presupuesto_material`, asignado por prototipo o lista
  (permiso nuevo `presupuesto:editar`); solo cuenta Programa; aviso al 80%, rebasado al 100%.
- **Reportes sobre vistas `security_invoker`**, sin vistas materializadas (no llevan RLS), y
  Excel propio sin fórmulas.
- **Conciliación**: recalcula la hoja del frente desde las celdas capturadas del archivo de la
  carga confirmada y explica cada diferencia por motivo. Hallazgo: seis cantidades de Salidas son
  copias de `=2/8` sin texto de fórmula; el importador de H5 las deja en cuarentena.
- IVA del pedido: el del renglón, el del proveedor o 8%.

## H7 · issues 39, 40 y 53

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 39 | Producción con Terraform, despliegue con aprobación, respaldos y prueba de restauración | Hecho en el código; falta el primer `apply` y el primer release | `infra/terraform/produccion`, `deploy-prod.yml`, `respaldo.sh`, `restaurar.sh`, runbook `produccion.md` |
| 40 | Monitoreo (Uptime Kuma), runbooks y acceso de emergencia | Hecho en el código; falta configurar los monitores y Telegram | `infra/monitoreo`, `vigilar.sh`, runbooks `monitoreo.md`, `incidente.md`, `acceso-emergencia.md` |
| 53 | Ensayo general: migración completa en producción, conciliación y borrado | Herramienta lista; falta correrlo en producción | `tools/ensayo`, runbook `ensayo-general.md` |
| — | Segundo factor (TOTP) para administración y dirección, pendiente desde H1 | Hecho | V010, `SegundoFactorTest`, `TotpTest`, `PantallaLogin.test.tsx` |

### Qué ya se verificó y qué no

- **Verificado:**
  - Respaldo y restauración con los scripts reales contra PostgreSQL 16 (con las migraciones V001
    a V010 y los datos de las pruebas SQL) y restic 0.16.4, la versión de Ubuntu 24.04: respaldo
    con conteo en la misma instantánea mientras otro proceso insertaba sin parar, prueba de
    restauración en una segunda base y restauración en sitio con conteos idénticos, retención por
    etiqueta (un respaldo del mismo día ya no borra otro) y `--confirmo` obligatorio.
  - V010 contra PostgreSQL 16 como rol `app`: RLS, un código no se reusa (`ultimo_paso`), un alta
    confirmada no se sobrescribe, la bitácora no guarda el secreto ni cada uso.
  - TOTP con los vectores del RFC 6238 y Base32 con los del RFC 4648; el cifrado AES-GCM ligado al
    usuario. El código de organización (login en dos pasos, alta, restablecer) compilado contra
    firmas de Spring; formato con google-java-format 1.35 (deja igual todo el código existente).
  - La herramienta del ensayo contra una API simulada: exporta por nombre, repite en otro entorno
    con otros ids, se detiene si un renglón cambió, no empieza sobre un entorno con cargas, revierte
    todo y maneja el segundo factor (6 pruebas, también en CI).
  - Frontend: tipos, lint, pruebas (2 nuevas del login en dos pasos y el alta con QR) y build; el
    generador de QR se carga aparte (+4 kB al inicio).
  - shellcheck, actionlint y el HCL de Terraform sin errores; calendarios de los timers con
    `systemd-analyze`.
- **Se verifica por primera vez en CI:** `SegundoFactorTest` y `TotpTest` con Spring,
  `terraform validate` de `produccion/`, el endpoint `destinos/{entidad}/{id}` y spotless.
  `frontend/openapi.json` se escribió a mano: correr `make api` y revisar el diff.
- **No se pudo probar aquí** (no hay Docker ni nube): la prueba de restauración con la app
  arrancando contra la base temporal, `vigilar.sh` contra contenedores reales, los workflows y
  Uptime Kuma. Se prueban en preproducción y producción siguiendo los runbooks.
- **Criterios de aceptación de H7 pendientes de demostrar:** restauración desde restic en menos de
  2 h; ensayo de punta a punta en menos de 1 h con conciliación limpia; Uptime Kuma avisa al
  apagar la app; revertir una versión en 2 minutos.

### Decisiones de esta etapa

- **Producción solo por release aprobado** (`APROBADORES`) de una imagen que ya quedó sana en
  preproducción (`preproduccion-<sha>`), con respaldo antes de migrar (ADR-013).
- **Respaldos con restic a B2**, con el conteo de renglones en la misma instantánea del volcado y
  la configuración del servidor; retención por etiqueta.
- **Prueba mensual de restauración en una base temporal de producción**, no en preproducción: los
  datos personales del SUA no salen del servidor. Corre con un timer, no con un workflow.
- **Uptime Kuma en preproducción**, solo por Tailscale; producción le manda un latido cada 5
  minutos y el resultado de cada respaldo. Sentry y métricas quedan para la etapa 2.
- **Fotos y evidencias siguen en la base**, no en S3 (se revisa con la app de campo o a los 5 GB).
- **Segundo factor TOTP** obligatorio para `admin` y `direccion` en producción y preproducción
  (`APP_LLAVE_SEGUNDO_FACTOR` en el `.env`; sin ella la app no arranca). Lo restablece otra persona
  de administración. V010 cierra las sesiones abiertas. Se apaga temporalmente para todos con
  `APP_SEGUNDO_FACTOR_ACTIVO=false` (no borra secretos), y quien no está obligado lo desactiva en
  *Segundo factor* del menú lateral con un código de la app (`SegundoFactorOpcionalTest`,
  `SegundoFactorApagadoTest`).
- **Ensayo general** con `tools/ensayo/ensayo.py`: lleva las decisiones de la cuarentena por nombre
  y no por id; el borrado es restaurar el respaldo `ensayo`.

## H8 · issues 41 y 54

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 41 | Saldo de apertura desde el conteo físico, valuado y firmado; arranque del frente piloto | Hecho en el código; falta el corte real | V011, `CriterioH8Test`, `SaldoAperturaTest`, `tools/pruebas-sql/apertura.sql`, pantallas *Apertura*, runbooks `corte.md` y `capacitacion.md` |
| 54 | Carga final, préstamos abiertos como vivos y saldo de apertura desde el conteo | Hecho en el código; falta correrlo en producción | `ensayo.py congelar` y `corte`, carga *Histórico: foto de Existencias*, `ImportadoresHistoricoTest` |
| — | Plan de reversa: lo capturado en el sistema con las columnas de la hoja Salidas | Hecho | `GET /almacenes/{id}/salidas.xlsx`, `LibroExcelTest` |
| — | Capacitación por rol | Guía lista; falta darla | `docs/runbooks/capacitacion.md` |

### Qué ya se verificó y qué no

- **Verificado:**
  - V011 y 27 pruebas SQL nuevas contra PostgreSQL 16 (`apertura.sql`): un almacén con kardex no
    se abre, una apertura vigente por almacén, el conteo de la apertura no genera ajustes ni se
    cierra o cancela por fuera, el almacén no aplica nada antes de su apertura, quien contó no
    firma, dos firmas distintas, lo firmado no cambia, el saldo de apertura necesita las dos firmas,
    aplicada ya no cambia, la existencia del Excel recalculada, la foto de Existencias inmutable y
    revertible, y RLS. Las pruebas SQL de H1 a H7 siguen en verde.
  - **El corte de punta a punta por los servicios reales contra PostgreSQL** como rol `app` con RLS,
    sin Spring (un JdbcClient mínimo sobre JDBC, fuera del repositorio): 56 verificaciones, de
    abrir la apertura a la segunda firma, el acta, el primer vale al costo de apertura, el préstamo
    vivo que regresa, el plan de reversa y cancelar otra apertura. Ahí salieron y se corrigieron el
    orden de las revisiones al firmar y los textos en singular.
  - **La foto de Existencias con el Excel real de almacén**: 299 renglones, 0 en cuarentena, 9
    inventarios iniciales con fórmula simple evaluados, conciliación en 0.
  - El dominio y los importadores (Java puro, JUnit 5): 115 pruebas en verde, 6 nuevas
    (`SaldoAperturaTest`, la foto de Existencias, el valor lógico de Excel).
  - El código compilado con javac contra firmas de las APIs de Spring; `CriterioH8Test` compilado.
  - `tools/ensayo`: 10 pruebas (4 nuevas: orden de 16 cargas, congelar, el corte no carga un Excel
    que cambió, el informe con los sha256).
  - Frontend: tipos, lint, 57 pruebas (4 nuevas) y build; *Apertura* se carga aparte (19 kB).
- **Se verifica por primera vez en CI:** `CriterioH8Test` por HTTP real con Spring, `ModularidadTest`
  con la dependencia nueva `inventario → historico`, spotless (aquí no se pudo correr
  google-java-format: correr `make fmt`) y el e2e `apertura.spec.ts`. `frontend/openapi.json` se
  escribió a mano con las convenciones de springdoc: correr `make api` y revisar el diff.
- **Criterios de aceptación de H8 pendientes de demostrar:** saldo de apertura firmado por
  coordinación y administración; los préstamos sin devolver del frente piloto como abiertos con su
  responsable; el primer día todas las salidas en el sistema; el primer vale real impreso y firmado.

### Decisiones de esta etapa

- **Cada frente tiene su bodega**: se cuenta solo la del piloto. La existencia del Excel es de todo
  el almacén del Excel y se muestra como referencia (ADR-014).
- **La apertura es un documento** (`APE`) con su conteo a ciegas, los préstamos abiertos, los costos
  y dos firmas; el saldo entra con el movimiento nuevo **`apertura`** (`SAP`), primero del almacén.
- **Lo prestado es del almacén**: entra con lo contado y se vuelve préstamo vivo con su
  responsable. La herramienta que no era material se da de alta con la categoría Herramienta.
- **Costo de apertura**: capturado por administración, o ponderado sin IVA de las entradas del Excel
  hasta el corte, o precio de referencia. Sin ninguno, no se firma lo que entra.
- **Firmas**: coordinación y administración, personas distintas que no abrieron el conteo ni
  contaron. La primera congela, la segunda aplica; se firma la huella de lo revisado.
- **Carga nueva *Histórico: foto de Existencias*** (16 cargas en total) para comparar contra el
  Excel; solo celdas capturadas.
- **Excel congelado por sha256** y carga final con `ensayo.py corte`, que no se borra.
- Plan de reversa con el formato de la hoja Salidas; la columna Entregado va como VERDADERO de Excel.
- **`frontend/openapi.json` sale del backend, no de la mano.** Al regenerarlo se vio que desde H2 el
  archivo del repo no tenía los `pattern`, `minLength` y `exclusiveMinimum` de las validaciones, ni
  los resúmenes actuales. Se corrigió lo que el backend publicaba mal: `/auth/csrf` ya no pide el
  token como parámetro, las listas obligatorias salen con `minItems: 1` (`@Size(min = 1, …)`) y
  `verArchivo` responde binario de cualquier tipo. `make api` ya no necesita `make dev` (usa el
  contrato que deja `make test-back`) y no vacía el archivo si falla; CI ahora falla si el archivo
  no coincide.

## H9 · Estabilización (semanas 16 y 17)

H9 no tiene issues propios: sus correcciones salen del piloto (milestone *H9 · Estabilización*). Lo
que se construyó es lo que hace falta para medir el criterio y para que el primer cierre salga bien.

| Tema | Estado | Dónde se comprueba |
| --- | --- | --- |
| Incidentes del piloto: reportar desde cualquier pantalla (con la pantalla y el `X-Request-Id`), clasificar, ligar a GitHub, resolver, descartar, reabrir y notas | Hecho | V012, módulo `soporte`, `CriterioH9Test`, `tools/pruebas-sql/estabilizacion.sql`, pantallas *Reportar un problema* e *Incidentes*, e2e `incidentes.spec.ts` |
| Reporte de estabilización: uso del almacén por día, capturas tardías, pendientes y el criterio de H9 | Hecho | `GET /reportes/estabilizacion`, `CriterioEstabilizacionTest`, `CriterioH9Test`, pantalla *Estabilización* |
| Cierre de mes: revisión previa (bloqueos y avisos), defensa en la base y acta en Excel | Hecho | V012, `GET /periodos/{a}/{m}/revision` y `acta.xlsx`, `CriterioH9Test`, `estabilizacion.sql`, pantalla *Cierre de mes* |
| Que nadie volvió a capturar en el Excel congelado | Hecho | `ensayo.py verificar`, `test_ensayo.py` |
| Acompañamiento diario, primer cierre de mes e informe de cierre | Guía lista; falta el piloto | Runbooks `estabilizacion.md` y `cierre-de-mes.md` |

### Qué ya se verificó y qué no

- **Verificado:**
  - V012 y 18 pruebas SQL nuevas contra PostgreSQL 16 (`estabilizacion.sql`): un incidente nace
    abierto, severidad y `X-Request-Id` válidos, lo reportado no cambia, resolver lleva quién,
    cuándo y cómo, un incidente cerrado no cambia y se reabre sumando la reapertura, no se borra,
    las notas no se editan, bitácora y RLS; el cierre de mes rechazado con un borrador, con un
    conteo abierto y con una apertura sin aplicar, y aceptado con un conteo del mes siguiente. Las
    pruebas SQL de H1 a H8 siguen en verde.
  - Cada consulta nueva de los repositorios (`RepositorioActividad`, `RepositorioIncidentes`,
    `RepositorioPeriodos`, `RepositorioRequisiciones`) corrida contra la base de las pruebas SQL
    como rol `app` con RLS (33 consultas).
  - El código nuevo compilado con javac contra firmas de las APIs de Spring;
    `CriterioEstabilizacionTest` (7) y la prueba nueva de `RolTest` en verde.
  - `tools/ensayo`: 11 pruebas (1 nueva: `verificar` detecta un Excel guardado después del corte).
  - Frontend: tipos, lint, 68 pruebas (11 nuevas: reportar un problema, la última petición
    fallida, Incidentes, Estabilización y el menú) y build; *Incidentes* y *Estabilización* se
    cargan aparte (7 kB cada una).
- **Se verifica por primera vez en CI:** `CriterioH9Test` por HTTP real con Spring,
  `ModularidadTest` con el módulo nuevo `soporte` (depende de inventario y organización) y la
  interfaz `AvisosDeCierre` (inventario la define, abastecimiento la implementa), `RolTest`,
  spotless (correr `make fmt`) y el e2e `incidentes.spec.ts`. `frontend/openapi.json` se escribió
  a mano con las convenciones de springdoc: correr `make test-back` y `make api` y revisar el diff.
- **Criterio de aceptación de H9 pendiente de demostrar:** dos semanas seguidas sin capturar en
  Excel, cero incidentes críticos abiertos y el primer cierre de mes. Demo: el reporte de costo del
  frente piloto con histórico y sistema, sin una celda de Excel.

### Decisiones de esta etapa

- **Los incidentes viven en el sistema** (el almacén no tiene GitHub); el responsable técnico pasa
  a GitHub lo que es un error y anota el número. Permiso nuevo `incidente:atender`
  (administración). Severidades crítica, mayor y menor (ADR-015).
- **Captura tardía: más de 1 día** después de la fecha del documento. La racha de 14 días se
  cuenta hacia atrás desde hoy; un día sin documentos no la rompe; necesita vales aplicados.
- **Al cerrar el mes, los préstamos vencidos y las requisiciones sin surtir solo avisan.** Lo que
  impide cerrar: documentos sin aplicar, conteos y aperturas abiertos con fecha hasta el fin del
  mes (antes de H9 un conteo abierto dejaba el mes cerrado con un conteo que ya no se podía cerrar).
- El acta del cierre comprueba por almacén que valor inicial + movimientos = valor al cierre.
- `ensayo.py verificar` cada lunes del piloto contra la copia congelada.

## Baja de usuarios (3 dic 2026)

- **Desactivar y reactivar** desde *Usuarios* (`PATCH /usuarios/{id}` con `If-Match`): cierra las
  sesiones abiertas y el login responde `CUENTA_INACTIVA`. **Borrar** (`DELETE /usuarios/{id}`)
  solo a quien nunca usó el sistema; si tiene historia, 409 `USUARIO_CON_HISTORIA` y se desactiva.
  Nadie se da de baja a sí mismo (ADR-016, V013).
- **Verificado:** las pruebas SQL contra PostgreSQL 16 (`seguridad.sql`: borra sin historia, no
  borra con bitácora ni con FK, no cruza empresas, deja el `DELETE` en bitácora y cierra
  sesiones); frontend: tipos, lint, 71 pruebas (3 nuevas en *Usuarios*) y build.
- **Se verifica por primera vez en CI:** `BajaDeUsuariosTest` por HTTP real y spotless (correr
  `make fmt`). `frontend/openapi.json` se escribió a mano con las convenciones de springdoc:
  correr `make test-back` y `make api` y revisar el diff.

## I1 · Mapa y maqueta (issues 99 a 101)

Primer hito de la nueva interfaz por módulos (`docs/interfaz/`). No cambia código de la aplicación.

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 99 | Inventario de rutas: módulo, acción principal y acciones secundarias | Hecho | `docs/interfaz/inventario-rutas.md` |
| 100 | Árbol de navegación por módulos | Propuesta; falta que la constructora lo apruebe | `docs/interfaz/arbol-navegacion.md` |
| 101 | Maqueta navegable y prueba con 3 usuarios | Maqueta lista; faltan las sesiones | `docs/interfaz/maqueta/index.html`, `docs/interfaz/prueba-maqueta.md` |

### Qué ya se verificó y qué no

- **Verificado:** el inventario contra `rutas.tsx` y `menu.ts` (37 rutas que se abren, no 41: el
  plan contaba la raíz, el marco y dos que no son pantallas); qué ve cada rol, calculado con los
  permisos de `Rol.java`; la maqueta recorrida en Chromium de escritorio y a 800 px (cajón), sin
  errores en la consola: filtro de empleados, alta con NSS repetido y nuevo, ficha con pestañas,
  requisición en cada estado con residente, coordinación y almacenista, confirmación con motivo y
  Ctrl+K.
- **Pendiente para cerrar I1:** las sesiones de prueba y la aprobación del árbol por la
  constructora; los resultados se anotan en `prueba-maqueta.md` y en «Cambios acordados» del árbol.

### Decisiones de esta etapa

- **8 módulos, no 7**: Presupuestos es módulo (H10 a H12); Control de obra y Estimaciones van en
  Obra, Destajo en Personal y Cotizaciones en Compras, para no pasar de 8.
- **Las vistas de Reportes son entradas del panel** (`/reportes?vista=…`).
- **Incidentes en dos lugares**: Administración (quien atiende) y Mi cuenta › Mis reportes (todos),
  con la misma ruta.
- **Empleados conserva la ruta `/personas`**; en el menú se lee «Empleados».
- Con los permisos de hoy, administración no ve Requisiciones; el árbol no cambia permisos.

## I2 · Piezas de interfaz (issues 102 a 107)

Las piezas que usan todas las pantallas nuevas, en `frontend/src/components/ui/`, sobre las
primitivas de Radix (`radix-ui`: menú, pestañas, diálogo). Cada una ya se usa en una pantalla.

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 102 | `EncabezadoPagina`: migas, título, estado, acción principal y «Más acciones»; `Boton` con variante `peligro` | Hecho | `encabezado.test.tsx`; *Requisición*, *Requisiciones*, *Nueva requisición*, *Reportes* |
| 103 | `MenuAcciones`: menú con teclado, peligrosas al final y separadas | Hecho | `menu-acciones.test.tsx`; *Requisición* |
| 104 | `Pestanas` ligadas a la URL (`?vista=`) | Hecho | `pestanas.test.tsx`; *Reportes*, e2e `reportes.spec.ts` |
| 105 | `DialogoConfirmar` con motivo opcional u obligatorio | Hecho | `dialogo-confirmar.test.tsx`; *Requisición* (rechazar, cerrar, cancelar) |
| 106 | `BarraFiltros`, `PieAcciones` y `Cajon` | Hecho | `barra-filtros.test.tsx`, `pie-acciones.test.tsx`, `cajon.test.tsx`; *Requisiciones*, *Nueva requisición*, *Reportar un problema* |
| 107 | Muestrario solo en desarrollo | Hecho | `/muestrario` con `make front` (sin sesión); no entra al build de producción |

### Qué ya se verificó y qué no

- **Verificado:** frontend: tipos, lint, 97 pruebas (23 nuevas: teclado, foco, trampa de foco y
  regreso del foco en cada pieza; el flujo «Más acciones › Cerrar» de la requisición; el cajón de
  *Reportar un problema*) y build; el muestrario en Chrome de escritorio sin errores en la consola;
  el build de producción no lleva el muestrario y el JS inicial queda igual (el cajón de *Reportar
  un problema* se descarga al abrirlo).
- **Se verifica por primera vez en CI:** el e2e de *Reportes* con pestañas (`role=tab`, la vista
  en la dirección y al recargar) y el de *Reportar un problema* dentro del cajón.
- **No cambia:** consultas, validaciones ni permisos. La requisición hace lo mismo que antes; solo
  cambia dónde están los botones.

### Decisiones de esta etapa

- **Radix UI** (paquete `radix-ui`) para menú, pestañas y diálogos: trae teclado, foco y ARIA, no
  trae estilos y se pinta con Tailwind como el resto. Las demás piezas son propias.
- **Una sola acción principal** en la requisición: la primera que el estado permite (Autorizar y
  apartar › Enviar a autorizar › Surtir › Corregir › Apartar). Rechazar, Cerrar y Cancelar van al
  final de «Más acciones» y piden motivo en `DialogoConfirmar`. El resto de los documentos sigue en
  I5.
- **Las pestañas cambian con Enter, no al moverse con las flechas** (`activationMode="manual"`):
  cada pestaña consulta al servidor. La pestaña se guarda con `replace`: la dirección se comparte,
  pero no llena el historial de «Atrás».
- **El foco regresa a donde estaba** al cerrar un diálogo o un cajón aunque se abra desde el
  estado de la pantalla (`useRegresoDeFoco`); una acción de «Más acciones» corre cuando el menú ya
  regresó el foco a su botón.
- Las migas se pasan a mano en cada pantalla; en I3 salen del árbol del menú.

## I3 · Navegación por módulos (issues 108 a 112)

El menú de 21 entradas sueltas se vuelve una columna de módulos con un panel por módulo, como en
la maqueta de I1. Sigue el árbol de `docs/interfaz/arbol-navegacion.md` (todavía propuesta) con
las pantallas que ya existen; las rutas nuevas de alta llegan en I4.

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 108 | `menu.ts` como árbol: módulo › sección › pantalla, con los permisos de `rutas.tsx`; nadie ve un módulo vacío | Hecho | `menu.test.ts` (qué ve cada rol, a lo más 8 módulos) |
| 109 | Columna de módulos y panel plegable; el panel, las secciones plegadas y el último módulo se recuerdan en el navegador | Hecho | `Marco.test.tsx` |
| 110 | Menos de 1024 px (tablet, teléfono): el menú se abre en un cajón; «Mi cuenta» al pie de la columna (reportar un problema, mis reportes, segundo factor, cerrar sesión) | Hecho | `Marco.test.tsx`; e2e en el proyecto `telefono` |
| 111 | Migas en todas las pantallas, sacadas del árbol (la ficha pone su folio); Ctrl+K busca pantallas y acciones con los permisos de la persona | Hecho | `menu.test.ts`, `Marco.test.tsx`, e2e `navegacion.spec.ts` |
| 112 | Un solo apoyo e2e (`e2e/apoyo.ts`: `entrar`, `irA(page, módulo, pantalla)`, `miCuenta`, `abrirMenu`) en lugar de 7 copias | Hecho | los 8 archivos de `e2e/` |

### Qué ya se verificó y qué no

- **Verificado:** frontend: tipos, lint, 116 pruebas (19 nuevas: árbol por rol, migas y fichas,
  plegar y recordar, Ctrl+K con teclado y permisos, «Mi cuenta») y build. El marco completo en
  Chrome, escritorio y teléfono (Pixel 7), con la API simulada: `irA` por módulo y sección
  plegada, Ctrl+K, migas, «Mi cuenta» y el cajón. El JS inicial sube 3 kB comprimidos (169.6 →
  172.7 kB): el cajón del menú y Ctrl+K se descargan al abrirlos y el menú de «Mi cuenta» en
  cuanto se dibuja el marco.
- **Se verifica por primera vez en CI:** los e2e contra la app completa con el menú nuevo, en
  escritorio y teléfono.
- **No cambia:** permisos, consultas ni validaciones. El menú solo esconde lo que la ruta no
  dejaría abrir; las rutas siguen protegidas igual que antes.

### Decisiones de esta etapa

- **Se implementó el árbol propuesto sin esperar la aprobación de I1**, con estas opciones por
  omisión: Materiales y Cierre de mes en Almacén, Empleados sigue en `/personas`. Si la revisión
  cambia algo, se mueve en `menu.ts` y en `irA` de los e2e; nada más depende del lugar.
- **Elegir un módulo abre su panel, no cambia de pantalla**; Inicio sí lleva al inicio. Así
  cualquier pantalla queda a dos clics (módulo y pantalla) y Ctrl+K la abre directo.
- **«Nuevo documento» es una sección del Almacén** con un renglón por tipo (vale, recepción…),
  plegada de fábrica. La sección de la pantalla abierta nunca se queda plegada.
- **Incidentes**: quien atiende (`incidente:atender`) los ve en Administración; los demás, en
  Mi cuenta › Mis reportes. Es la misma ruta.
- **Presupuestos (H10–H12) se ve apagado solo para quien tiene `presupuesto:editar`**; Control de
  obra, Estimaciones, Cotizaciones y Destajo, apagados dentro de su módulo.
- **Ctrl+K busca pantallas y acciones, no folios.** Buscar folios (REQ-, PED-, vales) necesita
  backend (~20 h) y sigue como decisión pendiente. «Cerrar sesión» no se ofrece ahí.
- Lo recordado es del navegador, no de la cuenta.
- `TIPOS` del inventario pasó a `features/inventario/tipos.ts` para que el menú no cargue las
  consultas del inventario en el JS inicial.

## I4 · Catálogos: buscar, alta, ficha y editar separados (issues 113 a 119)

Los siete catálogos dejan de mezclar la búsqueda con un formulario. Cada uno tiene cuatro rutas:
buscar (`/…`, solo filtros y tabla, con los filtros en la dirección), alta (`/…/alta`), ficha
(`/…/$id`, con pestañas Datos, las relacionadas e Historial en `?pestana=`) y editar
(`/…/$id/editar`). En el menú, «Buscar» y «Alta» son entradas distintas de cada sección.

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 113 | Patrón de catálogo: `components/catalogo/` (`Ficha`, `PaginaFormulario`, `Historial`, `ListaDatos`, `Sencillo` para los catálogos de una tabla) y filtros y pestaña en la dirección; el menú con Buscar y Alta por sección | Hecho | `menu.test.ts` (alta, ficha y editar cuelgan de su búsqueda) |
| 114 | Empleados (piloto): búsqueda, alta, ficha y edición; `POST /api/v1/personas` con NSS y CURP que no se repiten (dice quién los tiene); «Para revisar» como entrada del menú | Hecho | `AltaDeEmpleadosTest`, `PantallaAltaEmpleado.test.tsx`, e2e `catalogos.spec.ts` |
| 115 | Usuarios: búsqueda, alta, ficha y edición; restablecer segundo factor, desactivar y borrar en «Más acciones» con confirmación; `PUT /api/v1/usuarios/{id}` corrige nombre, correo y roles | Hecho | `EdicionDeUsuariosTest`, `PantallaUsuario.test.tsx`, e2e `sesion.spec.ts` |
| 116 | Materiales (conversiones en una pestaña, kárdex en «Más acciones») y Proveedores (`GET /api/v1/proveedores/{id}`) | Hecho | e2e `estructura.spec.ts` y `catalogos.spec.ts` |
| 117 | Contratos (Datos, Lotes, Residentes, Precios e Historial en pestañas; el alta lleva a Lotes) y Paquetes (equivalencia o «Forma parte de» en la ficha) | Hecho | e2e `estructura.spec.ts` y `catalogos.spec.ts` |
| 118 | Catálogos de obra: clientes, frentes, prototipos, unidades y categorías con el mismo patrón (`/catalogos/$tipo/…`); las unidades del sistema no se editan | Hecho | e2e `catalogos.spec.ts`, apoyos `altaCliente` y `altaFrente` |
| 119 | Historial por registro: `GET /api/v1/historial/{entidad}/{id}` lee la bitácora (solo lo que cambió, con el nombre de quien lo hizo) para los 11 catálogos | Hecho | `HistorialTest`, `Historial.test.tsx` |

### Qué ya se verificó y qué no

- **Verificado:** frontend: tipos, lint, 129 pruebas (13 nuevas: historial, alta de empleado,
  ficha de usuario, el menú por catálogo) y build. Las pantallas en Chrome (escritorio y 800 px)
  contra una API simulada: alta de empleado con parecidos, ficha, edición, historial, «Más
  acciones» con confirmación, usuarios, materiales con su filtro en la dirección («Atrás» regresa a
  la búsqueda filtrada), proveedores, catálogos de obra, contratos y paquetes. La consulta de la
  bitácora (`Bitacora.cambios`) corrida contra PostgreSQL 16 con las migraciones V001 a V013: un
  alta trae sus columnas con valor, un cambio solo las que cambiaron y un cambio de solo `version`
  no aparece. El Java formateado con google-java-format 1.28 (el de spotless).
- **Se verifica por primera vez en CI:** la compilación y las pruebas del backend (el entorno donde
  se escribió no llegaba a Maven Central): `AltaDeEmpleadosTest`, `EdicionDeUsuariosTest`,
  `HistorialTest`, `ModularidadTest`; `frontend/openapi.json` se escribió a mano con la forma de
  springdoc (si CI marca diferencia, `make test-back` y `make api`); los e2e contra la app completa.
- **Primera corrida en CI (9 dic):** la imagen se construyó, la app arrancó con las 13 migraciones
  y los e2e pasaron 29 de 31. Las dos fallas eran de la prueba, no de la app: en proveedores el
  enlace «Alta de proveedor» está también en el panel del menú (se toma el de la pantalla), y en
  catálogos de obra el RFC fijo chocaba entre escritorio y teléfono porque el RFC no se repite en la
  empresa (ahora cada corrida usa uno propio).
- El JS inicial sube 2 kB comprimidos (172.7 → 174.7 kB) por las rutas nuevas; las pantallas se
  descargan al abrirlas.
- En desarrollo, las rutas cuyo componente envuelve a una pantalla perezosa (`RutaKardex`,
  `RutaRequisicion` y ahora las fichas) muestran en consola el aviso de React «called use() to
  suspend…». Ya pasaba antes de I4 y no aparece en el build de producción.

### Decisiones de esta etapa

- **El alta de empleado lleva lo de hoy:** nombre, NSS, CURP, nota y «para revisar». Puesto,
  categoría e ingreso esperan a H16. La dirección sigue en `/personas`.
- **El historial vive en `organizacion`** (`/api/v1/historial/{entidad}/{id}`) porque pone el
  nombre de quien hizo el cambio; cada módulo publica una `FuenteHistorial` con sus tablas y quién
  la ve, y `compartido.Bitacora` lee la bitácora. Lo ve quien ve el registro, con su alcance (el
  residente, solo sus contratos) y sin lo que no debe ver (precio de referencia, monto). Nunca se
  muestran id, empresa, versión ni columnas calculadas. Los roles de un usuario salen en su
  historial; las conversiones y la equivalencia de paquetes, todavía no.
- **Editar un usuario cambia nombre, correo y roles** (`PUT`, aparte del `PATCH` de activar). Si
  cambian los roles se cierran sus sesiones; nadie se quita a sí mismo el permiso de administrar
  usuarios. El usuario con el que se entra no cambia.
- **Desactivar y borrar van en «Más acciones»** con `DialogoConfirmar`; «Activo» de materiales,
  proveedores y catálogos chicos sigue como casilla al editar.
- **Al guardar se llega a la ficha** con un aviso («Alta guardada.», «Cambios guardados.») que
  viaja en el estado del historial del navegador, no en la dirección.
- Los catálogos chicos (clientes, frentes, prototipos, unidades, categorías, proveedores) salen de
  una sola definición cada uno (`DefinicionSencilla`); `CatalogoSimple` desaparece.

## I5 · Documentos con acciones por estado (issues 120 a 125)

Los seis documentos (requisición, pedido, documento del almacén, conteo, apertura y carga de
migración) muestran arriba el folio, el estado y solo la acción que toca ahora («Enviar a
autorizar», «Autorizar», «Recibir», «Aplicar», «Firmar», «Confirmar carga»). Lo demás va en «Más
acciones»; cancelar, rechazar, cerrar, revertir y retirar firmas quedan al final y piden
confirmación (con motivo donde el backend lo pide). Abajo, pestañas: Renglones, lo surtido o
recibido, e Historial. Ninguna pantalla deja más de dos botones fuera del menú.

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 120 | Patrón de documento en `components/documento/`: `Documento` (encabezado, acción principal, «Más acciones», «Imprimir» de la primera pestaña), `repartirAcciones`, `useConfirmar` (un `DialogoConfirmar` para todas las confirmaciones) y `HistorialDocumento`; la pestaña inicial puede depender del estado (`usePestanaEnUrl(…, predeterminada)`). Backend: `FuenteHistorial` de requisiciones, pedidos, movimientos, conteos, aperturas y cargas | Hecho | `Documento.test.tsx`; `CriterioH6Test.elHistorialDeUnDocumentoLoVeQuienVeElDocumento` |
| 121 | Requisición (Renglones · Surtido · Historial) y pedido (Renglones · Recibido · Historial); corregir un pedido pasa a su ruta, `/pedidos/$id/editar`; cerrar y cancelar el pedido con diálogo y motivo | Hecho | `PantallaRequisicion.test.tsx` |
| 122 | Documentos del almacén (vale, recepción, devoluciones, traspaso, merma, ajustes): Renglones · Historial; corregir, devolución e imprimir el vale en el menú; rechazar y cancelar con motivo. La búsqueda lleva «Nuevo documento ▾» en lugar de la tarjeta con ocho botones | Hecho | `PantallaMovimiento.test.tsx` |
| 123 | Conteo (cerrar y cancelar con confirmación; lo contado se guarda en la barra fija) y carga de migración («Confirmar carga» arriba, revalidar y revertir en el menú; Renglones · Conciliación · Totales · Historial) | Hecho | e2e `migracion.spec.ts` |
| 124 | Captura del vale y de los demás documentos con `PieAcciones` fijo: renglones y, en la recepción, el importe sin IVA; la requisición ya la tenía desde I2 | Hecho | `resumenCaptura.test.ts` |
| 125 | Apertura en pasos: 1 · Conteo (lo que falta contar, sin costos), 2 · Revisión (préstamos y costos, con «Guardar costos» en la barra fija), 3 · Firmas (quién firmó, qué falta, el acta y el plan de reversa) e Historial; abre en el paso que toca según su estado | Hecho | `PantallaApertura.test.tsx`, `apertura.test.ts`, e2e `apertura.spec.ts` |

### Qué ya se verificó y qué no

- **Verificado:** frontend: tipos, lint, 143 pruebas (14 nuevas: el documento y su «Más acciones»,
  imprimir desde otra pestaña, el vale por autorizar y su rechazo con motivo, la apertura en pasos
  y su firma, el resumen de la captura) y build. El JS inicial queda en 174.9 kB comprimidos (sube
  0.2 kB). El Java nuevo pasa google-java-format 1.28 (el de spotless).
- **Se verifica por primera vez en CI:** la compilación y las pruebas del backend (el entorno donde
  se escribió no llega a Maven Central), en especial la prueba nueva de `CriterioH6Test`; los e2e
  de apertura y migración (ajustados a las pestañas) corren en el push a main.
- **No se vio en un navegador:** el entorno no pudo descargar Chromium. Falta revisar en flextest
  la apertura en sus tres pasos, el conteo con la barra fija y la impresión del vale.
- La API no cambia: el historial de los documentos usa la misma ruta
  `GET /api/v1/historial/{entidad}/{id}` con seis entidades nuevas, y `openapi.json` no se toca.

### Decisiones de esta etapa

- **El historial de un documento es el de su encabezado:** cada cambio de estado con quién y
  cuándo. Los renglones de requisición, pedido y vale llevan su propio id en la bitácora y no
  entran; los del conteo y la apertura (hasta 885) tampoco, para que el historial no se llene de
  capturas. Las llaves de otras tablas (almacén, proveedor, usuario que capturó…) no se muestran:
  quién hizo el cambio ya va en el renglón. Lo ve quien puede abrir el documento, con su alcance
  (el residente, solo sus contratos), y sin el flete del vale ni el valor de la apertura si el
  documento no se los muestra.
- **Firmar la apertura se confirma en un diálogo** con el resumen de lo que se firma («Revisé el
  conteo, los préstamos y los costos…»), en lugar de la casilla y el botón dentro de la página. Las
  reglas de las dos firmas no cambian: las sigue revisando el backend con la huella.
- **«Guardar» de las capturas largas va en la barra fija del pie** (conteo, costos de la apertura,
  vale), no arriba: con cientos de renglones el botón queda siempre a la vista. Arriba queda la
  acción del documento (cerrar el conteo, firmar).
- **Lo que se puede pero no todavía se ve apagado con su razón** («Guarda primero lo capturado»,
  «Resuelve primero la cuarentena»), solo en esos dos casos; lo que el estado o el permiso no
  permiten no aparece.
- **Las búsquedas que todavía llevan un formulario** (Préstamos, Aperturas, Pedidos con «Falta
  comprar», Migración con la subida, Incidentes) quedan como están; se proponen para I6 con el
  mismo patrón de alta separada.

## I6 · Inicio por rol y pulido (issues 126 a 130)

El Inicio deja de ser la lista de permisos y pasa a ser «Mis pendientes»: lo que le toca hoy a la
persona según su rol, y cada pendiente lleva con un clic a su búsqueda ya filtrada. Abajo, los
accesos «Nuevo…» que su rol permite y las últimas pantallas que abrió. Con esto cierra el plan de
interfaz; la guía para H10 a H17 queda en `docs/interfaz/guia.md` y la decisión en ADR-017.

| # | Issue | Estado | Dónde se comprueba |
| --- | --- | --- | --- |
| 126 | Backend: `GET /api/v1/pendientes`. Cada módulo publica un `FuentePendientes` (`compartido`) que cuenta con las consultas de sus bandejas: documentos por autorizar, por aplicar y en borrador, conteos abiertos, aperturas por firmar y préstamos vencidos (inventario); requisiciones por autorizar, por surtir y en borrador, pedidos por recibir y por enviar, y renglones por comprar (abastecimiento); incidentes abiertos (soporte) y personas por revisar (organización). `ServicioPendientes` los junta | Hecho | `CriterioH6Test.misPendientesCuentaLoDeCadaQuien` |
| 127 | Inicio por rol: «Mis pendientes» (tarjetas con lo que hay y «Al día en…» con lo que está en cero), «Nuevo…» desde el árbol (`nuevo: true`), recientes por usuario y el total de pendientes sobre «Inicio» en la columna. Los filtros de Documentos, Requisiciones y Pedidos pasan a la dirección para que el Inicio lleve directo a lo que toca; «Falta comprar» sale de `/pedidos` a `/pedidos/faltantes` | Hecho | `PantallaInicio.test.tsx`, `pendientes.test.ts`, `recientes.test.ts`, `menu.test.ts`; e2e `navegacion.spec.ts` |
| 128 | Atajos: N (alta de la sección, o Ctrl+K con «nuevo»), / (filtro de la búsqueda, o Ctrl+K), ? (lista de atajos, también en «Mi cuenta») y Esc; no cuentan mientras se escribe ni con un diálogo abierto | Hecho | `atajos.test.ts`, `Marco.test.tsx`; e2e `navegacion.spec.ts` |
| 129 | Tablet y accesibilidad: «Saltar al contenido», foco visible por omisión, sin animaciones con movimiento reducido, título de pestaña por pantalla, orilla de campos de 3.3:1 (`borde-campo`), verde de éxito de 5.1:1, menús y panel de 48 px con el dedo; «Autorizaciones» con el encabezado de las demás y `Paginacion` común | Hecho en el código; falta la revisión en la tablet | `Marco.test.tsx`; revisar en flextest |
| 130 | Guía de interfaz (`docs/interfaz/guia.md`) y ADR-017 | Hecho | — |

### Qué ya se verificó y qué no

- **Verificado:** frontend: tipos, lint, 163 pruebas (20 nuevas: pendientes y su orden, recientes,
  atajos, el Inicio del almacenista, N, /, ? y Esc en el marco, el aviso en «Inicio», el título y
  «Saltar al contenido») y build. El JS inicial queda en 177.3 kB comprimidos (sube 2.4 kB: el
  marco ahora trae los pendientes, las recientes y los atajos; el Inicio se descarga aparte). Los
  contrastes se calcularon con la fórmula de WCAG 2.2. `openapi.json` agrega `misPendientes` y el
  esquema `Pendiente`, escritos con la forma que publica springdoc.
- **Se verifica por primera vez en CI:** la compilación y las pruebas del backend (este entorno no
  llega a Maven Central), en especial `CriterioH6Test.misPendientesCuentaLoDeCadaQuien`; el
  formato del Java nuevo con spotless (aquí no se pudo correr google-java-format); la comparación
  de `openapi.json` con el contrato que publica el backend; los e2e nuevos de navegación (corren
  en el push a main).
- **No se vio en un navegador:** falta revisar en flextest el Inicio de cada rol, los atajos y la
  tablet del almacén (cajón, barra fija, menús con el dedo).

### Decisiones de esta etapa

- **Los pendientes se cuentan con las mismas consultas de las bandejas,** no con consultas nuevas:
  así cuentan exactamente lo que la persona verá al hacer clic (su alcance por contrato, sin lo que
  ella capturó cuando es para autorizar). Las consultas tienen tope de 200; si se llega, el Inicio
  dice «200+». A quien no le toca algo no se le manda la clave, ni en cero.
- **Lo que está en cero se dice en una línea** («Al día en: conteos abiertos…») y no como tarjeta:
  las tarjetas son solo lo que tiene trabajo.
- **«Tus requisiciones en borrador» cuenta solo las propias,** pero lleva a la búsqueda de
  borradores, que muestra todas las que la persona puede ver (coordinación ve las de todos).
- **Las recientes viven en el navegador, por usuario** (la tablet del almacén la usan varios), y
  solo guardan el nombre de la pantalla o el folio y su dirección.
- **«Falta comprar» es otra pantalla** (`/pedidos/faltantes`, solo `pedido:crear`): la búsqueda
  de pedidos queda con filtros y tabla, y su acción principal, «Armar pedido», lleva ahí.
- **Siguen con formulario en la búsqueda** Préstamos (prestar), Aperturas (abrir), Migración
  (subir) e Incidentes (atender en la misma página). No estorban a lo del día y se separan con el
  patrón de la guía cuando se toquen. Préstamos ya acepta `?vencidos=true` para el Inicio.

## CI: Maven Central respondía 429 (8 dic 2026)

El job *Punta a punta* falló al construir la imagen: Maven Central contestó 429 (demasiadas
peticiones) al bajar `spring-boot-starter-parent` 4.2.0. La causa estaba en el Dockerfile: las
dependencias iban en un `--mount=type=cache`, que la caché de GitHub (`type=gha`) no guarda; cada
build en CI volvía a bajar todo de Central.

- Las dependencias de Maven ahora van en una capa de la imagen (`/src/m2`): mientras el pom no
  cambie, salen de la caché de GitHub y el empaquetado casi no sale a la red.
- `backend/.mvn/maven.config` sube los reintentos ante 429 y 503 de 3 a 8, con espera creciente
  desde 10 s hasta 2 min. Aplica al Dockerfile, a `./mvnw` en CI y al análisis de dependencias.
- El primer build después de cambiar el pom sí baja todo; si Central vuelve a limitar, se reintenta
  el job.

## CI: Playwright solo en main (9 dic 2026)

Playwright tarda de 3 a 4 minutos y corría en cada push y en cada PR, así que un mismo cambio se
probaba dos veces por rama. Desde ahora el job *Punta a punta* corre solo en el push a `main`.

- En `development` y `testing` (push y PR) el job sale «omitido». Una regla de protección que lo
  exija lo da por bueno: GitHub cuenta un job omitido como aprobado.
- **flextest se despliega sin e2e**: `desplegar` revisa uno por uno los resultados (`!cancelled()`)
  para que el e2e omitido no lo omita también. **flexit (main) solo se despliega con el e2e en
  verde**; si falla, producción no cambia.
- Lo que se pierde: un e2e roto se descubre al llegar a `main`, ya fusionado. Para probar antes,
  `make e2e` en local o quitar la condición `if` del job en la rama donde haga falta.

## Siguiente: el segundo frente

Después de H9 se repiten H8 y H9 por cada frente restante (`corte.md` y `estabilizacion.md`): la
migración ya cubre los tres frentes, así que solo hacen falta la carga final, el conteo físico, la
apertura y las dos semanas de estabilización.
