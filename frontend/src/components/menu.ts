import {
  Calculator,
  ChartColumn,
  HardHat,
  House,
  Settings,
  ShoppingCart,
  UsersRound,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import type { LinkProps } from '@tanstack/react-router'
import { TIPOS } from '@/features/inventario/tipos'
import { PERMISOS, puede, puedeAlguno, type Permiso, type Sesion } from '@/sesion/sesion'

/**
 * Árbol del menú (I3): módulo › sección › pantalla, según `docs/interfaz/arbol-navegacion.md`.
 * Los permisos son los mismos que exige cada ruta en `rutas.tsx`; el menú no da ni quita acceso,
 * solo esconde lo que la ruta no dejaría abrir.
 */

/** Quién ve una entrada: un permiso, cualquiera de varios, o nadie en particular (todos). */
interface Acceso {
  permiso?: Permiso
  alguno?: Permiso[]
}

/** Una pantalla a la que lleva el menú. */
export interface Pantalla extends Acceso {
  texto: string
  /** Ruta de TanStack Router (con `$param` si hace falta) y sus parámetros. */
  to: string
  params?: Record<string, string>
  search?: Record<string, string>
  /** Otras palabras con que se busca en Ctrl+K. */
  claves?: string[]
  /**
   * Da de alta o captura algo nuevo (I6): va en los accesos «Nuevo…» del Inicio y es a donde lleva
   * la tecla N desde la búsqueda de su misma sección.
   */
  nuevo?: boolean
  /**
   * Rutas que no van en el menú pero cuelgan de esta pantalla (fichas, edición): para las migas y
   * para saber qué módulo abrir. Con `padre`, cuelgan de otra de estas.
   */
  hijas?: { ruta: string; texto: string; padre?: string }[]
}

/** Lo que llega en un hito siguiente: se ve apagado, con su hito. */
export interface Apagado {
  texto: string
  hito: string
}

export interface Seccion {
  texto: string
  pantallas: Pantalla[]
  /** Empieza plegada (hasta que la persona la abra; luego se recuerda). */
  plegada?: boolean
}

export type Elemento = Pantalla | Seccion | Apagado

export interface Modulo {
  id: string
  texto: string
  icono: LucideIcon
  elementos: Elemento[]
  /** Módulo que llega completo en un hito siguiente: se ve apagado solo para quien tenga `alguno`. */
  hito?: string
  alguno?: Permiso[]
}

export const esSeccion = (e: Elemento): e is Seccion => 'pantallas' in e
export const esApagado = (e: Elemento): e is Apagado => 'hito' in e
export const esPantalla = (e: Elemento): e is Pantalla => 'to' in e

/** Quien ve requisiciones (mx.constructora.abastecimiento.aplicacion.Acceso). */
const VER_REQUISICIONES = [
  PERMISOS.requisicionCrear,
  PERMISOS.documentoAutorizar,
  PERMISOS.valeAutorizar,
  PERMISOS.movimientoCapturar,
  PERMISOS.pedidoCrear,
]

const VER_PEDIDOS = [
  PERMISOS.pedidoCrear,
  PERMISOS.movimientoCapturar,
  PERMISOS.documentoAutorizar,
  PERMISOS.costoVerTodo,
]

/** Quien ve algún reporte: costos, inventario valorizado o requisición contra surtido. */
const VER_REPORTES = [
  PERMISOS.costoVerPropio,
  PERMISOS.costoVerTodo,
  PERMISOS.precioVer,
  PERMISOS.requisicionCrear,
  PERMISOS.documentoAutorizar,
  PERMISOS.pedidoCrear,
]

/** Quien ve el reporte de estabilización (ServicioEstabilizacion.VER). */
const VER_ESTABILIZACION = [PERMISOS.costoVerTodo, PERMISOS.administrar, PERMISOS.incidenteAtender]

const CONSULTA_INVENTARIO = [
  PERMISOS.existenciasVer,
  PERMISOS.movimientoCapturar,
  PERMISOS.valeAutorizar,
  PERMISOS.documentoAutorizar,
]

/** Las vistas de Reportes con costo (PantallaReportes). */
const VER_COSTOS = [PERMISOS.costoVerPropio, PERMISOS.costoVerTodo]

export { VER_ESTABILIZACION, VER_PEDIDOS, VER_REPORTES, VER_REQUISICIONES }

const nuevosDocumentos: Pantalla[] = Object.entries(TIPOS)
  .filter(([, info]) => info.capturable)
  .map(([tipo, info]) => ({
    texto: info.nuevo,
    to: '/movimientos/nuevo/$tipo',
    params: { tipo },
    search: {},
    permiso: PERMISOS.movimientoCapturar,
    claves: ['nuevo', 'capturar', info.nombre],
    nuevo: true,
  }))

const vistaReporte = (vista: string, texto: string, alguno: Permiso[], claves?: string[]) => ({
  texto,
  to: '/reportes',
  search: { vista },
  alguno,
  claves: ['reporte', ...(claves ?? [])],
})

export const MODULOS: Modulo[] = [
  { id: 'inicio', texto: 'Inicio', icono: House, elementos: [] },
  {
    id: 'obra',
    texto: 'Obra',
    icono: HardHat,
    elementos: [
      {
        texto: 'Contratos',
        pantallas: [
          {
            texto: 'Buscar contratos',
            to: '/contratos',
            claves: ['obra', 'lotes', 'unidades', 'contratos'],
            hijas: [
              { ruta: '/contratos/$contratoId', texto: 'Contrato' },
              {
                ruta: '/contratos/$contratoId/editar',
                texto: 'Editar',
                padre: '/contratos/$contratoId',
              },
              { ruta: '/historico/lote/$unidadId', texto: 'Histórico del lote' },
            ],
          },
          {
            texto: 'Nuevo contrato',
            to: '/contratos/alta',
            permiso: PERMISOS.administrar,
            claves: ['alta de contrato'],
            nuevo: true,
          },
        ],
      },
      {
        texto: 'Paquetes',
        pantallas: [
          {
            texto: 'Buscar paquetes',
            to: '/paquetes',
            permiso: PERMISOS.estructuraVerTodo,
            claves: ['equivalencias', 'paquetes'],
            hijas: [
              { ruta: '/paquetes/$id', texto: 'Paquete' },
              { ruta: '/paquetes/$id/editar', texto: 'Editar', padre: '/paquetes/$id' },
            ],
          },
          {
            texto: 'Alta de paquete',
            to: '/paquetes/alta',
            permiso: PERMISOS.administrar,
            claves: ['nuevo paquete'],
            nuevo: true,
          },
        ],
      },
      {
        texto: 'Catálogos de obra',
        to: '/catalogos',
        permiso: PERMISOS.estructuraVerTodo,
        claves: ['clientes', 'frentes', 'prototipos', 'unidades de medida', 'categorías'],
        // La alta va antes que la ficha: «/catalogos/clientes/alta» no es la ficha «alta».
        hijas: [
          { ruta: '/catalogos/$tipo/alta', texto: 'Alta' },
          { ruta: '/catalogos/$tipo/$id', texto: 'Registro' },
          { ruta: '/catalogos/$tipo/$id/editar', texto: 'Editar', padre: '/catalogos/$tipo/$id' },
        ],
      },
      { texto: 'Control de obra', hito: 'H13–H14' },
      { texto: 'Estimaciones', hito: 'H17' },
    ],
  },
  {
    id: 'presupuestos',
    texto: 'Presupuestos',
    icono: Calculator,
    hito: 'H10–H12',
    alguno: [PERMISOS.presupuestoEditar],
    elementos: [],
  },
  {
    id: 'almacen',
    texto: 'Almacén',
    icono: Warehouse,
    elementos: [
      {
        texto: 'Existencias',
        to: '/existencias',
        alguno: CONSULTA_INVENTARIO,
        claves: ['kárdex', 'kardex', 'almacenes', 'saldo'],
        hijas: [{ ruta: '/kardex/$materialId', texto: 'Kárdex' }],
      },
      {
        texto: 'Documentos',
        pantallas: [
          {
            texto: 'Buscar documentos',
            to: '/movimientos',
            alguno: CONSULTA_INVENTARIO,
            claves: ['vales', 'recepciones', 'movimientos'],
            hijas: [
              { ruta: '/movimientos/$id', texto: 'Documento' },
              { ruta: '/movimientos/$id/editar', texto: 'Editar', padre: '/movimientos/$id' },
            ],
          },
          {
            texto: 'Por autorizar',
            to: '/autorizaciones',
            alguno: [PERMISOS.valeAutorizar, PERMISOS.documentoAutorizar],
            claves: ['autorizaciones', 'autorizar', 'bandeja'],
          },
        ],
      },
      { texto: 'Nuevo documento', plegada: true, pantallas: nuevosDocumentos },
      {
        texto: 'Préstamos',
        to: '/prestamos',
        alguno: CONSULTA_INVENTARIO,
        claves: ['herramienta'],
      },
      {
        texto: 'Inventario físico',
        pantallas: [
          {
            texto: 'Conteos',
            to: '/conteos',
            alguno: CONSULTA_INVENTARIO,
            claves: ['conteo físico'],
            hijas: [{ ruta: '/conteos/$id', texto: 'Conteo' }],
          },
          {
            texto: 'Apertura',
            to: '/aperturas',
            alguno: CONSULTA_INVENTARIO,
            claves: ['abrir almacén', 'corte', 'firmas'],
            hijas: [{ ruta: '/aperturas/$id', texto: 'Apertura' }],
          },
        ],
      },
      { texto: 'Cierre de mes', to: '/cierre', permiso: PERMISOS.administrar, claves: ['periodo'] },
      {
        texto: 'Materiales',
        pantallas: [
          {
            texto: 'Buscar materiales',
            to: '/materiales',
            claves: ['insumos', 'conversiones', 'materiales'],
            hijas: [
              { ruta: '/materiales/$id', texto: 'Material' },
              { ruta: '/materiales/$id/editar', texto: 'Editar', padre: '/materiales/$id' },
            ],
          },
          {
            texto: 'Alta de material',
            to: '/materiales/alta',
            permiso: PERMISOS.catalogoEditar,
            claves: ['nuevo material', 'insumo'],
            nuevo: true,
          },
        ],
      },
    ],
  },
  {
    id: 'compras',
    texto: 'Compras',
    icono: ShoppingCart,
    elementos: [
      {
        texto: 'Requisiciones',
        pantallas: [
          {
            texto: 'Buscar requisiciones',
            to: '/requisiciones',
            alguno: VER_REQUISICIONES,
            hijas: [
              { ruta: '/requisiciones/$id', texto: 'Requisición' },
              {
                ruta: '/requisiciones/$id/editar',
                texto: 'Corregir',
                padre: '/requisiciones/$id',
              },
            ],
          },
          {
            texto: 'Nueva requisición',
            to: '/requisiciones/nueva',
            permiso: PERMISOS.requisicionCrear,
            claves: ['pedir material', 'nueva', 'nuevo'],
            nuevo: true,
          },
        ],
      },
      {
        texto: 'Pedidos',
        pantallas: [
          {
            texto: 'Buscar pedidos',
            to: '/pedidos',
            alguno: VER_PEDIDOS,
            claves: ['pedido a proveedor', 'órdenes de compra', 'pedidos'],
            hijas: [
              { ruta: '/pedidos/$id', texto: 'Pedido' },
              { ruta: '/pedidos/$id/editar', texto: 'Corregir', padre: '/pedidos/$id' },
            ],
          },
          {
            texto: 'Falta comprar',
            to: '/pedidos/faltantes',
            permiso: PERMISOS.pedidoCrear,
            claves: ['faltantes', 'armar pedido', 'nuevo pedido'],
            nuevo: true,
          },
        ],
      },
      {
        texto: 'Proveedores',
        pantallas: [
          {
            texto: 'Buscar proveedores',
            to: '/proveedores',
            permiso: PERMISOS.catalogoEditar,
            claves: ['proveedores', 'rfc'],
            hijas: [
              { ruta: '/proveedores/$id', texto: 'Proveedor' },
              { ruta: '/proveedores/$id/editar', texto: 'Editar', padre: '/proveedores/$id' },
            ],
          },
          {
            texto: 'Alta de proveedor',
            to: '/proveedores/alta',
            permiso: PERMISOS.catalogoEditar,
            claves: ['nuevo proveedor'],
            nuevo: true,
          },
        ],
      },
      { texto: 'Cotizaciones', hito: 'H15' },
    ],
  },
  {
    id: 'personal',
    texto: 'Personal',
    icono: UsersRound,
    elementos: [
      {
        texto: 'Empleados',
        pantallas: [
          {
            texto: 'Buscar empleados',
            to: '/personas',
            permiso: PERMISOS.personasAdministrar,
            claves: ['personas', 'trabajadores', 'nss', 'curp', 'empleados'],
            hijas: [
              { ruta: '/personas/$id', texto: 'Empleado' },
              { ruta: '/personas/$id/editar', texto: 'Editar', padre: '/personas/$id' },
            ],
          },
          {
            texto: 'Dar de alta',
            to: '/personas/alta',
            permiso: PERMISOS.personasAdministrar,
            claves: ['alta de empleado', 'nuevo empleado', 'trabajador'],
            nuevo: true,
          },
          {
            texto: 'Para revisar',
            to: '/personas',
            search: { revisar: 'true' },
            permiso: PERMISOS.personasAdministrar,
            claves: ['apodos', 'completar nombre'],
          },
        ],
      },
      { texto: 'Destajo', hito: 'H16' },
    ],
  },
  {
    id: 'reportes',
    texto: 'Reportes',
    icono: ChartColumn,
    elementos: [
      {
        ...vistaReporte('contratos', 'Por contrato', VER_COSTOS, ['costo por contrato']),
        hijas: [{ ruta: '/reportes/contratos/$id', texto: 'Costo del contrato' }],
      },
      vistaReporte('agrupado', 'Costo agrupado', VER_COSTOS, ['por mes', 'por paquete']),
      vistaReporte('avisos', 'Avisos de presupuesto', VER_COSTOS),
      vistaReporte('surtido', 'Requisición vs surtido', VER_REPORTES),
      vistaReporte('inventario', 'Valor del inventario', [
        PERMISOS.costoVerTodo,
        PERMISOS.precioVer,
      ]),
      {
        texto: 'Estabilización',
        to: '/estabilizacion',
        alguno: VER_ESTABILIZACION,
        claves: ['piloto'],
      },
    ],
  },
  {
    id: 'administracion',
    texto: 'Administración',
    icono: Settings,
    elementos: [
      {
        texto: 'Usuarios',
        pantallas: [
          {
            texto: 'Buscar usuarios',
            to: '/usuarios',
            permiso: PERMISOS.usuariosAdministrar,
            claves: ['roles', 'contraseñas', 'usuarios', 'segundo factor'],
            hijas: [
              { ruta: '/usuarios/$id', texto: 'Usuario' },
              { ruta: '/usuarios/$id/editar', texto: 'Editar', padre: '/usuarios/$id' },
            ],
          },
          {
            texto: 'Alta de usuario',
            to: '/usuarios/alta',
            permiso: PERMISOS.usuariosAdministrar,
            claves: ['nuevo usuario'],
            nuevo: true,
          },
        ],
      },
      {
        texto: 'Migración',
        pantallas: [
          {
            texto: 'Cargas',
            to: '/migracion',
            permiso: PERMISOS.administrar,
            claves: ['migración', 'excel', 'subir archivo'],
            hijas: [{ ruta: '/migracion/$cargaId', texto: 'Carga' }],
          },
          {
            texto: 'Alias',
            to: '/migracion/alias',
            permiso: PERMISOS.administrar,
            claves: ['apodos'],
          },
        ],
      },
      {
        texto: 'Incidentes',
        to: '/incidentes',
        permiso: PERMISOS.incidenteAtender,
        claves: ['problemas', 'soporte'],
      },
    ],
  },
]

/**
 * «Mi cuenta», al pie de la columna. No es un módulo, pero «Mis reportes» es una pantalla: quien
 * no atiende incidentes llega por aquí a `/incidentes`.
 */
export const MI_CUENTA: Modulo = {
  id: 'cuenta',
  texto: 'Mi cuenta',
  icono: UsersRound,
  elementos: [{ texto: 'Mis reportes', to: '/incidentes', claves: ['incidentes', 'problemas'] }],
}

// ------------------------------------------------------------------------------ Por permisos

const tieneAcceso = (sesion: Sesion, a: Acceso) =>
  a.permiso ? puede(sesion, a.permiso) : a.alguno ? puedeAlguno(sesion, ...a.alguno) : true

/** El módulo con solo lo que la persona puede abrir; `null` si no le queda nada. */
function recortar(sesion: Sesion, modulo: Modulo): Modulo | null {
  if (modulo.hito) return modulo.alguno && puedeAlguno(sesion, ...modulo.alguno) ? modulo : null
  if (modulo.id === 'inicio') return modulo
  const elementos: Elemento[] = []
  for (const e of modulo.elementos) {
    if (esApagado(e)) elementos.push(e)
    else if (esSeccion(e)) {
      const pantallas = e.pantallas.filter((p) => tieneAcceso(sesion, p))
      if (pantallas.length > 0) elementos.push({ ...e, pantallas })
    } else if (tieneAcceso(sesion, e)) elementos.push(e)
  }
  // Un módulo con solo lo apagado se vería vacío: nadie ve módulos vacíos.
  return elementos.some((e) => !esApagado(e)) ? { ...modulo, elementos } : null
}

/** Los módulos que ve la persona, en orden, cada uno solo con lo que puede abrir. */
export const modulosPara = (sesion: Sesion) =>
  MODULOS.map((m) => recortar(sesion, m)).filter((m): m is Modulo => m !== null)

/** Una pantalla con dónde vive: para Ctrl+K y las migas. */
export interface Ubicada {
  modulo: Modulo
  seccion?: Seccion
  pantalla: Pantalla
}

const pantallasDe = (modulo: Modulo): Ubicada[] =>
  modulo.elementos.flatMap((e) =>
    esSeccion(e)
      ? e.pantallas.map((pantalla) => ({ modulo, seccion: e, pantalla }))
      : esPantalla(e)
        ? [{ modulo, pantalla: e }]
        : [],
  )

/** Todas las pantallas que la persona puede abrir, en el orden del menú (Mi cuenta al final). */
export function pantallasPara(sesion: Sesion): Ubicada[] {
  const cuenta = recortar(sesion, MI_CUENTA)
  return [...modulosPara(sesion), ...(cuenta ? [cuenta] : [])].flatMap(pantallasDe)
}

// ------------------------------------------------------------------------------ Dónde estoy

/** Las props de `Link` para una pantalla o miga del árbol (sus rutas son cadenas). */
export const destino = (p: { to?: string; params?: object; search?: object }) =>
  ({ to: p.to, params: p.params, search: p.search }) as LinkProps

/** `/movimientos/nuevo/$tipo` con `{ tipo: 'salida' }` → `/movimientos/nuevo/salida`. */
export const rutaDe = (to: string, params: Record<string, string> = {}) =>
  to.replace(/\$(\w+)/g, (_, nombre: string) => encodeURIComponent(params[nombre] ?? ''))

/** Los parámetros de `ruta` si `direccion` es de esa forma; si no, `null`. */
function coincide(ruta: string, direccion: string): Record<string, string> | null {
  const nombres: string[] = []
  const patron = ruta.replace(/[.*+?^{}()|[\]\\]/g, '\\$&').replace(/\$(\w+)/g, (_, n: string) => {
    nombres.push(n)
    return '([^/]+)'
  })
  const m = new RegExp(`^${patron}/?$`).exec(direccion)
  if (!m) return null
  return Object.fromEntries(nombres.map((n, i) => [n, decodeURIComponent(m[i + 1] ?? '')]))
}

/** Un paso de las migas: el último es la pantalla actual. */
export interface PasoMiga {
  texto: string
  /** A dónde lleva (si lleva a algún lado). */
  to?: string
  params?: Record<string, string>
  search?: Record<string, string>
  /** Es la ficha de un registro: la pantalla le puede poner nombre (el folio). */
  ficha?: boolean
}

export interface Ubicacion extends Ubicada {
  migas: PasoMiga[]
  /** Está en una ficha o edición que cuelga de la pantalla, no en la pantalla misma. */
  enFicha: boolean
}

const comienzo = ({ modulo, seccion }: Ubicada): PasoMiga[] => [
  { texto: modulo.texto },
  ...(seccion ? [{ texto: seccion.texto }] : []),
]

/**
 * En qué pantalla del menú está la persona y sus migas (módulo › sección › pantalla › ficha). Se
 * busca primero la pantalla exacta y luego las fichas, para que `/requisiciones/nueva` no se
 * confunda con `/requisiciones/$id`. Fuera del menú (o en Inicio) no hay ubicación.
 */
export function ubicar(
  sesion: Sesion,
  direccion: string,
  busqueda: Record<string, unknown> = {},
): Ubicacion | null {
  const todas = pantallasPara(sesion)
  // Primero la que coincide también en su búsqueda (`?vista=avisos`, `?revisar=true`); luego, la
  // primera con esa ruta.
  const conBusqueda = (p: Pantalla) =>
    Object.keys(p.search ?? {}).length > 0 &&
    Object.entries(p.search ?? {}).every(([k, v]) => String(busqueda[k]) === v)
  const exacta =
    todas.find(({ pantalla: p }) => rutaDe(p.to, p.params) === direccion && conBusqueda(p)) ??
    todas.find(
      ({ pantalla: p }) =>
        rutaDe(p.to, p.params) === direccion && Object.keys(p.search ?? {}).length === 0,
    ) ??
    todas.find(({ pantalla: p }) => rutaDe(p.to, p.params) === direccion)
  if (exacta)
    return {
      ...exacta,
      migas: [...comienzo(exacta), { texto: exacta.pantalla.texto }],
      enFicha: false,
    }

  for (const u of todas) {
    for (const hija of u.pantalla.hijas ?? []) {
      const params = coincide(hija.ruta, direccion)
      if (!params) continue
      const { to, params: p, search } = u.pantalla
      const migas: PasoMiga[] = [...comienzo(u), { texto: u.pantalla.texto, to, params: p, search }]
      const padre = hija.padre && u.pantalla.hijas?.find((h) => h.ruta === hija.padre)
      if (padre) migas.push({ texto: padre.texto, to: padre.ruta, params, ficha: true })
      migas.push({ texto: hija.texto, ficha: !padre })
      return { ...u, migas, enFicha: true }
    }
  }
  return null
}
