/**
 * Pantallas recientes (I6): las últimas que abrió la persona en este navegador, para volver con un
 * clic desde el Inicio. Se guardan por usuario, porque la tablet del almacén la usan varios. Solo
 * llevan el nombre de la pantalla (o el folio de la ficha) y su dirección, nada del contenido. Si el
 * navegador no deja guardar, simplemente no hay recientes.
 */
export interface Reciente {
  /** Dirección completa, con sus filtros (`/movimientos?estado=autorizado`). */
  href: string
  texto: string
  /** Dónde vive: «Compras › Requisiciones». */
  contexto: string
}

export const MAXIMO_RECIENTES = 6

const clave = (usuarioId: number) => `flexit.recientes.${usuarioId}`

export function leerRecientes(usuarioId: number): Reciente[] {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(clave(usuarioId)) ?? '[]')
    if (!Array.isArray(guardado)) return []
    return guardado.filter(
      (r): r is Reciente =>
        typeof r === 'object' &&
        r !== null &&
        typeof (r as Reciente).href === 'string' &&
        (r as Reciente).href.startsWith('/') &&
        typeof (r as Reciente).texto === 'string' &&
        typeof (r as Reciente).contexto === 'string',
    )
  } catch {
    return []
  }
}

const sinBusqueda = (href: string) => href.split(/[?#]/)[0]

/**
 * La pantalla va al principio; si ya estaba (misma ruta, aunque con otros filtros), se mueve y
 * toma la dirección y el texto nuevos (el folio llega después de cargar la ficha). Se guardan a lo
 * más `MAXIMO_RECIENTES`.
 */
export function agregarReciente(lista: Reciente[], nuevo: Reciente): Reciente[] {
  const ruta = sinBusqueda(nuevo.href)
  return [nuevo, ...lista.filter((r) => sinBusqueda(r.href) !== ruta)].slice(0, MAXIMO_RECIENTES)
}

export function guardarReciente(usuarioId: number, nuevo: Reciente) {
  try {
    const lista = agregarReciente(leerRecientes(usuarioId), nuevo)
    localStorage.setItem(clave(usuarioId), JSON.stringify(lista))
  } catch {
    // Sin almacenamiento no hay recientes; todo lo demás funciona igual.
  }
}
