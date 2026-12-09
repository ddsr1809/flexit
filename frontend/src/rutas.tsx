import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import {
  conPestana,
  numeroDeBusqueda,
  opcionDeBusqueda,
  siDeBusqueda,
  textoDeBusqueda,
} from '@/components/catalogo/navegacion'
import { Marco } from '@/components/Marco'
import type { BusquedaPedidos, BusquedaRequisiciones } from '@/features/abastecimiento/consultas'
import { ESTADOS_PEDIDO, ESTADOS_REQUISICION } from '@/features/abastecimiento/estados'
import type { FiltrosBusquedaMateriales } from '@/features/catalogo/consultas'
import type { FiltrosProveedores } from '@/features/catalogo/PantallaProveedores'
import { TIPOS_CATALOGO, type TipoCatalogo } from '@/features/estructura/tiposCatalogo'
import type { FiltrosCatalogos } from '@/features/estructura/PantallaCatalogos'
import type { FiltrosContratos } from '@/features/estructura/PantallaContratos'
import type { FiltrosPaquetes } from '@/features/estructura/PantallaPaquetes'
import type { FiltrosEmpleados } from '@/features/personas/consultas'
import type { BusquedaMovimientos } from '@/features/inventario/consultas'
import { ESTADOS } from '@/features/inventario/estados'
import { TIPOS } from '@/features/inventario/tipos'
import type { FiltrosUsuarios } from '@/features/usuarios/consultas'
import { VER_ESTABILIZACION, VER_PEDIDOS, VER_REPORTES, VER_REQUISICIONES } from '@/components/menu'
import type { VistaReporte } from '@/features/reportes/PantallaReportes'
import { PantallaLogin } from '@/features/sesion/PantallaLogin'
import { consultaSesion, PERMISOS, puede, puedeAlguno, type Permiso } from '@/sesion/sesion'

