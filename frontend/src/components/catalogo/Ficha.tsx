import type { UseQueryResult } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { mensajeDe } from '@/api/errores'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Aviso } from '@/components/ui/aviso'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import type { AccionMenu } from '@/components/ui/menu-acciones'
import { Pestanas, type Pestana } from '@/components/ui/pestanas'
import { Tarjeta } from '@/components/ui/tarjeta'
import { useAvisoDeLlegada, usePestanaEnUrl, type Destino } from './navegacion'

/**
 * Ficha de un registro de catálogo (I4): el nombre (que también va en las migas), su estado, la
 * acción principal («Editar») y las demás en «Más acciones», y abajo las pestañas: Datos, las
 * relacionadas e Historial. La pestaña abierta queda en la dirección (`?pestana=`).
 */
export function Ficha<T extends string>({
  titulo,
  nombre,
  estado,
  descripcion,
  accion,
  acciones,
  ocupado,
  pestanas,
  etiqueta,
  children,
}: {
  titulo: ReactNode
  /** Cómo se nombra en las migas (folio, clave o nombre). */
  nombre: string
  estado?: ReactNode
  descripcion?: ReactNode
  accion?: ReactNode
  acciones?: AccionMenu[]
  ocupado?: boolean
  pestanas: Pestana<T>[]
  /** Nombre de las pestañas para lectores de pantalla («Ficha del empleado»). */
  etiqueta: string
  /** El contenido de la pestaña abierta. */
  children: (pestana: T) => ReactNode
}) {
  useNombreFicha(nombre)
  const aviso = useAvisoDeLlegada()
  const [pestana, cambiar] = usePestanaEnUrl(pestanas.map((p) => p.valor))

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo={titulo}
        estado={estado}
        descripcion={descripcion}
        accion={accion}
        acciones={acciones}
        ocupado={ocupado}
      />
      {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      <Pestanas etiqueta={etiqueta} pestanas={pestanas} valor={pestana} alCambiar={cambiar}>
        {children(pestana)}
      </Pestanas>
    </div>
  )
}

/** La tarjeta de una pestaña. */
export function PanelPestana({
  children,
  sinMargen,
}: {
  children: ReactNode
  sinMargen?: boolean
}) {
  return <Tarjeta className={sinMargen ? 'p-0' : undefined}>{children}</Tarjeta>
}

/**
 * Mientras se carga el registro, o si no existe o no está al alcance, en lugar de la ficha. Con el
 * registro, dibuja `children`.
 */
export function ConRegistro<D>({
  consulta,
  registro,
  volver,
  textoVolver,
  noEncontrado = 'No existe ese registro o no lo puedes ver.',
  children,
}: {
  consulta: Pick<UseQueryResult<unknown>, 'isPending' | 'isError' | 'error'>
  /** El registro ya encontrado (puede salir de una lista). */
  registro: D | undefined
  volver: Destino
  textoVolver: string
  noEncontrado?: string
  children: (registro: D) => ReactNode
}) {
  if (consulta.isPending) return <p className="text-tenue">Cargando…</p>
  if (consulta.isError || registro === undefined) {
    return (
      <div className="flex max-w-3xl flex-col gap-4">
        <Aviso>{consulta.isError ? mensajeDe(consulta.error) : noEncontrado}</Aviso>
        <Link {...volver} className="text-marca underline">
          {textoVolver}
        </Link>
      </div>
    )
  }
  return <>{children(registro)}</>
}
