import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { Boton } from './boton'
import { useRegresoDeFoco } from './foco'
import { cn } from '@/lib/clases'

/**
 * Panel lateral sobre la pantalla: un formulario corto o un detalle sin perder la página de
 * atrás. Atrapa el foco, Esc o el botón «Cerrar» lo cierran y el foco regresa a donde estaba. En
 * la tablet ocupa todo el ancho. También lleva el menú en pantallas angostas (Marco).
 */
export function Cajon({
  abierto,
  alCerrar,
  titulo,
  descripcion,
  lado = 'derecha',
  ancho = 'max-w-lg',
  cuerpo = 'px-6 py-4',
  children,
}: {
  abierto: boolean
  alCerrar: () => void
  titulo: ReactNode
  descripcion?: ReactNode
  lado?: 'derecha' | 'izquierda'
  /** Clase de Tailwind para el ancho máximo. */
  ancho?: string
  /** Clases del cuerpo (márgenes); el menú lo ocupa de orilla a orilla. */
  cuerpo?: string
  children: ReactNode
}) {
  const foco = useRegresoDeFoco()
  return (
    <Dialog.Root open={abierto} onOpenChange={(abrir) => !abrir && alCerrar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-black/40" />
        <Dialog.Content
          {...(descripcion ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={foco.alAbrir}
          onCloseAutoFocus={foco.alCerrar}
          className={cn(
            'fixed inset-y-0 z-30 flex w-full flex-col bg-white text-texto shadow-xl outline-none',
            lado === 'derecha' ? 'right-0' : 'left-0',
            ancho,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-borde px-6 py-4">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-lg font-semibold">{titulo}</Dialog.Title>
              {descripcion && (
                <Dialog.Description className="text-sm text-tenue">
                  {descripcion}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <Boton variante="fantasma" aria-label="Cerrar" className="px-3">
                <X aria-hidden className="size-4" />
              </Boton>
            </Dialog.Close>
          </div>
          <div className={cn('flex-1 overflow-y-auto', cuerpo)}>{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