// Cada pantalla se descarga la primera vez que se abre (y se adelanta al pasar el cursor por su
// enlace): el JS inicial solo lleva el marco, el inicio de sesión y las bibliotecas comunes.
// Inicio por rol (I6): sus pendientes y accesos.
const PantallaInicio = lazyRouteComponent(
  () => import('@/features/inicio/PantallaInicio'),
  'PantallaInicio',
)
// Catálogos (I4): buscar, alta, ficha y editar en rutas separadas.
const PantallaMateriales = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaMateriales'),
  'PantallaMateriales',
)
const PantallaMaterial = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaMaterial'),
  'PantallaMaterial',
)
const PantallaAltaMaterial = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaMaterial'),
  'PantallaAltaMaterial',
)
const PantallaEditarMaterial = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaMaterial'),
  'PantallaEditarMaterial',
)
const PantallaProveedores = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaProveedores'),
  'PantallaProveedores',
)
const PantallaProveedor = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaProveedores'),
  'PantallaProveedor',
)
const PantallaAltaProveedor = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaProveedores'),
  'PantallaAltaProveedor',
)
const PantallaEditarProveedor = lazyRouteComponent(
  () => import('@/features/catalogo/PantallaProveedores'),
  'PantallaEditarProveedor',
)
const PantallaCatalogos = lazyRouteComponent(
  () => import('@/features/estructura/PantallaCatalogos'),
  'PantallaCatalogos',
)
const PantallaAltaCatalogo = lazyRouteComponent(
  () => import('@/features/estructura/PantallaCatalogos'),
  'PantallaAltaCatalogo',
)
const PantallaFichaCatalogo = lazyRouteComponent(
  () => import('@/features/estructura/PantallaCatalogos'),
  'PantallaFichaCatalogo',
)
const PantallaEditarCatalogo = lazyRouteComponent(
  () => import('@/features/estructura/PantallaCatalogos'),
  'PantallaEditarCatalogo',
)
const PantallaHistoricoLote = lazyRouteComponent(
  () => import('@/features/historico/PantallaHistoricoLote'),
  'PantallaHistoricoLote',
)
const PantallaContrato = lazyRouteComponent(
  () => import('@/features/estructura/PantallaContrato'),
  'PantallaContrato',
)
const PantallaAltaContrato = lazyRouteComponent(
  () => import('@/features/estructura/PantallaContrato'),
  'PantallaAltaContrato',
)
const PantallaEditarContrato = lazyRouteComponent(
  () => import('@/features/estructura/PantallaContrato'),
  'PantallaEditarContrato',
)
const PantallaContratos = lazyRouteComponent(
  () => import('@/features/estructura/PantallaContratos'),
  'PantallaContratos',
)
const PantallaPaquetes = lazyRouteComponent(
  () => import('@/features/estructura/PantallaPaquetes'),
  'PantallaPaquetes',
)
const PantallaPaquete = lazyRouteComponent(
  () => import('@/features/estructura/PantallaPaquetes'),
  'PantallaPaquete',
)
const PantallaAltaPaquete = lazyRouteComponent(
  () => import('@/features/estructura/PantallaPaquetes'),
  'PantallaAltaPaquete',
)
const PantallaEditarPaquete = lazyRouteComponent(
  () => import('@/features/estructura/PantallaPaquetes'),
  'PantallaEditarPaquete',
)
const PantallaAlias = lazyRouteComponent(
  () => import('@/features/migracion/PantallaAlias'),
  'PantallaAlias',
)
const PantallaCarga = lazyRouteComponent(
  () => import('@/features/migracion/PantallaCarga'),
  'PantallaCarga',
)
const PantallaMigracion = lazyRouteComponent(
  () => import('@/features/migracion/PantallaMigracion'),
  'PantallaMigracion',
)
const PantallaEmpleados = lazyRouteComponent(
  () => import('@/features/personas/PantallaEmpleados'),
  'PantallaEmpleados',
)
const PantallaEmpleado = lazyRouteComponent(
  () => import('@/features/personas/PantallaEmpleado'),
  'PantallaEmpleado',
)
const PantallaAltaEmpleado = lazyRouteComponent(
  () => import('@/features/personas/PantallaAltaEmpleado'),
  'PantallaAltaEmpleado',
)
const PantallaEditarEmpleado = lazyRouteComponent(
  () => import('@/features/personas/PantallaEditarEmpleado'),
  'PantallaEditarEmpleado',
)
const PantallaUsuarios = lazyRouteComponent(
  () => import('@/features/usuarios/PantallaUsuarios'),
  'PantallaUsuarios',
)
const PantallaUsuario = lazyRouteComponent(
  () => import('@/features/usuarios/PantallaUsuario'),
  'PantallaUsuario',
)
const PantallaAltaUsuario = lazyRouteComponent(
  () => import('@/features/usuarios/PantallaAltaUsuario'),
  'PantallaAltaUsuario',
)
const PantallaEditarUsuario = lazyRouteComponent(
  () => import('@/features/usuarios/PantallaEditarUsuario'),
  'PantallaEditarUsuario',
)
const PantallaExistencias = lazyRouteComponent(
  () => import('@/features/inventario/PantallaExistencias'),
  'PantallaExistencias',
)
const PantallaKardex = lazyRouteComponent(
  () => import('@/features/inventario/PantallaKardex'),
  'PantallaKardex',
)
const PantallaMovimientos = lazyRouteComponent(
  () => import('@/features/inventario/PantallaMovimientos'),
  'PantallaMovimientos',
)
const PantallaMovimiento = lazyRouteComponent(
  () => import('@/features/inventario/PantallaMovimiento'),
  'PantallaMovimiento',
)
const PantallaCaptura = lazyRouteComponent(
  () => import('@/features/inventario/PantallaCaptura'),
  'PantallaCaptura',
)
const PantallaAutorizaciones = lazyRouteComponent(
  () => import('@/features/inventario/PantallaAutorizaciones'),
  'PantallaAutorizaciones',
)
const PantallaPrestamos = lazyRouteComponent(
  () => import('@/features/inventario/PantallaPrestamos'),
  'PantallaPrestamos',
)
const PantallaConteos = lazyRouteComponent(
  () => import('@/features/inventario/PantallaConteos'),
  'PantallaConteos',
)
const PantallaConteo = lazyRouteComponent(
  () => import('@/features/inventario/PantallaConteo'),
  'PantallaConteo',
)
const PantallaAperturas = lazyRouteComponent(
  () => import('@/features/inventario/PantallaAperturas'),
  'PantallaAperturas',
)
const PantallaApertura = lazyRouteComponent(
  () => import('@/features/inventario/PantallaApertura'),
  'PantallaApertura',
)
const PantallaCierre = lazyRouteComponent(
  () => import('@/features/inventario/PantallaCierre'),
  'PantallaCierre',
)

