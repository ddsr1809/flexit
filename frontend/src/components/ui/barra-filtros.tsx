import { X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { Boton } from './boton'
import { cn } from '@/lib/clases'

/**
 * Los filtros de una pantalla de búsqueda, en renglón: Campo y Seleccion como hijos. Con filtros
 * puestos aparece «Quitar filtros»; al usarlo el foco regresa al primer filtro para seguir
 * buscando con el teclado. `resultado` dice cuántos hay («124 requisiciones»).
 */
export function BarraFiltros({
  etiqueta = 'Filtros',
  activos = 0,
  alLimpiar,
  resultado,
  columnas = 'md:grid-cols-3',
  children,
}: {
  etiqueta?: string
  /** Cuántos filtros tienen valor. */
  activos?: number
  alLimpiar?: () => void
  resultado?: ReactNode
  /** Clase de Tailwind con las columnas de la rejilla en pantallas anchas. */
  columnas?: string
  children: ReactNode
}) {
  const barra = useRef<HTMLDivElement>(null)
  const limpiar = () => {
    alLimpiar?.()
    barra.current?.querySelector<HTMLElement>('input, select, textarea')?.focus()
  }

  return (
    <div role="search" aria-label={etiqueta} ref={barra} className="flex flex-col gap-2">
      <div className={cn('grid gap-4 md:items-end', columnas)}>{children}</div>
      {(resultado || (alLimpiar && activos > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-tenue">
          <span aria-live="polite">{resultado}</span>
          {alLimpiar && activos > 0 && (
            <Boton variante="fantasma" onClick={limpiar}>
              <X aria-hidden className="size-4" /> Quitar filtros ({activos})
            </Boton>
          )}
        </div>
      )}
    </div>
  )
}
