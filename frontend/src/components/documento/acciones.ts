import type { Destino } from '@/components/catalogo/navegacion'
import type { AccionMenu } from '@/components/ui/menu-acciones'

/**
 * Una acción de un documento (I5). El estado y el permiso los decide el backend (`acciones` de
 * cada documento); la pantalla solo dice el orden: la primera que se puede y no es peligrosa es la
 * principal, y las demás van en «Más acciones», las peligrosas al final.
 */
export interface OpcionDocumento extends Omit<AccionMenu, 'alElegir'> {
  /** Si el estado del documento y el permiso de quien lo ve la permiten. */
  puede: boolean
  /** Nunca es la principal (Corregir, Imprimir, Ver el conteo…). */
  soloMenu?: boolean
  /** Lleva a otra pantalla: como principal se dibuja como enlace. */
  a?: Destino
  alElegir?: () => void
}

/** La acción principal (si hay una) y las que van en «Más acciones». */
export function repartirAcciones(opciones: OpcionDocumento[]) {
  const disponibles = opciones.filter((o) => o.puede)
  const principal = disponibles.find((o) => !o.peligro && !o.soloMenu)
  return { principal, resto: disponibles.filter((o) => o !== principal) }
}