const PantallaRequisiciones = lazyRouteComponent(
  () => import('@/features/abastecimiento/PantallaRequisiciones'),
  'PantallaRequisiciones',
)
const PantallaRequisicion = lazyRouteComponent(
  () => import('@/features/abastecimiento/PantallaRequisicion'),
  'PantallaRequisicion',
)
const PantallaCapturaRequisicion = lazyRouteComponent(
  () => import('@/features/abastecimiento/PantallaCapturaRequisicion'),
  'PantallaCapturaRequisicion',
)
const PantallaPedidos = lazyRouteComponent(
  () => import('@/features/abastecimiento/PantallaPedidos'),
  'PantallaPedidos',
)
const PantallaFaltantes = lazyRouteComponent(
  () => import('@/features/abastecimiento/PantallaFaltantes'),
  'PantallaFaltantes',
)
const PantallaPedido = lazyRouteComponent(
  () => import('@/features/abastecimiento/PantallaPedido'),
  'PantallaPedido',
)
const PantallaEditarPedido = lazyRouteComponent(
  () => import('@/features/abastecimiento/PantallaPedido'),
  'PantallaEditarPedido',
)
const PantallaReportes = lazyRouteComponent(
  () => import('@/features/reportes/PantallaReportes'),
  'PantallaReportes',
)
const PantallaCostoContrato = lazyRouteComponent(
  () => import('@/features/reportes/PantallaCostoContrato'),
  'PantallaCostoContrato',
)
const PantallaEstabilizacion = lazyRouteComponent(
  () => import('@/features/reportes/PantallaEstabilizacion'),
  'PantallaEstabilizacion',
)
const PantallaIncidentes = lazyRouteComponent(
  () => import('@/features/soporte/PantallaIncidentes'),
  'PantallaIncidentes',
)

interface Contexto {
  queryClient: QueryClient
}

const raiz = createRootRouteWithContext<Contexto>()({
  component: Outlet,
  notFoundComponent: () => (
    <main className="p-8">
      <h1 className="text-xl font-semibold">No encontramos esa pantalla</h1>
    </main>
  ),
})

function RutaLogin() {
  const navegar = useNavigate()
  return <PantallaLogin alEntrar={() => navegar({ to: '/' })} />
}

const login = createRoute({
  getParentRoute: () => raiz,
  path: '/login',
  beforeLoad: async ({ context }) => {
    if (await context.queryClient.ensureQueryData(consultaSesion)) throw redirect({ to: '/' })
  },
  component: RutaLogin,
})

/** Todo lo que cuelga de aquí exige sesión. */
const privado = createRoute({
  getParentRoute: () => raiz,
  id: 'privado',
  beforeLoad: async ({ context }) => {
    const sesion = await context.queryClient.ensureQueryData(consultaSesion)
    if (!sesion) throw redirect({ to: '/login' })
    return { sesion }
  },
  component: Marco,
  pendingComponent: () => <p className="p-8 text-tenue">Cargando…</p>,
})

const inicio = createRoute({
  getParentRoute: () => privado,
  path: '/',
  component: PantallaInicio,
})

type ConSesion = { context: { sesion: Parameters<typeof puede>[0] } }

/** Ruta privada que además exige un permiso; sin él, regresa al inicio. */
const conPermiso =
  (permiso: Permiso) =>
  ({ context }: ConSesion) => {
    if (!puede(context.sesion, permiso)) throw redirect({ to: '/' })
  }

/** Igual, con cualquiera de los permisos. */
const conAlguno =
  (...permisos: Permiso[]) =>
  ({ context }: ConSesion) => {
    if (!puedeAlguno(context.sesion, ...permisos)) throw redirect({ to: '/' })
  }

// ------------------------------------------------------------------------------ Catálogos (I4)
// Cada catálogo tiene cuatro rutas: buscar (`/…`, filtros en la búsqueda), alta (`/…/alta`),
// ficha (`/…/$id`, con `?pestana=`) y editar (`/…/$id/editar`). La alta va antes que la ficha en
// el árbol para que «alta» no se lea como un id.

/** El id de una ficha como número (las rutas lo traen como texto). */
const idDe = (texto: string) => Number(texto)

const conPermisoUsuarios = conPermiso(PERMISOS.usuariosAdministrar)

const usuarios = createRoute({
  getParentRoute: () => privado,
  path: '/usuarios',
  validateSearch: (b: Record<string, unknown>): FiltrosUsuarios => ({
    q: textoDeBusqueda(b.q),
    estado: b.estado === 'activos' || b.estado === 'inactivos' ? b.estado : undefined,
  }),
  beforeLoad: conPermisoUsuarios,
  component: function RutaUsuarios() {
    return <PantallaUsuarios filtros={usuarios.useSearch()} />
  },
})

const altaUsuario = createRoute({
  getParentRoute: () => privado,
  path: '/usuarios/alta',
  beforeLoad: conPermisoUsuarios,
  component: PantallaAltaUsuario,
})

const usuario = createRoute({
  getParentRoute: () => privado,
  path: '/usuarios/$id',
  validateSearch: conPestana,
  beforeLoad: conPermisoUsuarios,
  component: function RutaUsuario() {
    const { id } = usuario.useParams()
    return <PantallaUsuario key={id} id={idDe(id)} />
  },
})

