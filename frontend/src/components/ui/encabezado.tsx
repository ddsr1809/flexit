import type { ReactNode } from 'react'
import { MenuAcciones, type AccionMenu } from './menu-acciones'
import { Migas, type Miga } from './migas'

export type { Miga } from './migas'

/**
 * Encabezado de toda pantalla: migas, título, estado o descripción, y a la derecha
 * «Más acciones ▾» y la acción principal (una sola, el botón relleno).
 */
export function EncabezadoPagina({
  titulo,
  migas,
  estado,
  descripcion,
  accion,
  acciones = [],
  ocupado,
}: {
  titulo: ReactNode
  migas?: Miga[]
  /** Insignias de estado junto al título (Borrador, Urgente…). */
  estado?: ReactNode
  descripcion?: ReactNode
  /** La acción principal: un Boton o un Link con estilo de botón. */
  accion?: ReactNode
  /** Las secundarias; van en «Más acciones». */
  acciones?: AccionMenu[]
  /** Mientras corre una acción, el menú no se abre. */
  ocupado?: boolean
}) {
  return (
    <header className="flex flex-col gap-2">
      {migas && migas.length > 0 && <Migas migas={migas} />}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-semibold">{titulo}</h1>
          {estado && <div className="flex flex-wrap items-center gap-2">{estado}</div>}
          {descripcion && <div className="text-tenue">{descripcion}</div>}
        </div>
        {(accion || acciones.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <MenuAcciones acciones={acciones} deshabilitado={ocupado} />
            {accion}
          </div>
        )}
      </div>
    </header>
  )
}
