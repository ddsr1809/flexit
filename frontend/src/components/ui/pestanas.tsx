import { Tabs } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/lib/clases'

export interface Pestana<T extends string> {
  valor: T
  texto: ReactNode
}

/**
 * Pestañas con teclado (flechas, Inicio/Fin). Son controladas: la ruta guarda la pestaña en la
 * búsqueda (`?vista=…`) y la pasa en `valor`, así la dirección se comparte y se recarga en la
 * misma pestaña. Solo se dibuja el panel de la pestaña abierta (`children`).
 */
export function Pestanas<T extends string>({
  etiqueta,
  pestanas,
  valor,
  alCambiar,
  children,
}: {
  /** Nombre de la lista para lectores de pantalla («Reportes», «Ficha del empleado»). */
  etiqueta: string
  pestanas: Pestana<T>[]
  valor: T
  alCambiar: (valor: T) => void
  children: ReactNode
}) {
  return (
    <Tabs.Root
      value={valor}
      onValueChange={(v) => alCambiar(v as T)}
      activationMode="manual"
      className="flex flex-col gap-4"
    >
      <Tabs.List
        aria-label={etiqueta}
        className="flex flex-wrap gap-1 border-b border-borde print:hidden"
      >
        {pestanas.map((p) => (
          <Tabs.Trigger
            key={p.valor}
            value={p.valor}
            className={cn(
              'min-h-11 border-b-2 border-transparent px-4 text-sm font-medium text-tenue hover:text-texto',
              'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-marca',
              'data-[state=active]:border-marca data-[state=active]:text-marca',
            )}
          >
            {p.texto}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value={valor} className="outline-none">
        {children}
      </Tabs.Content>
    </Tabs.Root>
  )
}