const editarUsuario = createRoute({
  getParentRoute: () => privado,
  path: '/usuarios/$id/editar',
  beforeLoad: conPermisoUsuarios,
  component: function RutaEditarUsuario() {
    const { id } = editarUsuario.useParams()
    return <PantallaEditarUsuario key={id} id={idDe(id)} />
  },
})

const contratos = createRoute({
  getParentRoute: () => privado,
  path: '/contratos',
  validateSearch: (b: Record<string, unknown>): FiltrosContratos => ({
    q: textoDeBusqueda(b.q),
    estado:
      b.estado === 'todos' || b.estado === 'terminado' || b.estado === 'cancelado'
        ? b.estado
        : undefined,
  }),
  component: function RutaContratos() {
    return <PantallaContratos filtros={contratos.useSearch()} />
  },
})

const altaContrato = createRoute({
  getParentRoute: () => privado,
  path: '/contratos/alta',
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: PantallaAltaContrato,
})

function RutaContrato() {
  const { contratoId } = contrato.useParams()
  return <PantallaContrato key={contratoId} contratoId={Number(contratoId)} />
}

const contrato = createRoute({
  getParentRoute: () => privado,
  path: '/contratos/$contratoId',
  validateSearch: conPestana,
  component: RutaContrato,
})

const editarContrato = createRoute({
  getParentRoute: () => privado,
  path: '/contratos/$contratoId/editar',
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: function RutaEditarContrato() {
    const { contratoId } = editarContrato.useParams()
    return <PantallaEditarContrato key={contratoId} contratoId={Number(contratoId)} />
  },
})

function RutaHistoricoLote() {
  const { unidadId } = historicoLote.useParams()
  return <PantallaHistoricoLote key={unidadId} unidadId={Number(unidadId)} />
}

const historicoLote = createRoute({
  getParentRoute: () => privado,
  path: '/historico/lote/$unidadId',
  beforeLoad: conAlguno(PERMISOS.costoVerPropio, PERMISOS.costoVerTodo, PERMISOS.administrar),
  component: RutaHistoricoLote,
})

const paquetes = createRoute({
  getParentRoute: () => privado,
  path: '/paquetes',
  validateSearch: (b: Record<string, unknown>): FiltrosPaquetes => ({
    catalogo: numeroDeBusqueda(b.catalogo),
    q: textoDeBusqueda(b.q),
  }),
  beforeLoad: conPermiso(PERMISOS.estructuraVerTodo),
  component: function RutaPaquetes() {
    return <PantallaPaquetes filtros={paquetes.useSearch()} />
  },
})

const altaPaquete = createRoute({
  getParentRoute: () => privado,
  path: '/paquetes/alta',
  validateSearch: (b: Record<string, unknown>): { catalogo?: number } => ({
    catalogo: numeroDeBusqueda(b.catalogo),
  }),
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: function RutaAltaPaquete() {
    const { catalogo } = altaPaquete.useSearch()
    return <PantallaAltaPaquete catalogo={catalogo} />
  },
})

const paquete = createRoute({
  getParentRoute: () => privado,
  path: '/paquetes/$id',
  validateSearch: conPestana,
  beforeLoad: conPermiso(PERMISOS.estructuraVerTodo),
  component: function RutaPaquete() {
    const { id } = paquete.useParams()
    return <PantallaPaquete key={id} id={idDe(id)} />
  },
})

const editarPaquete = createRoute({
  getParentRoute: () => privado,
  path: '/paquetes/$id/editar',
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: function RutaEditarPaquete() {
    const { id } = editarPaquete.useParams()
    return <PantallaEditarPaquete key={id} id={idDe(id)} />
  },
})

/** El tipo de catálogo de obra de la ruta; si no existe, a la búsqueda. */
const tipoCatalogo = ({ params }: { params: { tipo: string } }) => {
  if (!TIPOS_CATALOGO.some((t) => t === params.tipo)) throw redirect({ to: '/catalogos' })
}
const comoTipo = (tipo: string) => tipo as TipoCatalogo

const catalogos = createRoute({
  getParentRoute: () => privado,
  path: '/catalogos',
  validateSearch: (b: Record<string, unknown>): FiltrosCatalogos => ({
    vista: TIPOS_CATALOGO.find((t) => t === b.vista),
    q: textoDeBusqueda(b.q),
  }),
  beforeLoad: conPermiso(PERMISOS.estructuraVerTodo),
  component: function RutaCatalogos() {
    return <PantallaCatalogos filtros={catalogos.useSearch()} />
  },
})

