import type { Pantalla, Ubicacion } from '../menu'

/**
 * Atajos de teclado del marco (I6), además de Ctrl+K:
 *
 * - `N`: nuevo. Desde una búsqueda lleva al alta de su sección («Buscar requisiciones» → «Nueva
 *   requisición»); donde no hay una, abre Ctrl+K con lo que se puede dar de alta.
 * - `/`: buscar. Pone el cursor en el primer campo de búsqueda de la pantalla; si no hay, abre
 *   Ctrl+K.
 * - `?`: la lista de atajos.
 * - `Esc` cierra el diálogo, el cajón o el menú abierto (lo hacen las piezas de Radix).
 *
 * Solo cuentan cuando no se está escribiendo (en un campo, un área o una selección) y no hay un
 * diálogo o un menú abierto, para no robarle una letra a nadie.
 */
export type Atajo = 'nuevo' | 'buscar' | 'ayuda'

export const ATAJOS: { teclas: string[]; texto: string }[] = [
  { teclas: ['Ctrl', 'K'], texto: 'Buscar pantallas y acciones' },
  { teclas: ['N'], texto: 'Nuevo: el alta de la búsqueda en que estás, o la lista de altas' },
  { teclas: ['/'], texto: 'Ir al campo de búsqueda de la pantalla' },
  { teclas: ['Esc'], texto: 'Cerrar el diálogo, el cajón o el menú abierto' },
  { teclas: ['?'], texto: 'Ver estos atajos' },
]

/** Lo que espera `atajoDe` de un evento de teclado. */
export interface Tecla {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  defaultPrevented?: boolean
  target: EventTarget | null
}

/** Si el elemento recibe texto: ahí las letras son letras, no atajos. */
export function esEditable(elemento: EventTarget | null): boolean {
  if (!(elemento instanceof HTMLElement)) return false
  if (elemento.isContentEditable) return true
  if (elemento instanceof HTMLTextAreaElement || elemento instanceof HTMLSelectElement) return true
  if (elemento instanceof HTMLInputElement) {
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(
      elemento.type,
    )
  }
  return elemento.getAttribute('role') === 'combobox' || elemento.getAttribute('role') === 'textbox'
}

/** Hay un diálogo, cajón o menú abierto: sus teclas son suyas. */
export const hayCapaAbierta = (documento: Document = document) =>
  documento.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]') !== null

/** El atajo de una tecla, o `null` si no es atajo aquí. */
export function atajoDe(e: Tecla, documento: Document = document): Atajo | null {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return null
  if (esEditable(e.target) || hayCapaAbierta(documento)) return null
  if (e.key === 'n' || e.key === 'N') return 'nuevo'
  if (e.key === '/') return 'buscar'
  if (e.key === '?') return 'ayuda'
  return null
}

/**
 * A dónde lleva N: el alta de la sección de la búsqueda en que está la persona (ya recortada a sus
 * permisos). En una ficha, en el alta misma o fuera del menú, a ningún lado.
 */
export function altaDeLaSeccion(ubicacion: Ubicacion | null): Pantalla | null {
  if (!ubicacion || ubicacion.enFicha || ubicacion.pantalla.nuevo) return null
  return ubicacion.seccion?.pantallas.find((p) => p.nuevo) ?? null
}

/** El primer campo de búsqueda de la pantalla (los filtros de una búsqueda). */
export const campoDeBusqueda = (raiz: ParentNode) =>
  raiz.querySelector<HTMLElement>(
    '[role="search"] input:not([type="checkbox"]):not([disabled]), input[type="search"]:not([disabled])',
  )
