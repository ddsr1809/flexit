import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { Boton } from '@/components/ui/boton'
import { useRegresoDeFoco } from '@/components/ui/foco'
import { ATAJOS } from './atajos'

/** La lista de atajos de teclado (tecla «?» o «Mi cuenta › Atajos de teclado»). */
export function DialogoAtajos({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const foco = useRegresoDeFoco()
  return (
    <Dialog.Root open={abierto} onOpenChange={(abrir) => !abrir && alCerrar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={foco.alAbrir}
          onCloseAutoFocus={foco.alCerrar}
          className="fixed top-[15vh] left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-lg bg-white p-6 text-texto shadow-xl outline-none"
        >
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-lg font-semibold">Atajos de teclado</Dialog.Title>
            <Dialog.Close asChild>
              <Boton variante="fantasma" aria-label="Cerrar" className="-mt-2 -mr-3 px-3">
                <X aria-hidden className="size-4" />
              </Boton>
            </Dialog.Close>
          </div>
          <p className="mt-1 text-sm text-tenue">
            Funcionan cuando no estás escribiendo en un campo.
          </p>
          <dl className="mt-4 flex flex-col gap-3 text-sm">
            {ATAJOS.map((a) => (
              <div key={a.texto} className="flex items-center justify-between gap-4">
                <dt className="flex flex-none gap-1">
                  {a.teclas.map((t) => (
                    <kbd
                      key={t}
                      className="min-w-7 rounded border border-borde-campo bg-fondo px-1.5 py-0.5 text-center font-mono text-xs"
                    >
                      {t}
                    </kbd>
                  ))}
                </dt>
                <dd className="text-right text-tenue">{a.texto}</dd>
              </div>
            ))}
          </dl>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
