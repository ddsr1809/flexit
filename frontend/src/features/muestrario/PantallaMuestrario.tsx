import { Ban, Copy, Pencil, Printer, Send, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Boton } from '@/components/ui/boton'
import { Cajon } from '@/components/ui/cajon'
import { Campo } from '@/components/ui/campo'
import { DialogoConfirmar } from '@/components/ui/dialogo-confirmar'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { Insignia } from '@/components/ui/insignia'
import { MenuAcciones, type AccionMenu } from '@/components/ui/menu-acciones'
import { PieAcciones } from '@/components/ui/pie-acciones'
import { Pestanas, type Pestana } from '@/components/ui/pestanas'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'

/**
 * Muestrario de las piezas de interfaz (I2) con todos sus estados. Solo existe en desarrollo
 * (`/muestrario` con `make front`, sin iniciar sesión); el build de producción no lo incluye.
 */
export function PantallaMuestrario() {
  const [ultima, setUltima] = useState('—')
  const avisar = (texto: string) => () => setUltima(texto)

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 p-4 md:p-8">
      <EncabezadoPagina
        migas={[{ texto: 'Desarrollo' }, { texto: 'Muestrario' }]}
        titulo="Muestrario de interfaz"
        descripcion="Las piezas de components/ui con sus estados. Solo se ve en desarrollo."
      />
      <p className="text-sm text-tenue" aria-live="polite">
        Última acción: <strong>{ultima}</strong>
      </p>

      <Seccion titulo="Boton">
        <div className="flex flex-wrap gap-2">
          <Boton>Principal</Boton>
          <Boton variante="secundario">Secundario</Boton>
          <Boton variante="fantasma">Fantasma</Boton>
          <Boton variante="peligro">Peligro</Boton>
          <Boton disabled>Apagado</Boton>
        </div>
      </Seccion>

      <Seccion titulo="EncabezadoPagina">
        <Tarjeta>
          <EncabezadoPagina
            migas={[
              { texto: 'Compras' },
              { texto: 'Requisiciones', to: '/muestrario' },
              { texto: 'REQ-2027-000042' },
            ]}
            titulo={
              <>
                Requisición <span className="font-mono">REQ-2027-000042</span>
              </>
            }
            estado={
              <>
                <Insignia>Por autorizar</Insignia>
                <Insignia>Urgente</Insignia>
              </>
            }
            descripcion="60-H6-UNO · COR · para el 12 de enero"
            accion={
              <Boton onClick={avisar('Autorizar y apartar')}>
                <Send aria-hidden className="size-4" /> Autorizar y apartar
              </Boton>
            }
            acciones={[
              { texto: 'Imprimir', icono: Printer, alElegir: avisar('Imprimir') },
              { texto: 'Rechazar', icono: Ban, peligro: true, alElegir: avisar('Rechazar') },
            ]}
          />
        </Tarjeta>
        <Tarjeta>
          <EncabezadoPagina
            titulo="Sin migas ni acciones"
            descripcion="Una pantalla de consulta."
          />
        </Tarjeta>
        <Tarjeta>
          <EncabezadoPagina
            titulo="Mientras corre una acción"
            accion={<Boton disabled>Guardando…</Boton>}
            acciones={[{ texto: 'Duplicar', alElegir: avisar('Duplicar') }]}
            ocupado
          />
        </Tarjeta>
      </Seccion>

      <Seccion titulo="MenuAcciones">
        <div className="flex flex-wrap gap-2">
          <MenuAcciones acciones={ACCIONES(avisar)} />
          <MenuAcciones
            texto="Solo normales"
            acciones={ACCIONES(avisar).filter((a) => !a.peligro)}
          />
          <MenuAcciones texto="Apagado" deshabilitado acciones={ACCIONES(avisar)} />
          <MenuAcciones texto="Sin acciones (no se dibuja)" acciones={[]} />
        </div>
      </Seccion>

      <Seccion titulo="Pestanas">
        <MuestraPestanas />
      </Seccion>

      <Seccion titulo="DialogoConfirmar">
        <MuestraDialogos alTerminar={setUltima} />
      </Seccion>

      <Seccion titulo="BarraFiltros">
        <MuestraFiltros />
      </Seccion>

      <Seccion titulo="Cajon">
        <MuestraCajon />
      </Seccion>

      <Seccion titulo="PieAcciones">
        <p className="text-sm text-tenue">
          La barra de abajo es un PieAcciones: se queda fija al hacer scroll.
        </p>
      </Seccion>

      <PieAcciones etiqueta="Acciones del muestrario" resumen="12 renglones · 3 lotes">
        <Boton variante="secundario" onClick={avisar('Guardar borrador')}>
          Guardar borrador
        </Boton>
        <Boton onClick={avisar('Guardar y enviar')}>Guardar y enviar</Boton>
      </PieAcciones>
    </main>
  )
}

