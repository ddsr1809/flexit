import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Boton } from './boton'

/**
 * Anterior y siguiente al pie de una tabla de búsqueda. `pagina` empieza en 0; con `paginas` dice
 * «Página 2 de 5» y sin él, solo «Página 2» (cuando la API no da el total y se sabe que hay más
 * porque la página llegó llena).
 */
export function Paginacion({
  pagina,
  paginas,
  hayMas,
  alCambiar,
}: {
  pagina: number
  paginas?: number
  /** Sin `paginas`: si hay una página siguiente. */
  hayMas?: boolean
  alCambiar: (pagina: number) => void
}) {
  const siguiente = paginas === undefined ? !!hayMas : pagina + 1 < paginas
  return (
    <nav
      aria-label="Páginas"
      className="flex items-center justify-end gap-2 border-t border-borde px-4 py-2 text-sm text-tenue"
    >
      <Boton
        variante="fantasma"
        aria-label="Página anterior"
        disabled={pagina === 0}
        onClick={() => alCambiar(pagina - 1)}
      >
        <ChevronLeft aria-hidden className="size-4" />
      </Boton>
      <span aria-live="polite">
        Página {pagina + 1}
        {paginas !== undefined && ` de ${paginas}`}
      </span>
      <Boton
        variante="fantasma"
        aria-label="Página siguiente"
        disabled={!siguiente}
        onClick={() => alCambiar(pagina + 1)}
      >
        <ChevronRight aria-hidden className="size-4" />
      </Boton>
    </nav>
  )
}
