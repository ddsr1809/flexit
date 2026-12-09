import { Link } from '@tanstack/react-router'
import { ChevronDown, ChevronsLeft } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { cn } from '@/lib/clases'
import {
  destino,
  esApagado,
  esSeccion,
  type Apagado,
  type Modulo,
  type Pantalla,
  type Ubicacion,
} from '../menu'

/**
 * Panel con las pantallas del módulo abierto: enlaces sueltos, secciones que se pliegan y lo que
 * llega en hitos siguientes, apagado.
 */
export function PanelModulo({
  modulo,
  ubicacion,
  seccionesPlegadas,
  alPlegarSeccion,
  alPlegar,
  alNavegar,
}: {
  modulo: Modulo
  ubicacion: Ubicacion | null
  /** Por sección: si está plegada. */
  seccionesPlegadas: (clave: string, deFabrica: boolean) => boolean
  alPlegarSeccion: (clave: string, plegada: boolean) => void
  /** Sin esto no se dibuja el botón de plegar (en el cajón no se pliega). */
  alPlegar?: () => void
  alNavegar?: () => void
}) {
  const enlace = (p: Pantalla, hijo = false) => {
    const actual = ubicacion?.pantalla === p
    return (
      <Link
        key={`${p.to}-${p.texto}`}
        {...destino(p)}
        onClick={alNavegar}
        aria-current={actual ? (ubicacion.enFicha ? 'true' : 'page') : undefined}
        className={cn(
          'flex min-h-10 items-center rounded-md px-3 text-sm text-texto hover:bg-fondo pointer-coarse:min-h-12',
          'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-marca',
          hijo && 'pl-5',
          actual && 'bg-marca/10 font-semibold text-marca hover:bg-marca/10',
        )}
      >
        {p.texto}
      </Link>
    )
  }

  return (
    <nav
      id="panel-modulo"
      aria-label={`Pantallas de ${modulo.texto}`}
      className="flex w-64 flex-none flex-col overflow-y-auto border-r border-borde bg-white"
    >
      <div className="flex items-center justify-between gap-2 py-2 pr-2 pl-4">
        <p className="font-semibold">{modulo.texto}</p>
        {alPlegar && (
          <Boton
            variante="fantasma"
            className="px-2"
            aria-label="Plegar panel"
            title="Plegar panel"
            onClick={alPlegar}
          >
            <ChevronsLeft aria-hidden className="size-4" />
          </Boton>
        )}
      </div>
      <ul className="flex flex-col gap-1 px-2 pb-4">
        {modulo.elementos.map((e) => {
          if (esApagado(e)) return <li key={e.texto}>{apagado(e)}</li>
          if (!esSeccion(e)) return <li key={e.texto}>{enlace(e)}</li>
          const clave = `${modulo.id}/${e.texto}`
          // La sección de la pantalla abierta nunca se queda plegada.
          const contieneActual = e.pantallas.some((p) => p === ubicacion?.pantalla)
          const plegada = !contieneActual && seccionesPlegadas(clave, !!e.plegada)
          const id = `seccion-${clave.replace(/[^\w]+/g, '-')}`
          return (
            <li key={e.texto} className="mt-1">
              <button
                type="button"
                aria-expanded={!plegada}
                aria-controls={id}
                onClick={() => alPlegarSeccion(clave, !plegada)}
                className="flex min-h-9 w-full items-center justify-between rounded-md px-3 text-xs font-semibold tracking-wide text-tenue uppercase hover:bg-fondo focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-marca"
              >
                {e.texto}
                <ChevronDown
                  aria-hidden
                  className={cn('size-4 transition-transform', plegada && '-rotate-90')}
                />
              </button>
              <ul id={id} hidden={plegada} className="flex flex-col gap-1">
                {e.pantallas.map((p) => (
                  <li key={`${p.to}-${p.texto}`}>{enlace(p, true)}</li>
                ))}
              </ul>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function apagado(e: Apagado) {
  return (
    <span
      aria-disabled="true"
      title={`Llega en ${e.hito}`}
      className="flex min-h-10 items-center justify-between gap-2 rounded-md px-3 text-sm text-tenue/60"
    >
      {e.texto} <small className="text-xs">{e.hito}</small>
    </span>
  )
}
