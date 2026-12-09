import { useNavigate } from '@tanstack/react-router'
import { Printer } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { mensajeDe } from '@/api/errores'
import { useAvisoDeLlegada } from '@/components/catalogo/navegacion'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Aviso } from '@/components/ui/aviso'
import { Boton } from '@/components/ui/boton'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import type { AccionMenu } from '@/components/ui/menu-acciones'
import { Pestanas, type Pestana } from '@/components/ui/pestanas'
import { repartirAcciones, type OpcionDocumento } from './acciones'

/**
 * Un documento con folio y estado (I5): requisición, pedido, vale o recepción, conteo, apertura,
 * carga de migración. Arriba el folio, el estado y solo la acción que toca ahora; lo demás en «Más
 * acciones» (lo peligroso al final y con confirmación). Abajo las pestañas: Renglones, lo surtido o
 * recibido, Historial. La pestaña la guarda la ruta en `?pestana=` (`usePestanaEnUrl`).
 */
export function Documento<T extends string>({
  tipo,
  folio,
  estado,
  descripcion,
  opciones,
  imprimible,
  ocupado,
  error,
  avisos,
  etiqueta,
  pestanas,
  pestana,
  alCambiar,
  children,
}: {
  /** «Requisición», «Vale de salida», «Apertura»… */
  tipo: string
  /** Va en el título y en las migas. */
  folio: string
  /** Insignias junto al título: el estado, «Urgente»… */
  estado?: ReactNode
  descripcion?: ReactNode
  opciones: OpcionDocumento[]
  /** Agrega «Imprimir» a «Más acciones»: imprime la primera pestaña (los renglones). */
  imprimible?: boolean
  /** Mientras corre una acción: la principal y el menú no responden. */
  ocupado?: boolean
  /** El error de la última acción. */
  error?: unknown
  /** Lo que se ve entre el encabezado y las pestañas: rechazos, formularios de surtir o recibir. */
  avisos?: ReactNode
  /** Nombre de las pestañas para lectores de pantalla («Requisición REQ-…»). */
  etiqueta: string
  pestanas: Pestana<T>[]
  pestana: T
  alCambiar: (pestana: T) => void
  children: ReactNode
}) {
  useNombreFicha(folio)
  const llegada = useAvisoDeLlegada()
  const navegar = useNavigate()
  const primera = pestanas[0]?.valor
  // Cada «Imprimir» sube el contador; el efecto imprime una vez por cada uno, ya en la primera
  // pestaña (si había otra abierta, se cambia y se imprime ya dibujada).
  const [impresiones, setImpresiones] = useState(0)
  const impresas = useRef(0)
  useEffect(() => {
    if (impresiones === impresas.current || pestana !== primera) return
    impresas.current = impresiones
    window.print()
  }, [impresiones, pestana, primera])

  const todas: OpcionDocumento[] = imprimible
    ? [
        ...opciones,
        {
          texto: 'Imprimir',
          icono: Printer,
          puede: true,
          soloMenu: true,
          alElegir: () => {
            if (primera !== undefined && pestana !== primera) alCambiar(primera)
            setImpresiones((n) => n + 1)
          },
        },
      ]
    : opciones
  const { principal, resto } = repartirAcciones(todas)
  const elegir = (o: OpcionDocumento) => () => {
    if (o.alElegir) o.alElegir()
    else if (o.a) void navegar(o.a)
  }
  const menu: AccionMenu[] = resto.map((o) => ({
    texto: o.texto,
    icono: o.icono,
    peligro: o.peligro,
    deshabilitada: o.deshabilitada,
    ayuda: o.ayuda,
    alElegir: elegir(o),
  }))

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo={
          <>
            {tipo} <span className="font-mono">{folio}</span>
          </>
        }
        estado={estado}
        descripcion={descripcion}
        accion={
          principal && <AccionPrincipal opcion={principal} ocupado={ocupado} elegir={elegir} />
        }
        acciones={menu}
        ocupado={ocupado}
      />
      {llegada && <Aviso tipo="exito">{llegada}</Aviso>}
      {error ? <Aviso>{mensajeDe(error)}</Aviso> : null}
      {avisos}
      <Pestanas etiqueta={etiqueta} pestanas={pestanas} valor={pestana} alCambiar={alCambiar}>
        {children}
      </Pestanas>
    </div>
  )
}

function AccionPrincipal({
  opcion,
  ocupado,
  elegir,
}: {
  opcion: OpcionDocumento
  ocupado?: boolean
  elegir: (o: OpcionDocumento) => () => void
}) {
  const Icono = opcion.icono
  const contenido = (
    <>
      {Icono && <Icono aria-hidden className="size-4" />} {opcion.texto}
    </>
  )
  if (opcion.a && !opcion.alElegir) return <EnlaceBoton {...opcion.a}>{contenido}</EnlaceBoton>
  return (
    <Boton disabled={ocupado || opcion.deshabilitada} title={opcion.ayuda} onClick={elegir(opcion)}>
      {contenido}
    </Boton>
  )
}
