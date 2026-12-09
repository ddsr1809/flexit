import { Link } from '@tanstack/react-router'
import { UserRound } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { cn } from '@/lib/clases'
import type { Sesion } from '@/sesion/sesion'
import type { Modulo } from '../menu'
import { BOTON_MODULO, ELEGIDO } from './estilos'
import type { AccionCuenta } from './MiCuenta'

// «Mi cuenta» lleva el menú de Radix: se descarga aparte, en cuanto se dibuja el marco, para que
// el JS inicial no crezca. Mientras llega se ve el mismo botón.
const MiCuenta = lazy(() => import('./MiCuenta').then((m) => ({ default: m.MiCuenta })))

/**
 * Columna angosta de módulos. Elegir un módulo abre su panel (no cambia de pantalla); Inicio sí
 * lleva al inicio. Los módulos de hitos siguientes se ven apagados. Al pie, «Mi cuenta».
 */
export function ColumnaModulos({
  modulos,
  abierto,
  actual,
  panelVisible,
  sesion,
  alElegir,
  alInicio,
  alCuenta,
}: {
  modulos: Modulo[]
  /** El módulo cuyo panel se ve (o se vería si no estuviera plegado). */
  abierto: string | null
  /** El módulo de la pantalla en que está la persona. */
  actual: string | null
  panelVisible: boolean
  sesion: Sesion
  alElegir: (id: string) => void
  alInicio?: () => void
  alCuenta: (accion: AccionCuenta) => void
}) {
  return (
    <div className="flex w-[92px] flex-none flex-col gap-0.5 overflow-y-auto bg-marca px-1 py-2 text-white">
      <nav aria-label="Módulos" className="flex flex-col gap-0.5">
        {modulos.map((m) => {
          const Icono = m.icono
          if (m.id === 'inicio')
            return (
              <Link
                key={m.id}
                to="/"
                onClick={alInicio}
                activeOptions={{ exact: true }}
                className={cn(BOTON_MODULO, 'data-[status=active]:bg-white/20')}
              >
                <Icono aria-hidden className="size-[22px]" />
                {m.texto}
              </Link>
            )
          if (m.hito)
            return (
              <span
                key={m.id}
                aria-disabled="true"
                title={`Llega en ${m.hito}`}
                className={cn(BOTON_MODULO, 'cursor-default text-white/40 hover:bg-transparent')}
              >
                <Icono aria-hidden className="size-[22px]" />
                {m.texto}
                <small className="text-[10px]">{m.hito}</small>
              </span>
            )
          const elegido = abierto === m.id && panelVisible
          return (
            <button
              key={m.id}
              type="button"
              aria-expanded={elegido}
              aria-controls={elegido ? 'panel-modulo' : undefined}
              aria-current={actual === m.id ? 'true' : undefined}
              onClick={() => alElegir(m.id)}
              className={cn(
                BOTON_MODULO,
                elegido && ELEGIDO,
                actual === m.id && !elegido && 'shadow-[inset_3px_0_0_var(--color-acento)]',
              )}
            >
              <Icono aria-hidden className="size-[22px]" />
              {m.texto}
            </button>
          )
        })}
      </nav>
      <div className="mt-auto pt-4">
        <Suspense
          fallback={
            <button type="button" disabled className={BOTON_MODULO}>
              <UserRound aria-hidden className="size-[22px]" />
              Mi cuenta
            </button>
          }
        >
          <MiCuenta sesion={sesion} alElegir={alCuenta} />
        </Suspense>
      </div>
    </div>
  )
}
