import { formatearMoneda } from '@/lib/formato'
import { numero } from '@/lib/valores'

/** Lo que el resumen necesita de un renglón capturado (todo en texto, como en el formulario). */
export interface RenglonResumen {
  materialId?: number
  lineaOrigenId?: number
  elegido: boolean
  cantidad: string
  precio: string
  descuento: string
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/**
 * El resumen de la barra fija de la captura (I5): cuántos renglones van y, en una recepción con
 * precios, el importe sin IVA (cantidad × precio − descuento, como lo calcula el backend; el flete
 * va aparte).
 */
export function resumenCaptura(
  tipo: string,
  renglones: RenglonResumen[],
  conOrigen: boolean,
): string {
  const van = renglones.filter((r) =>
    conOrigen ? r.elegido && r.lineaOrigenId !== undefined : r.materialId !== undefined,
  )
  const partes = [plural(van.length, 'renglón', 'renglones')]
  if (tipo === 'entrada') {
    let importe = 0
    let conPrecio = 0
    for (const r of van) {
      const cantidad = numero(r.cantidad)
      const precio = numero(r.precio)
      if (cantidad === undefined || precio === undefined) continue
      if (Number.isNaN(cantidad) || Number.isNaN(precio)) continue
      const descuento = numero(r.descuento)
      importe +=
        cantidad * precio - (descuento !== undefined && !Number.isNaN(descuento) ? descuento : 0)
      conPrecio++
    }
    if (conPrecio > 0) partes.push(`importe sin IVA ${formatearMoneda(importe)}`)
  }
  return partes.join(' · ')
}
