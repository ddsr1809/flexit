import { queryOptions } from '@tanstack/react-query'
import { api } from '@/api/cliente'
import { exigir } from '@/api/errores'
import type { components } from '@/api/esquema'
import { a, type Destino } from '@/components/catalogo/navegacion'

export type Pendiente = components['schemas']['Pendiente']

/** Cómo se ve un pendiente en el Inicio y a qué búsqueda lleva (con sus filtros puestos). */
export interface InfoPendiente {
  texto: string
  /** Qué es, en una línea. */
  ayuda: string
  destino: Destino
}

/**
 * Lo que cuenta `GET /api/v1/pendientes` (I6), en el orden en que se muestra: primero lo que otros
 * esperan de la persona (autorizar, firmar), luego el trabajo del día y al final lo que se revisa
 * con calma. Una clave que el backend agregue y no esté aquí no se muestra.
 */
export const PENDIENTES: Record<string, InfoPendiente> = {
  'documentos-por-autorizar': {
    texto: 'Documentos por autorizar',
    ayuda: 'Vales, traspasos, mermas y ajustes que esperan tu visto bueno',
    destino: a('/autorizaciones'),
  },
  'requisiciones-por-autorizar': {
    texto: 'Requisiciones por autorizar',
    ayuda: 'Lo que pidió la obra y espera tu autorización',
    destino: a('/requisiciones'),
  },
  'aperturas-por-firmar': {
    texto: 'Aperturas por firmar',
    ayuda: 'Ya tienen una firma y esperan la tuya',
    destino: a('/aperturas'),
  },
  'requisiciones-por-surtir': {
    texto: 'Requisiciones por surtir',
    ayuda: 'Autorizadas, con algo por entregar a la obra',
    destino: a('/requisiciones', undefined, { estado: 'autorizada' }),
  },
  'documentos-por-aplicar': {
    texto: 'Documentos por aplicar',
    ayuda: 'Autorizados: falta aplicarlos para que muevan la existencia',
    destino: a('/movimientos', undefined, { estado: 'autorizado' }),
  },
  'pedidos-por-recibir': {
    texto: 'Pedidos por recibir',
    ayuda: 'Enviados al proveedor, con material por llegar',
    destino: a('/pedidos', undefined, { estado: 'enviado' }),
  },
  'por-comprar': {
    texto: 'Renglones por comprar',
    ayuda: 'Lo autorizado que el almacén no tiene ni se ha pedido',
    destino: a('/pedidos/faltantes'),
  },
  'pedidos-por-enviar': {
    texto: 'Pedidos por enviar',
    ayuda: 'Armados en borrador, sin mandar al proveedor',
    destino: a('/pedidos', undefined, { estado: 'borrador' }),
  },
  'conteos-abiertos': {
    texto: 'Conteos abiertos',
    ayuda: 'Conteos físicos sin cerrar (detienen el cierre del mes)',
    destino: a('/conteos'),
  },
  'prestamos-vencidos': {
    texto: 'Préstamos vencidos',
    ayuda: 'Herramienta que ya debía regresar',
    destino: a('/prestamos', undefined, { vencidos: true }),
  },
  'documentos-en-borrador': {
    texto: 'Documentos en borrador',
    ayuda: 'Sin enviar o regresados con una nota',
    destino: a('/movimientos', undefined, { estado: 'borrador' }),
  },
  'requisiciones-en-borrador': {
    texto: 'Tus requisiciones en borrador',
    ayuda: 'Sin enviar o regresadas con una nota',
    destino: a('/requisiciones', undefined, { estado: 'borrador' }),
  },
  'incidentes-abiertos': {
    texto: 'Incidentes abiertos',
    ayuda: 'Problemas reportados que esperan atención',
    destino: a('/incidentes'),
  },
  'personas-por-revisar': {
    texto: 'Personas por revisar',
    ayuda: 'Entraron con apodo o nombre incompleto',
    destino: a('/personas', undefined, { revisar: true }),
  },
}

/** Un pendiente listo para mostrar. */
export interface PendienteVisible extends InfoPendiente {
  clave: string
  cuantos: number
  /** «200+» cuando la cuenta llegó al tope. */
  cifra: string
}

/**
 * Los pendientes de la persona en el orden de `PENDIENTES`, separados en lo que tiene trabajo y en
 * lo que está al día (cero).
 */
export function repartir(lista: Pendiente[]): {
  porHacer: PendienteVisible[]
  alDia: PendienteVisible[]
} {
  const porClave = new Map(lista.map((p) => [p.clave, p]))
  const visibles: PendienteVisible[] = []
  for (const [clave, info] of Object.entries(PENDIENTES)) {
    const p = porClave.get(clave)
    if (!p) continue
    visibles.push({
      ...info,
      clave,
      cuantos: p.cuantos,
      cifra: `${p.cuantos}${p.hayMas ? '+' : ''}`,
    })
  }
  return {
    porHacer: visibles.filter((p) => p.cuantos > 0),
    alDia: visibles.filter((p) => p.cuantos === 0),
  }
}

/** Total para el aviso del Inicio en la columna. */
export const totalPendientes = (lista: Pendiente[] | undefined) =>
  (lista ?? []).filter((p) => Object.hasOwn(PENDIENTES, p.clave)).reduce((t, p) => t + p.cuantos, 0)

export const consultaPendientes = queryOptions({
  queryKey: ['pendientes'],
  queryFn: async () => exigir(await api.GET('/api/v1/pendientes')),
  // Se ve en el Inicio y en la columna: basta con refrescarlo cada minuto o al volver a la pestaña.
  staleTime: 60 * 1000,
  refetchInterval: 5 * 60 * 1000,
})
