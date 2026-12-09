import type { ReactNode } from 'react'

/**
 * Barra fija al pie de una captura larga (vale, requisición): el resumen a la izquierda y los
 * botones a la derecha, siempre a la vista aunque haya muchos renglones. Va al final del
 * formulario, así los botones quedan después de los campos en el orden del tabulador.
 */
export function PieAcciones({
  etiqueta = 'Acciones',
  resumen,
  children,
}: {
  etiqueta?: string
  /** Totales o avisos cortos: «12 renglones · 3 lotes». */
  resumen?: ReactNode
  children: ReactNode
}) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-borde bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-2px_6px_rgb(0_0_0/0.04)] backdrop-blur md:mx-0 md:rounded-t-lg md:border-x"
    >
      <div className="text-sm text-tenue">{resumen}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}