const altaCatalogo = createRoute({
  getParentRoute: () => privado,
  path: '/catalogos/$tipo/alta',
  beforeLoad: (opciones) => {
    conPermiso(PERMISOS.estructuraVerTodo)(opciones)
    tipoCatalogo(opciones)
  },
  component: function RutaAltaCatalogo() {
    const { tipo } = altaCatalogo.useParams()
    return <PantallaAltaCatalogo key={tipo} tipo={comoTipo(tipo)} />
  },
})

const fichaCatalogo = createRoute({
  getParentRoute: () => privado,
  path: '/catalogos/$tipo/$id',
  validateSearch: conPestana,
  beforeLoad: (opciones) => {
    conPermiso(PERMISOS.estructuraVerTodo)(opciones)
    tipoCatalogo(opciones)
  },
  component: function RutaFichaCatalogo() {
    const { tipo, id } = fichaCatalogo.useParams()
    return <PantallaFichaCatalogo key={`${tipo}-${id}`} tipo={comoTipo(tipo)} id={idDe(id)} />
  },
})

const editarCatalogo = createRoute({
  getParentRoute: () => privado,
  path: '/catalogos/$tipo/$id/editar',
  beforeLoad: (opciones) => {
    conPermiso(PERMISOS.estructuraVerTodo)(opciones)
    tipoCatalogo(opciones)
  },
  component: function RutaEditarCatalogo() {
    const { tipo, id } = editarCatalogo.useParams()
    return <PantallaEditarCatalogo key={`${tipo}-${id}`} tipo={comoTipo(tipo)} id={idDe(id)} />
  },
})

const materiales = createRoute({
  getParentRoute: () => privado,
  path: '/materiales',
  validateSearch: (b: Record<string, unknown>): FiltrosBusquedaMateriales => ({
    q: textoDeBusqueda(b.q),
    categoria: numeroDeBusqueda(b.categoria),
    todos: siDeBusqueda(b.todos),
    pagina: numeroDeBusqueda(b.pagina),
  }),
  component: function RutaMateriales() {
    return <PantallaMateriales filtros={materiales.useSearch()} />
  },
})

const altaMaterial = createRoute({
  getParentRoute: () => privado,
  path: '/materiales/alta',
  beforeLoad: conPermiso(PERMISOS.catalogoEditar),
  component: PantallaAltaMaterial,
})

const material = createRoute({
  getParentRoute: () => privado,
  path: '/materiales/$id',
  validateSearch: conPestana,
  component: function RutaMaterial() {
    const { id } = material.useParams()
    return <PantallaMaterial key={id} id={idDe(id)} />
  },
})

const editarMaterial = createRoute({
  getParentRoute: () => privado,
  path: '/materiales/$id/editar',
  beforeLoad: conPermiso(PERMISOS.catalogoEditar),
  component: function RutaEditarMaterial() {
    const { id } = editarMaterial.useParams()
    return <PantallaEditarMaterial key={id} id={idDe(id)} />
  },
})

const conPermisoProveedores = conPermiso(PERMISOS.catalogoEditar)

const proveedores = createRoute({
  getParentRoute: () => privado,
  path: '/proveedores',
  validateSearch: (b: Record<string, unknown>): FiltrosProveedores => ({
    q: textoDeBusqueda(b.q),
  }),
  beforeLoad: conPermisoProveedores,
  component: function RutaProveedores() {
    return <PantallaProveedores filtros={proveedores.useSearch()} />
  },
})

const altaProveedor = createRoute({
  getParentRoute: () => privado,
  path: '/proveedores/alta',
  beforeLoad: conPermisoProveedores,
  component: PantallaAltaProveedor,
})

const proveedor = createRoute({
  getParentRoute: () => privado,
  path: '/proveedores/$id',
  validateSearch: conPestana,
  beforeLoad: conPermisoProveedores,
  component: function RutaProveedor() {
    const { id } = proveedor.useParams()
    return <PantallaProveedor key={id} id={idDe(id)} />
  },
})

const editarProveedor = createRoute({
  getParentRoute: () => privado,
  path: '/proveedores/$id/editar',
  beforeLoad: conPermisoProveedores,
  component: function RutaEditarProveedor() {
    const { id } = editarProveedor.useParams()
    return <PantallaEditarProveedor key={id} id={idDe(id)} />
  },
})

const migracion = createRoute({
  getParentRoute: () => privado,
  path: '/migracion',
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: PantallaMigracion,
})

const alias = createRoute({
  getParentRoute: () => privado,
  path: '/migracion/alias',
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: PantallaAlias,
})

function RutaCarga() {
  const { cargaId } = carga.useParams()
  const { repetida } = carga.useSearch()
  return <PantallaCarga key={cargaId} cargaId={Number(cargaId)} repetida={repetida} />
}

