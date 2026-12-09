import { Link, type LinkProps } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'

/** Un paso de las migas. El último es la pantalla actual y no lleva enlace. */
export type Miga = { texto: string } & Pick<LinkProps, 'to' | 'params' | 'search'>

// Aparte de EncabezadoPagina: el marco las usa y no debe cargar el menú de Radix de «Más acciones».
/** Las migas solas; el marco las pinta arriba de cada pantalla a partir del árbol del menú. */
export function Migas({ migas }: { migas: Miga[] }) {
  return (
    <nav aria-label="Migas">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-tenue">
        {migas.map((m, n) => {
          const ultima = n === migas.length - 1
          return (
            <li key={`${n}-${m.texto}`} className="flex items-center gap-1">
              {ultima || !m.to ? (
                <span
                  aria-current={ultima ? 'page' : undefined}
                  className={ultima ? 'text-texto' : ''}
                >
                  {m.texto}
                </span>
              ) : (
                <Link
                  to={m.to}
                  params={m.params}
                  search={m.search}
                  className="hover:text-marca hover:underline"
                >
                  {m.texto}
                </Link>
              )}
              {!ultima && <ChevronRight aria-hidden className="size-3.5" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
