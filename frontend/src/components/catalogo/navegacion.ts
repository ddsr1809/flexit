import { useNavigate, useRouterState, useSearch, type LinkProps } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

/**
 * Navegación entre las cuatro pantallas de un catálogo (I4): buscar, alta, ficha y editar. Las
 * rutas viven en `rutas.tsx`; aquí, lo que comparten las pantallas.
 */

declare module '@tanstack/history' {
  interface HistoryState {
    /** Lo que se acaba de guardar («Alta guardada.»): lo muestra la pantalla a la que se llega. */
    aviso?: string
  }
}

/** El aviso con que se llegó a esta pantalla (después de un alta o un cambio). */
export const useAvisoDeLlegada = () =>
  useRouterState({ select: (estado) => estado.location.state.aviso })

/** `?pestana=` de una ficha: la dirección se comparte y se recarga en la misma pestaña. */
export const conPestana = (busqueda: Record<string, unknown>): { pestana?: string } => ({
  pestana: typeof busqueda.pestana === 'string' ? busqueda.pestana : undefined,
})

/**
 * La pestaña abierta de una ficha, de `?pestana=`; sin ella (o si no está entre las disponibles),
 * la predeterminada (la primera, o la que toca según el estado de un documento: I5). Cambiar de
 * pestaña no llena el historial de «Atrás».
 */
export function usePestanaEnUrl<T extends string>(
  disponibles: readonly T[],
  predeterminada: T | undefined = disponibles[0],
) {
  const { pestana } = useSearch({ strict: false }) as { pestana?: string }
  const navegar = useNavigate()
  const inicial = disponibles.find((p) => p === predeterminada) ?? disponibles[0]
  const actual = (disponibles.find((p) => p === pestana) ?? inicial) as T
  const cambiar = (siguiente: T) =>
    void navegar({
      to: '.',
      search: ((anterior: Record<string, unknown>) => ({
        ...anterior,
        pestana: siguiente === inicial ? undefined : siguiente,
      })) as never,
      replace: true,
    })
  return [actual, cambiar] as const
}

/** Cambia los filtros de una búsqueda en la dirección (sin llenar el historial de «Atrás»). */
export function useFiltrosEnUrl<F extends object>() {
  const navegar = useNavigate()
  return (cambios: Partial<F>) =>
    void navegar({
      to: '.',
      search: ((anterior: Record<string, unknown>) => {
        const siguiente: Record<string, unknown> = { ...anterior, ...cambios }
        for (const [clave, valor] of Object.entries(siguiente)) {
          if (valor === undefined || valor === '' || valor === false) delete siguiente[clave]
        }
        return siguiente
      }) as never,
      replace: true,
    })
}

/**
 * Un filtro de texto que vive en la dirección (`?q=`): el campo responde al teclear y la dirección
 * (y con ella la consulta) cambia 250 ms después de la última tecla. Si la dirección cambia por
 * fuera («Quitar filtros», «Atrás»), el campo la sigue.
 */
export function useTextoEnUrl(valorUrl: string | undefined, alCambiar: (valor?: string) => void) {
  const [texto, setTexto] = useState(valorUrl ?? '')
  const [ultimo, setUltimo] = useState(valorUrl)
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined)
  if (valorUrl !== ultimo) {
    setUltimo(valorUrl)
    if ((texto.trim() || undefined) !== valorUrl) setTexto(valorUrl ?? '')
  }
  useEffect(() => () => clearTimeout(temporizador.current), [])
  const escribir = (nuevo: string) => {
    setTexto(nuevo)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => alCambiar(nuevo.trim() || undefined), 250)
  }
  return [texto, escribir] as const
}

/** A dónde lleva un enlace o una navegación: ruta, parámetros y búsqueda. */
export type Destino = Pick<LinkProps, 'to' | 'params' | 'search'>

/** Un `Destino` para una ruta que se arma como texto (`/catalogos/$tipo/$id`). */
export const a = (to: string, params?: Record<string, string>, search?: Record<string, unknown>) =>
  ({ to, params, search }) as unknown as Destino

/** Texto de un parámetro de búsqueda, o nada. */
export const textoDeBusqueda = (valor: unknown) =>
  typeof valor === 'string' && valor.trim() ? valor : undefined

/** Número positivo de un parámetro de búsqueda, o nada. */
export const numeroDeBusqueda = (valor: unknown) => {
  const n = Number(valor)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

/** Una de las claves de `opciones` (`?estado=autorizada`), o nada si no es ninguna. */
export const opcionDeBusqueda = (valor: unknown, opciones: Record<string, unknown>) =>
  typeof valor === 'string' && Object.hasOwn(opciones, valor) ? valor : undefined

/** `true` de un parámetro de búsqueda (`?revisar=true`), o nada. */
export const siDeBusqueda = (valor: unknown) =>
  valor === true || valor === 'true' ? true : undefined
