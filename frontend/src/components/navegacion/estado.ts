import { useCallback, useState } from 'react'

/**
 * Lo que el menú recuerda en este navegador: si el panel está plegado, qué secciones se plegaron
 * o se abrieron a mano y el último módulo abierto. No es de la cuenta: en otra computadora empieza
 * de cero. Si el navegador no deja guardar (modo privado, almacenamiento lleno), solo no se
 * recuerda.
 */
export interface EstadoNavegacion {
  plegado: boolean
  /** Por sección (`modulo/Sección`): `true` plegada, `false` abierta; sin valor, la de fábrica. */
  secciones: Record<string, boolean>
}

export const CLAVE_NAVEGACION = 'flexit.navegacion'
export const CLAVE_MODULO = 'flexit.navegacion.modulo'

function leer(clave: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? 'null')
  } catch {
    return null
  }
}

function escribir(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    // Sin almacenamiento el menú funciona igual; solo no se recuerda.
  }
}

export function leerNavegacion(): EstadoNavegacion {
  const g = leer(CLAVE_NAVEGACION) as Partial<EstadoNavegacion> | null
  return {
    plegado: g?.plegado === true,
    secciones: g?.secciones && typeof g.secciones === 'object' ? g.secciones : {},
  }
}

/** El último módulo abierto, para que Inicio muestre el panel con que se trabajaba. */
export const leerModulo = (): string | null => {
  const m = leer(CLAVE_MODULO)
  return typeof m === 'string' ? m : null
}

export const guardarModulo = (modulo: string) => escribir(CLAVE_MODULO, modulo)

/** Panel plegado y secciones; cada cambio se guarda en el momento. */
export function useEstadoNavegacion() {
  const [estado, setEstado] = useState(leerNavegacion)
  const cambiar = useCallback((cambio: (e: EstadoNavegacion) => EstadoNavegacion) => {
    setEstado((anterior) => {
      const nuevo = cambio(anterior)
      escribir(CLAVE_NAVEGACION, nuevo)
      return nuevo
    })
  }, [])
  return [estado, cambiar] as const
}
