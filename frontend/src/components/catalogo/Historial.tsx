import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { mensajeDe } from '@/api/errores'
import { Aviso } from '@/components/ui/aviso'
import { formatearFechaHora } from '@/lib/formato'
import { consultaHistorial } from './consultas'

/** «precio_referencia» → «Precio referencia», para las columnas que no tienen etiqueta. */
const humano = (campo: string) => {
  const texto = campo.replace(/_id$/, '').replaceAll('_', ' ')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Sí/No para booleanos; el resto tal cual. */
const valorBase = (texto: string) => (texto === 'true' ? 'Sí' : texto === 'false' ? 'No' : texto)

const OPERACION: Record<string, string> = { INSERT: 'Alta', UPDATE: 'Cambio', DELETE: 'Baja' }

/**
 * Pestaña «Historial» de una ficha (I4): quién dio de alta el registro, quién cambió qué y cuándo,
 * del más reciente al más viejo. Sale de la bitácora; solo lo que quien consulta puede ver.
 */
export function Historial({
  entidad,
  id,
  etiquetas = {},
  valor,
  ligadas = {},
}: {
  /** Como en la API: personas, usuarios, materiales… */
  entidad: string
  id: number
  /** Cómo se llama cada columna en la ficha: `{ nss: 'NSS' }`. */
  etiquetas?: Record<string, string>
  /** Cómo mostrar un valor (un id como su nombre, una tasa como %); sin ella, el texto. */
  valor?: (campo: string, texto: string) => ReactNode
  /** Tablas ligadas y cómo se nombra lo que se agrega o quita en ellas: `{ usuario_rol: 'Rol' }`. */
  ligadas?: Record<string, string>
}) {
  const historial = useQuery(consultaHistorial(entidad, id))
  const mostrar = (campo: string, texto: string | undefined) =>
    texto === undefined || texto === null || texto === ''
      ? '(vacío)'
      : (valor?.(campo, texto) ?? valorBase(texto))

  if (historial.isPending) return <p className="text-sm text-tenue">Cargando…</p>
  if (historial.isError) return <Aviso>{mensajeDe(historial.error)}</Aviso>
  if (historial.data.length === 0) {
    return (
      <p className="text-sm text-tenue">
        No hay cambios registrados (el registro es anterior a la bitácora o no hay nada que puedas
        ver).
      </p>
    )
  }

  return (
    <ol aria-label="Historial" className="flex flex-col divide-y divide-borde">
      {historial.data.map((cambio, n) => {
        const ligada = ligadas[cambio.tabla]
        const titulo = ligada
          ? `${cambio.operacion === 'DELETE' ? 'Se quitó' : 'Se agregó'}: ${ligada.toLowerCase()}`
          : (OPERACION[cambio.operacion] ?? cambio.operacion)
        return (
          <li key={`${cambio.fecha}-${n}`} className="flex flex-col gap-1.5 py-3 first:pt-0">
            <p className="text-sm">
              <span className="font-medium">{titulo}</span>
              <span className="text-tenue">
                {' · '}
                <time dateTime={cambio.fecha}>{formatearFechaHora(cambio.fecha)}</time>
                {' · '}
                {cambio.usuario ?? 'Sistema (migración o proceso automático)'}
              </span>
            </p>
            {cambio.campos.length > 0 && (
              <ul className="flex flex-col gap-0.5 text-sm">
                {cambio.campos.map((c) => (
                  <li key={c.campo}>
                    <span className="text-tenue">{etiquetas[c.campo] ?? humano(c.campo)}:</span>{' '}
                    {cambio.operacion === 'UPDATE' ? (
                      <>
                        <del className="text-tenue">{mostrar(c.campo, c.antes)}</del>
                        {' → '}
                        <ins className="no-underline">{mostrar(c.campo, c.despues)}</ins>
                      </>
                    ) : (
                      mostrar(c.campo, cambio.operacion === 'DELETE' ? c.antes : c.despues)
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ol>
  )
}
