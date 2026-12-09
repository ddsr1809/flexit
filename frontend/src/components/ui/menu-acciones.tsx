import { ChevronDown, type LucideIcon } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useRef } from 'react'
import { Boton } from './boton'
import { cn } from '@/lib/clases'

export interface AccionMenu {
  texto: string
  alElegir: () => void
  icono?: LucideIcon
  /** Cancelar, rechazar, desactivar, revertir: va al final, en rojo y separada. */
  peligro?: boolean
  deshabilitada?: boolean
  /** Por qué no se puede o qué hace; se ve al pasar el cursor. */
  ayuda?: string
}

/**
 * «Más acciones ▾»: las acciones secundarias de una pantalla en un menú que se usa con teclado
 * (flechas, Inicio/Fin, Esc, la primera letra). Las peligrosas quedan al final, separadas. Sin
 * acciones no se dibuja nada.
 */
export function MenuAcciones({
  acciones,
  texto = 'Más acciones',
  variante = 'secundario',
  deshabilitado,
  className,
}: {
  acciones: AccionMenu[]
  texto?: string
  /** «principal» cuando el menú es la acción principal: «Nuevo documento ▾». */
  variante?: 'principal' | 'secundario'
  deshabilitado?: boolean
  className?: string
}) {
  // La acción elegida corre cuando el menú ya se cerró y el foco regresó al botón: si abre un
  // DialogoConfirmar, el diálogo sabe a dónde regresar el foco al cerrarse.
  const elegida = useRef<AccionMenu | null>(null)
  if (acciones.length === 0) return null
  const normales = acciones.filter((a) => !a.peligro)
  const peligrosas = acciones.filter((a) => a.peligro)

  // modal={false}: una acción puede abrir un DialogoConfirmar; con el menú modal, el cuerpo de la
  // página se queda sin clics al cerrar el diálogo.
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild disabled={deshabilitado}>
        <Boton variante={variante} className={className}>
          {texto} <ChevronDown aria-hidden className="size-4" />
        </Boton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          collisionPadding={8}
          onCloseAutoFocus={() => {
            const accion = elegida.current
            elegida.current = null
            accion?.alElegir()
          }}
          className="z-40 min-w-56 rounded-md border border-borde bg-white p-1 text-texto shadow-lg"
        >
          {normales.map((a) => (
            <Renglon key={a.texto} accion={a} alElegir={() => (elegida.current = a)} />
          ))}
          {normales.length > 0 && peligrosas.length > 0 && (
            <DropdownMenu.Separator className="my-1 h-px bg-borde" />
          )}
          {peligrosas.map((a) => (
            <Renglon key={a.texto} accion={a} alElegir={() => (elegida.current = a)} />
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function Renglon({ accion, alElegir }: { accion: AccionMenu; alElegir: () => void }) {
  const Icono = accion.icono
  return (
    <DropdownMenu.Item
      disabled={accion.deshabilitada}
      onSelect={alElegir}
      title={accion.ayuda}
      className={cn(
        'flex min-h-10 cursor-pointer items-center gap-2 rounded px-3 text-sm outline-none select-none pointer-coarse:min-h-12',
        'data-[highlighted]:bg-fondo data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
        accion.peligro && 'text-peligro data-[highlighted]:bg-peligro/5',
      )}
    >
      {Icono && <Icono aria-hidden className="size-4" />}
      {accion.texto}
    </DropdownMenu.Item>
  )
}
