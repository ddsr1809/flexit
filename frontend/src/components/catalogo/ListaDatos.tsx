import type { ReactNode } from 'react'

export interface Dato {
  etiqueta: string
  valor: ReactNode
  /** Ocupa el renglón completo (notas, descripciones). */
  ancho?: boolean
}

/**
 * Los datos de un registro en la pestaña «Datos» de su ficha: etiqueta y valor, en dos columnas
 * en pantallas anchas. Un valor vacío se ve como «—».
 */
export function ListaDatos({ datos }: { datos: Dato[] }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {datos.map((d) => (
        <div key={d.etiqueta} className={d.ancho ? 'sm:col-span-2' : undefined}>
          <dt className="text-sm text-tenue">{d.etiqueta}</dt>
          <dd className="mt-0.5 break-words">
            {d.valor === null || d.valor === undefined || d.valor === '' ? '—' : d.valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}
