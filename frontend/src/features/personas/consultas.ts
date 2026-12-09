import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/api/cliente'
import { exigir } from '@/api/errores'
import type { components } from '@/api/esquema'

export type Persona = components['schemas']['Persona']

/** Filtros de la búsqueda de empleados, en la dirección (`/personas?q=…&revisar=true`). */
export interface FiltrosEmpleados {
  q?: string
  revisar?: boolean
}

export const consultasPersonas = {
  buscar: ({ q, revisar }: FiltrosEmpleados) =>
    queryOptions({
      queryKey: ['personas', { q, soloRevisar: revisar === true }],
      queryFn: async () =>
        exigir(
          await api.GET('/api/v1/personas', {
            params: { query: { q, soloRevisar: revisar === true } },
          }),
        ),
      placeholderData: keepPreviousData,
    }),
  persona: (id: number) =>
    queryOptions({
      queryKey: ['personas', id],
      queryFn: async () =>
        exigir(await api.GET('/api/v1/personas/{id}', { params: { path: { id } } })),
    }),
}

/** Cómo se llaman las columnas de la persona en su historial. */
export const ETIQUETAS_PERSONA: Record<string, string> = {
  nombre: 'Nombre',
  nss: 'NSS',
  curp: 'CURP',
  nota: 'Nota',
  revisar: 'Para revisar',
  activa: 'Activa',
}