const carga = createRoute({
  getParentRoute: () => privado,
  path: '/migracion/$cargaId',
  // Al subir un archivo que ya estaba cargado se llega aquí con ?repetida=true: el detalle de la
  // carga no lo sabe, solo la respuesta de la subida.
  validateSearch: (busqueda: Record<string, unknown>): { repetida?: boolean } => ({
    repetida: busqueda.repetida === true || busqueda.repetida === 'true' ? true : undefined,
  }),
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: RutaCarga,
})

const conPermisoPersonas = conPermiso(PERMISOS.personasAdministrar)

const personas = createRoute({
  getParentRoute: () => privado,
  path: '/personas',
  validateSearch: (b: Record<string, unknown>): FiltrosEmpleados => ({
    q: textoDeBusqueda(b.q),
    revisar: siDeBusqueda(b.revisar),
  }),
  beforeLoad: conPermisoPersonas,
  component: function RutaEmpleados() {
    return <PantallaEmpleados filtros={personas.useSearch()} />
  },
})

const altaPersona = createRoute({
  getParentRoute: () => privado,
  path: '/personas/alta',
  beforeLoad: conPermisoPersonas,
  component: PantallaAltaEmpleado,
})

const persona = createRoute({
  getParentRoute: () => privado,
  path: '/personas/$id',
  validateSearch: conPestana,
  beforeLoad: conPermisoPersonas,
  component: function RutaEmpleado() {
    const { id } = persona.useParams()
    return <PantallaEmpleado key={id} id={idDe(id)} />
  },
})

const editarPersona = createRoute({
  getParentRoute: () => privado,
  path: '/personas/$id/editar',
  beforeLoad: conPermisoPersonas,
  component: function RutaEditarEmpleado() {
    const { id } = editarPersona.useParams()
    return <PantallaEditarEmpleado key={id} id={idDe(id)} />
  },
})

// ------------------------------------------------------------------------------ Inventario (H4)

const consultaInventario = conAlguno(
  PERMISOS.existenciasVer,
  PERMISOS.movimientoCapturar,
  PERMISOS.valeAutorizar,
  PERMISOS.documentoAutorizar,
)

const existencias = createRoute({
  getParentRoute: () => privado,
  path: '/existencias',
  beforeLoad: consultaInventario,
  component: PantallaExistencias,
})

function RutaKardex() {
  const { materialId } = kardex.useParams()
  const { almacen } = kardex.useSearch()
  return <PantallaKardex key={materialId} materialId={Number(materialId)} almacen={almacen} />
}

const kardex = createRoute({
  getParentRoute: () => privado,
  path: '/kardex/$materialId',
  validateSearch: (busqueda: Record<string, unknown>): { almacen?: number } => ({
    almacen: numeroDeBusqueda(busqueda.almacen),
  }),
  beforeLoad: consultaInventario,
  component: RutaKardex,
})

const movimientos = createRoute({
  getParentRoute: () => privado,
  path: '/movimientos',
  validateSearch: (b: Record<string, unknown>): BusquedaMovimientos => ({
    tipo: opcionDeBusqueda(b.tipo, TIPOS),
    estado: opcionDeBusqueda(b.estado, ESTADOS),
    almacen: numeroDeBusqueda(b.almacen),
    folio: textoDeBusqueda(b.folio),
    pagina: numeroDeBusqueda(b.pagina),
  }),
  beforeLoad: consultaInventario,
  component: function RutaMovimientos() {
    return <PantallaMovimientos filtros={movimientos.useSearch()} />
  },
})

function RutaNuevoMovimiento() {
  const { tipo } = nuevoMovimiento.useParams()
  const { origen } = nuevoMovimiento.useSearch()
  return <PantallaCaptura key={`${tipo}-${origen ?? ''}`} tipo={tipo} origen={origen} />
}

const nuevoMovimiento = createRoute({
  getParentRoute: () => privado,
  path: '/movimientos/nuevo/$tipo',
  validateSearch: (busqueda: Record<string, unknown>): { origen?: number } => ({
    origen: numeroDeBusqueda(busqueda.origen),
  }),
  beforeLoad: conPermiso(PERMISOS.movimientoCapturar),
  component: RutaNuevoMovimiento,
})

function RutaMovimiento() {
  const { id } = movimiento.useParams()
  return <PantallaMovimiento key={id} id={Number(id)} />
}

const movimiento = createRoute({
  getParentRoute: () => privado,
  path: '/movimientos/$id',
  beforeLoad: consultaInventario,
  component: RutaMovimiento,
})

function RutaEditarMovimiento() {
  const { id } = editarMovimiento.useParams()
  const datos = editarMovimiento.useLoaderData()
  return <PantallaCaptura key={id} tipo={datos.tipo} movimientoId={Number(id)} />
}

