/** Algo que se encuentra con Ctrl+K: una pantalla o una acción de «Mi cuenta». */
export interface Opcion {
  id: string
  texto: string
  /** Dónde vive: «Compras › Requisiciones». */
  contexto: string
  claves?: string[]
  alElegir: () => void
}

/** Sin acentos ni mayúsculas: «cotizacion» encuentra «Cotización». */
export const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Las opciones que tienen todas las palabras buscadas, en el nombre, el módulo o sus claves. Van
 * primero las que lo tienen en el nombre. Sin texto, todas en el orden del menú.
 */
export function filtrar(opciones: Opcion[], texto: string): Opcion[] {
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean)
  if (palabras.length === 0) return opciones
  const enNombre: Opcion[] = []
  const enLoDemas: Opcion[] = []
  for (const o of opciones) {
    const nombre = normalizar(o.texto)
    const todo = normalizar([o.texto, o.contexto, ...(o.claves ?? [])].join(' '))
    if (!palabras.every((p) => todo.includes(p))) continue
    ;(palabras.every((p) => nombre.includes(p)) ? enNombre : enLoDemas).push(o)
  }
  return [...enNombre, ...enLoDemas]
}
