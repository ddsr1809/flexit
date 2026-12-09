import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/api/cliente'
import { exigir } from '@/api/errores'
import type { components } from '@/api/esquema'
import { ESTADOS } from './estados'
import { TIPOS } from './tipos'

export type Almacen = components['schemas']['Almacen']
export type Existencia = components['schemas']['Existencia']
export type RenglonKardex = components['schemas']['RenglonKardex']
export type Movimiento = components['schemas']['Movimiento']
export type LineaMovimiento = components['schemas']['LineaMovimiento']
export type ResumenMovimiento = components['schemas']['ResumenMovimiento']
export type DatosMovimiento = components['schemas']['DatosMovimiento']
export type LineaCaptura = components['schemas']['LineaCaptura']
export type ResultadoLote = components['schemas']['ResultadoLote']
export type Prestamo = components['schemas']['Prestamo']
export type Conteo = components['schemas']['Conteo']
export type DetalleConteo = components['schemas']['DetalleConteo']
export type LineaConteo = components['schemas']['LineaConteo']
export type Periodos = components['schemas']['Periodos']
export type PersonaNombre = components['schemas']['PersonaNombre']
export type Apertura = components['schemas']['Apertura']
export type DetalleApertura = components['schemas']['DetalleApertura']
export type LineaApertura = components['schemas']['LineaApertura']
export type PrestamoApertura = components['schemas']['PrestamoApertura']

/** Tipos de documento que se capturan a mano (los ajustes de existencia salen del conteo). */
export type TipoCaptura = DatosMovimiento['tipo']

export { TIPOS, type InfoTipo } from './tipos'

export const nombreTipo = (tipo: string) => TIPOS[tipo]?.nombre ?? tipo

export { ESTADOS } from './estados'

export const nombreEstado = (estado: string) => ESTADOS[estado] ?? estado

export const ESTADO_CONTEO: Record<string, string> = {
  abierto: 'Abierto',
  cerrado: 'Cerrado',
  cancelado: 'Cancelado',
}

/** Hoy en México, como AAAA-MM-DD (lo que espera la API para una fecha de documento). */
export function hoy(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  return partes
}

/** Fecha de documento (AAAA-MM-DD) como dd/mm/aaaa, sin corrimiento de zona horaria. */
export function formatearDia(valor: string | null | undefined): string {
  if (!valor) return '—'
  const [anio, mes, dia] = valor.split('-')
  return `${dia}/${mes}/${anio}`
}

/** Filtros de la búsqueda de documentos, en la dirección (`/movimientos?estado=autorizado`). */
export interface BusquedaMovimientos {
  tipo?: string
  estado?: string
  almacen?: number
  folio?: string
  pagina?: number
}

export interface FiltroMovimientos {
  tipo?: string
  estados?: string
  almacenId?: number
  folio?: string
  pagina: number
}

export const consultasInventario = {
  almacenes: queryOptions({
    queryKey: ['almacenes'],
    queryFn: async () => exigir(await api.GET('/api/v1/almacenes')),
  }),
  existencias: (almacenId: number, q: string | undefined, soloConExistencia: boolean) =>
    queryOptions({
      queryKey: ['existencias', almacenId, { q, soloConExistencia }],
      queryFn: async () =>
        exigir(
          await api.GET('/api/v1/almacenes/{id}/existencias', {
            params: { path: { id: almacenId }, query: { q, soloConExistencia } },
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  kardex: (materialId: number, almacenId?: number, desde?: string, hasta?: string) =>
    queryOptions({
      queryKey: ['kardex', materialId, { almacenId, desde, hasta }],
      queryFn: async () =>
        exigir(
          await api.GET('/api/v1/materiales/{id}/kardex', {
            params: { path: { id: materialId }, query: { almacenId, desde, hasta } },
          }),
        ),
    }),
  movimientos: (filtro: FiltroMovimientos) =>
    queryOptions({
      queryKey: ['movimientos', 'lista', filtro],
      queryFn: async () =>
        exigir(
          await api.GET('/api/v1/movimientos', {
            params: { query: { ...filtro, tamano: TAMANO_PAGINA } },
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  porAutorizar: queryOptions({
    queryKey: ['movimientos', 'por-autorizar'],
    queryFn: async () => exigir(await api.GET('/api/v1/movimientos/por-autorizar')),
  }),
  movimiento: (id: number) =>
    queryOptions({
      queryKey: ['movimientos', id],
      queryFn: async () =>
        exigir(await api.GET('/api/v1/movimientos/{id}', { params: { path: { id } } })),
    }),
  restantes: (id: number) =>
    queryOptions({
      queryKey: ['movimientos', id, 'restantes'],
      queryFn: async () =>
        exigir(await api.GET('/api/v1/movimientos/{id}/restantes', { params: { path: { id } } })),
    }),
  prestamos: (almacenId?: number, estado?: string, vencidos = false) =>
    queryOptions({
      queryKey: ['prestamos', { almacenId, estado, vencidos }],
      queryFn: async () =>
        exigir(
          await api.GET('/api/v1/prestamos', {
            params: { query: { almacenId, estado, vencidos } },
          }),
        ),
    }),
  conteos: (almacenId?: number) =>
    queryOptions({
      queryKey: ['conteos', { almacenId }],
      queryFn: async () =>
        exigir(await api.GET('/api/v1/conteos', { params: { query: { almacenId } } })),
    }),
  conteo: (id: number) =>
    queryOptions({
      queryKey: ['conteos', id],
      queryFn: async () =>
        exigir(await api.GET('/api/v1/conteos/{id}', { params: { path: { id } } })),
    }),
  aperturas: queryOptions({
    queryKey: ['aperturas'],
    queryFn: async () => exigir(await api.GET('/api/v1/aperturas')),
  }),
  apertura: (id: number) =>
    queryOptions({
      queryKey: ['aperturas', id],
      queryFn: async () =>
        exigir(await api.GET('/api/v1/aperturas/{id}', { params: { path: { id } } })),
    }),
  periodos: queryOptions({
    queryKey: ['periodos'],
    queryFn: async () => exigir(await api.GET('/api/v1/periodos')),
  }),
}

export const TAMANO_PAGINA = 50

/** Clave nueva por captura: si la red falla y se reintenta, el servidor no duplica el documento. */
export const claveIdempotencia = () => crypto.randomUUID()

/** Sube la foto de una merma; devuelve el id para el documento. */
export async function subirFoto(archivo: File) {
  const datos = new FormData()
  datos.append('archivo', archivo, archivo.name)
  return exigir(
    await api.POST('/api/v1/archivos', {
      body: datos as unknown as { archivo: string },
      bodySerializer: (cuerpo) => cuerpo as unknown as FormData,
    }),
  )
}

export const buscarMateriales = async (q: string) =>
  exigir(await api.GET('/api/v1/materiales/buscar', { params: { query: { q } } }))

export const buscarPersonas = async (q: string) =>
  exigir(await api.GET('/api/v1/personas/nombres', { params: { query: { q } } }))