const editarMovimiento = createRoute({
  getParentRoute: () => privado,
  path: '/movimientos/$id/editar',
  beforeLoad: conPermiso(PERMISOS.movimientoCapturar),
  loader: async ({ context, params }) => {
    const { consultasInventario } = await import('@/features/inventario/consultas')
    return context.queryClient.ensureQueryData(consultasInventario.movimiento(Number(params.id)))
  },
  component: RutaEditarMovimiento,
})

const autorizaciones = createRoute({
  getParentRoute: () => privado,
  path: '/autorizaciones',
  beforeLoad: conAlguno(PERMISOS.valeAutorizar, PERMISOS.documentoAutorizar),
  component: PantallaAutorizaciones,
})

const prestamos = createRoute({
  getParentRoute: () => privado,
  path: '/prestamos',
  validateSearch: (b: Record<string, unknown>): { vencidos?: boolean } => ({
    vencidos: siDeBusqueda(b.vencidos),
  }),
  beforeLoad: consultaInventario,
  component: function RutaPrestamos() {
    const { vencidos } = prestamos.useSearch()
    return <PantallaPrestamos key={String(vencidos)} soloVencidos={vencidos} />
  },
})

const conteos = createRoute({
  getParentRoute: () => privado,
  path: '/conteos',
  beforeLoad: consultaInventario,
  component: PantallaConteos,
})

function RutaConteo() {
  const { id } = conteo.useParams()
  return <PantallaConteo key={id} id={Number(id)} />
}

const conteo = createRoute({
  getParentRoute: () => privado,
  path: '/conteos/$id',
  beforeLoad: consultaInventario,
  component: RutaConteo,
})

const aperturas = createRoute({
  getParentRoute: () => privado,
  path: '/aperturas',
  beforeLoad: consultaInventario,
  component: PantallaAperturas,
})

function RutaApertura() {
  const { id } = apertura.useParams()
  return <PantallaApertura key={id} id={Number(id)} />
}

const apertura = createRoute({
  getParentRoute: () => privado,
  path: '/aperturas/$id',
  beforeLoad: consultaInventario,
  component: RutaApertura,
})

const cierre = createRoute({
  getParentRoute: () => privado,
  path: '/cierre',
  beforeLoad: conPermiso(PERMISOS.administrar),
  component: PantallaCierre,
})

const requisiciones = createRoute({
  getParentRoute: () => privado,
  path: '/requisiciones',
  validateSearch: (b: Record<string, unknown>): BusquedaRequisiciones => ({
    estado: opcionDeBusqueda(b.estado, ESTADOS_REQUISICION),
    contrato: numeroDeBusqueda(b.contrato),
    folio: textoDeBusqueda(b.folio),
    pagina: numeroDeBusqueda(b.pagina),
  }),
  beforeLoad: conAlguno(...VER_REQUISICIONES),
  component: function RutaRequisiciones() {
    return <PantallaRequisiciones filtros={requisiciones.useSearch()} />
  },
})

const nuevaRequisicion = createRoute({
  getParentRoute: () => privado,
  path: '/requisiciones/nueva',
  beforeLoad: conPermiso(PERMISOS.requisicionCrear),
  component: () => <PantallaCapturaRequisicion />,
})

function RutaRequisicion() {
  const { id } = requisicion.useParams()
  return <PantallaRequisicion key={id} id={Number(id)} />
}

const requisicion = createRoute({
  getParentRoute: () => privado,
  path: '/requisiciones/$id',
  beforeLoad: conAlguno(...VER_REQUISICIONES),
  component: RutaRequisicion,
})

function RutaEditarRequisicion() {
  const { id } = editarRequisicion.useParams()
  return <PantallaCapturaRequisicion key={id} id={Number(id)} />
}

const editarRequisicion = createRoute({
  getParentRoute: () => privado,
  path: '/requisiciones/$id/editar',
  beforeLoad: conPermiso(PERMISOS.requisicionCrear),
  component: RutaEditarRequisicion,
})

const pedidos = createRoute({
  getParentRoute: () => privado,
  path: '/pedidos',
  validateSearch: (b: Record<string, unknown>): BusquedaPedidos => ({
    estado: opcionDeBusqueda(b.estado, ESTADOS_PEDIDO),
    proveedor: numeroDeBusqueda(b.proveedor),
    folio: textoDeBusqueda(b.folio),
    pagina: numeroDeBusqueda(b.pagina),
  }),
  beforeLoad: conAlguno(...VER_PEDIDOS),
  component: function RutaPedidos() {
    return <PantallaPedidos filtros={pedidos.useSearch()} />
  },
})