const ACCIONES = (avisar: (t: string) => () => void): AccionMenu[] => [
  { texto: 'Corregir', icono: Pencil, alElegir: avisar('Corregir') },
  { texto: 'Duplicar', icono: Copy, alElegir: avisar('Duplicar') },
  {
    texto: 'Imprimir',
    icono: Printer,
    deshabilitada: true,
    ayuda: 'Llega en I5',
    alElegir: avisar('Imprimir'),
  },
  { texto: 'Cancelar', icono: Ban, peligro: true, alElegir: avisar('Cancelar') },
  { texto: 'Borrar', icono: Trash2, peligro: true, alElegir: avisar('Borrar') },
]

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-mono text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  )
}

type Vista = 'datos' | 'historial' | 'documentos'
const PESTANAS: Pestana<Vista>[] = [
  { valor: 'datos', texto: 'Datos' },
  { valor: 'historial', texto: 'Historial' },
  { valor: 'documentos', texto: 'Documentos' },
]

function MuestraPestanas() {
  const [vista, setVista] = useState<Vista>('datos')
  return (
    <Tarjeta>
      <Pestanas etiqueta="Ficha de ejemplo" pestanas={PESTANAS} valor={vista} alCambiar={setVista}>
        <p className="text-sm">
          Panel de <strong>{vista}</strong>. En una pantalla real la ruta guarda la pestaña en
          <code> ?vista=</code> (ver Reportes).
        </p>
      </Pestanas>
    </Tarjeta>
  )
}

type Caso = 'simple' | 'opcional' | 'obligatorio' | 'error'

function MuestraDialogos({ alTerminar }: { alTerminar: (texto: string) => void }) {
  const [caso, setCaso] = useState<Caso>()
  const [ocupado, setOcupado] = useState(false)
  const cerrar = () => setCaso(undefined)
  const confirmar = (motivo: string) => {
    if (caso === 'error') return
    setOcupado(true)
    setTimeout(() => {
      setOcupado(false)
      alTerminar(`Confirmado${motivo ? `: ${motivo}` : ''}`)
      cerrar()
    }, 600)
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Boton variante="secundario" onClick={() => setCaso('simple')}>
          Sin motivo
        </Boton>
        <Boton variante="secundario" onClick={() => setCaso('opcional')}>
          Motivo opcional
        </Boton>
        <Boton variante="secundario" onClick={() => setCaso('obligatorio')}>
          Motivo obligatorio
        </Boton>
        <Boton variante="secundario" onClick={() => setCaso('error')}>
          Con error
        </Boton>
      </div>
      <DialogoConfirmar
        abierto={!!caso}
        alCerrar={cerrar}
        titulo={caso === 'simple' ? 'Borrar el borrador' : 'Cancelar la requisición'}
        descripcion={caso === 'simple' ? 'No se puede deshacer.' : undefined}
        confirmar={caso === 'simple' ? 'Borrar' : 'Cancelar la requisición'}
        motivo={
          caso === 'opcional'
            ? { etiqueta: 'Nota' }
            : caso === 'obligatorio' || caso === 'error'
              ? { etiqueta: '¿Por qué se cancela?', obligatorio: true }
              : undefined
        }
        ocupado={ocupado}
        error={caso === 'error' && 'La requisición cambió; vuelve a abrirla.'}
        alConfirmar={confirmar}
      />
    </>
  )
}

function MuestraFiltros() {
  const [estado, setEstado] = useState('')
  const [folio, setFolio] = useState('')
  const activos = [estado, folio.trim()].filter(Boolean).length
  return (
    <BarraFiltros
      etiqueta="Filtros de ejemplo"
      activos={activos}
      alLimpiar={() => {
        setEstado('')
        setFolio('')
      }}
      resultado={activos ? '3 requisiciones' : '124 requisiciones'}
    >
      <Seleccion
        etiqueta="Estado"
        vacio="Todos"
        opciones={[
          { valor: 'borrador', texto: 'Borrador' },
          { valor: 'autorizada', texto: 'Autorizada' },
        ]}
        value={estado}
        onChange={(e) => setEstado(e.target.value)}
      />
      <Campo
        etiqueta="Folio"
        type="search"
        value={folio}
        onChange={(e) => setFolio(e.target.value)}
      />
    </BarraFiltros>
  )
}

function MuestraCajon() {
  const [lado, setLado] = useState<'derecha' | 'izquierda'>()
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Boton variante="secundario" onClick={() => setLado('derecha')}>
          Cajón a la derecha
        </Boton>
        <Boton variante="secundario" onClick={() => setLado('izquierda')}>
          Cajón a la izquierda (menú en tablet, I3)
        </Boton>
      </div>
      <Cajon
        abierto={!!lado}
        alCerrar={() => setLado(undefined)}
        lado={lado}
        titulo="Cajón de ejemplo"
        descripcion="Esc o «Cerrar» lo cierran; el foco regresa al botón."
        ancho={lado === 'izquierda' ? 'max-w-xs' : 'max-w-lg'}
      >
        <div className="flex flex-col gap-4">
          <Campo etiqueta="Un campo" />
          <Aviso tipo="exito">El contenido se desplaza si no cabe.</Aviso>
          <Boton onClick={() => setLado(undefined)}>Listo</Boton>
        </div>
      </Cajon>
    </>
  )
}
