import { queryOptions } from '@tanstack/react-query'
import { api } from '@/api/cliente'
import { exigir } from '@/api/errores'
import type { components } from '@/api/esquema'

export type CambioRegistro = components['schemas']['CambioRegistro']

/** Altas, cambios y bajas de un registro (pestaña «Historial»). */
export const consultaHistorial = (entidad: string, id: number) =>
  queryOptions({
    queryKey: ['historial', entidad, id],
    queryFn: async () =>
      exigir(
        await api.GET('/api/v1/historial/{entidad}/{id}', { params: { path: { entidad, id } } }),
      ),
  })