/** Falta comprar (I6): lo autorizado que no cubre el almacén, para armar el pedido. */
const faltantes = createRoute({
  getParentRoute: () => privado,
  path: '/pedidos/faltantes',
  beforeLoad: conPermiso(PERMISOS.pedidoCrear),
  component: PantallaFaltantes,
})

function RutaPedido() {
  const { id } = pedido.useParams()
  return <PantallaPedido key={id} id={Number(id)} />
}

const pedido = createRoute({
  getParentRoute: () => privado,
  path: '/pedidos/$id',
  beforeLoad: conAlguno(...VER_PEDIDOS),
  component: RutaPedido,
})

function RutaEditarPedido() {
  const { id } = editarPedido.useParams()
  return <PantallaEditarPedido key={id} id={Number(id)} />
}

const editarPedido = createRoute({
  getParentRoute: () => privado,
  path: '/pedidos/$id/editar',
  beforeLoad: conPermiso(PERMISOS.pedidoCrear),
  component: RutaEditarPedido,
})

const VISTAS_REPORTE: VistaReporte[] = ['contratos', 'agrupado', 'avisos', 'surtido', 'inventario']

function RutaReportes() {
  const { vista } = reportes.useSearch()
  const navegar = useNavigate()
  return (
    <PantallaReportes
      vista={vista}
      // La pestaña queda en la dirección para compartirla; no llena el historial de «Atrás».
      alCambiarVista={(v) => void navegar({ to: '/reportes', search: { vista: v }, replace: true })}
    />
  )
}

const reportes = createRoute({
  getParentRoute: () => privado,
  path: '/reportes',
  validateSearch: (busqueda: Record<string, unknown>): { vista?: VistaReporte } => ({
    vista: VISTAS_REPORTE.find((v) => v === busqueda.vista),
  }),
  beforeLoad: conAlguno(...VER_REPORTES),
  component: RutaReportes,
})

function RutaCostoContrato() {
  const { id } = costoContrato.useParams()
  return <PantallaCostoContrato key={id} id={Number(id)} />
}

const costoContrato = createRoute({
  getParentRoute: () => privado,
  path: '/reportes/contratos/$id',
  beforeLoad: conAlguno(PERMISOS.costoVerPropio, PERMISOS.costoVerTodo),
  component: RutaCostoContrato,
})

// ------------------------------------------------------------------------------ Estabilización (H9)

const estabilizacion = createRoute({
  getParentRoute: () => privado,
  path: '/estabilizacion',
  beforeLoad: conAlguno(...VER_ESTABILIZACION),
  component: PantallaEstabilizacion,
})

/** Cualquiera ve los incidentes que reportó; quien atiende, todos. */
const incidentes = createRoute({
  getParentRoute: () => privado,
  path: '/incidentes',
  component: PantallaIncidentes,
})

// ------------------------------------------------------------------------------ Muestrario (I2)

// Solo en desarrollo: en el build de producción import.meta.env.DEV es false y la ruta y su
// pantalla no se empaquetan. No pide sesión, así se revisan las piezas sin levantar el backend.
const soloDesarrollo = import.meta.env.DEV
  ? [
      createRoute({
        getParentRoute: () => raiz,
        path: '/muestrario',
        component: lazyRouteComponent(
          () => import('@/features/muestrario/PantallaMuestrario'),
          'PantallaMuestrario',
        ),
      }),
    ]
  : []

const arbol = raiz.addChildren([
  login,
  privado.addChildren([
    inicio,
    contratos,
    altaContrato,
    contrato,
    editarContrato,
    historicoLote,
    paquetes,
    altaPaquete,
    paquete,
    editarPaquete,
    catalogos,
    altaCatalogo,
    fichaCatalogo,
    editarCatalogo,
    materiales,
    altaMaterial,
    material,
    editarMaterial,
    proveedores,
    altaProveedor,
    proveedor,
    editarProveedor,
    migracion,
    alias,
    carga,
    personas,
    altaPersona,
    persona,
    editarPersona,
    usuarios,
    altaUsuario,
    usuario,
    editarUsuario,
    existencias,
    kardex,
    movimientos,
    nuevoMovimiento,
    movimiento,
    editarMovimiento,
    autorizaciones,
    prestamos,
    conteos,
    conteo,
    aperturas,
    apertura,
    cierre,
    requisiciones,
    nuevaRequisicion,
    requisicion,
    editarRequisicion,
    pedidos,
    faltantes,
    pedido,
    editarPedido,
    reportes,
    costoContrato,
    estabilizacion,
    incidentes,
  ]),
  ...soloDesarrollo,
])

export function crearEnrutador(queryClient: QueryClient) {
  return createRouter({ routeTree: arbol, context: { queryClient }, defaultPreload: 'intent' })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof crearEnrutador>
  }
}
