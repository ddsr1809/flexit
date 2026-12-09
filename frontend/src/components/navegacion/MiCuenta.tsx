import {
  Keyboard,
  LifeBuoy,
  ListTodo,
  LogOut,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useRef } from 'react'
import { cn } from '@/lib/clases'
import type { Sesion } from '@/sesion/sesion'
import { BOTON_MODULO } from './estilos'

/** Lo que se puede pedir desde «Mi cuenta». */
export type AccionCuenta = 'problema' | 'mis-reportes' | 'segundo-factor' | 'atajos' | 'salir'

const ACCIONES: { accion: AccionCuenta; texto: string; icono: LucideIcon }[] = [
  { accion: 'problema', texto: 'Reportar un problema', icono: LifeBuoy },
  { accion: 'mis-reportes', texto: 'Mis reportes', icono: ListTodo },
  { accion: 'segundo-factor', texto: 'Segundo factor', icono: ShieldCheck },
  { accion: 'atajos', texto: 'Atajos de teclado', icono: Keyboard },
]

/**
 * «Mi cuenta»: quién está en sesión, reportar un problema, segundo factor, atajos de teclado y
 * salir.
 */
export function MiCuenta({
  sesion,
  alElegir,
}: {
  sesion: Sesion
  alElegir: (a: AccionCuenta) => void
}) {
  // Igual que en MenuAcciones: la acción corre cuando el menú ya se cerró y regresó el foco, así
  // un diálogo que se abre sabe a dónde regresar el foco.
  const elegida = useRef<AccionCuenta | null>(null)
  const renglon =
    'flex min-h-10 cursor-pointer items-center gap-2 rounded px-3 text-sm outline-none select-none pointer-coarse:min-h-12 data-[highlighted]:bg-fondo'
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={cn(BOTON_MODULO, 'data-[state=open]:bg-white/20')}>
        <UserRound aria-hidden className="size-[22px]" />
        Mi cuenta
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="right"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          onCloseAutoFocus={() => {
            const accion = elegida.current
            elegida.current = null
            if (accion) alElegir(accion)
          }}
          className="z-40 min-w-60 rounded-md border border-borde bg-white p-1 text-texto shadow-lg"
        >
          <DropdownMenu.Label className="px-3 py-2">
            <p className="text-sm font-medium">{sesion.nombre}</p>
            <p className="text-xs text-tenue">
              {sesion.roles.map((r) => r.nombre).join(', ')} · {sesion.empresa}
            </p>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-borde" />
          {ACCIONES.map(({ accion, texto, icono: Icono }) => (
            <DropdownMenu.Item
              key={accion}
              className={renglon}
              onSelect={() => (elegida.current = accion)}
            >
              <Icono aria-hidden className="size-4" /> {texto}
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-1 h-px bg-borde" />
          <DropdownMenu.Item className={renglon} onSelect={() => (elegida.current = 'salir')}>
            <LogOut aria-hidden className="size-4" /> Cerrar sesión
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
