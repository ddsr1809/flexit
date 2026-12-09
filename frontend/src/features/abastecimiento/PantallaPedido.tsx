import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Ban, CircleSlash, PackagePlus, Pencil, Send } from 'lucide-react'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { exigir, mensajeDe } from '@/api/errores'
import { PanelPestana } from '@/components/catalogo/Ficha'
import { usePestanaEnUrl } from '@/components/catalogo/navegacion'
import type { OpcionDocumento } from '@/components/documento/acciones'
import { useConfirmar, type Confirmacion } from '@/components/documento/confirmar'
import { Documento } from '@/components/documento/Documento'
import { HistorialDocumento } from '@/components/documento/HistorialDocumento'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { Tarjeta } from '@/components/ui/tarjeta'
import { siCoincide } from '@/features/estructura/consultas'
import { formatearDia, hoy } from '@/features/inventario/consultas'
import { TonoEstado } from '@/features/inventario/PantallaMovimientos'
import { formatearFecha, formatearMoneda, formatearNumero } from '@/lib/formato'
import { numero } from '@/lib/valores'
import { pendienteEnCaptura } from './calculos'
import { Avance, Dato, EstadoPedido } from './Comunes'
import {
  consultasAbastecimiento,
  ESTADOS_PEDIDO,
  type DatosPedido,
  type Pedido,
  type ResultadoRecepcion,
} from './consultas'
import { EditorPedido } from './EditorPedido'

type Vista = 'renglones' | 'recibido' | 'historial'
type Terminar = 'cerrar' | 'cancelar'

const CONFIRMAR: Record<Terminar, Confirmacion> = {
  cerrar: {
    titulo: 'Cerrar el pedido con lo recibido',
    descripcion: 'Lo que no llegó vuelve a «Falta comprar».',
    boton: 'Cerrar el pedido',
    motivo: '¿Por qué se cierra?',
  },
  cancelar: {
    titulo: 'Cancelar el pedido',
    boton: 'Cancelar el pedido',
    motivo: '¿Por qué se cancela?',
  },
}

/** Un pedido con lo recibido, lo que cubre de cada requisición y sus recepciones. */
export function PantallaPedido({ id }: { id: number }) {
  const cliente = useQueryClient()
  const consulta = useQuery(consultasAbastecimiento.pedido(id))
  const [recibiendo, setRecibiendo] = useState(false)
  const [recibido, setRecibido] = useState<ResultadoRecepcion>()
  const [pestana, setPestana] = usePestanaEnUrl<Vista>(['renglones', 'recibido', 'historial'])

  const despues = (p: Pedido) => {
    cliente.setQueryData(consultasAbastecimiento.pedido(id).queryKey, p)
    void cliente.invalidateQueries({ queryKey: ['pedidos'] })
    void cliente.invalidateQueries({ queryKey: ['faltantes'] })
    void cliente.invalidateQueries({ queryKey: ['requisiciones'] })
    void cliente.invalidateQueries({ queryKey: ['historial', 'pedidos', id] })
  }
  const enviar = useMutation({
    mutationFn: async () =>
      exigir(await api.POST('/api/v1/pedidos/{id}/enviar', { params: { path: { id } } })),
    onSuccess: despues,
  })
  const confirmar = useConfirmar({
    confirmaciones: CONFIRMAR,
    ejecutar: async (que: Terminar, motivo: string) =>
      exigir(
        await api.POST(`/api/v1/pedidos/{id}/${que}`, {
          params: { path: { id } },
          body: { motivo },
        }),
      ),
    alTerminar: despues,
  })

  if (consulta.isError) return <Aviso>{mensajeDe(consulta.error)}</Aviso>
  const p = consulta.data
  if (!p) return <p className="text-tenue">Cargando…</p>

  const opciones: OpcionDocumento[] = [
    {
      texto: 'Marcar enviado',
      icono: Send,
      puede: p.acciones.enviar,
      alElegir: () => enviar.mutate(),
    },
    {
      texto: 'Recibir',
      icono: PackagePlus,
      puede: p.acciones.recibir,
      alElegir: () => {
        setRecibido(undefined)
        setRecibiendo(true)
      },
    },
    {
      texto: 'Corregir',
      icono: Pencil,
      puede: p.acciones.editar,
      soloMenu: true,
      a: { to: '/pedidos/$id/editar', params: { id: String(p.id) } },
    },
    {
      texto: 'Cerrar con lo recibido',
      icono: CircleSlash,
      peligro: true,
      puede: p.acciones.cerrar,
      alElegir: () => confirmar.abrir('cerrar'),
    },
    {
      texto: 'Cancelar',
      icono: Ban,
      peligro: true,
      puede: p.acciones.cancelar,
      alElegir: () => confirmar.abrir('cancelar'),
    },
  ]

  return (
    <Documento
      tipo="Pedido"
      folio={p.folio}
      estado={<EstadoPedido estado={p.estado} />}
      descripcion={
        <>
          {p.proveedor} · llega a {p.almacen}
          {p.fechaEntrega && ` · entrega ${formatearDia(p.fechaEntrega)}`}
        </>
      }
      opciones={opciones}
      imprimible
      ocupado={enviar.isPending || confirmar.ocupado}
      error={enviar.error}
      etiqueta={`Pedido ${p.folio}`}
      pestanas={[
        { valor: 'renglones', texto: `Renglones (${p.renglones.length})` },
        { valor: 'recibido', texto: `Recibido (${p.recepciones.length})` },
        { valor: 'historial', texto: 'Historial' },
      ]}
      pestana={pestana}
      alCambiar={setPestana}
      avisos={
        <>
          {confirmar.dialogo}
          {recibido && (
            <Aviso tipo="exito">
              Se registró la recepción{' '}
              <Link
                to="/movimientos/$id"
                params={{ id: String(recibido.movimientoId) }}
                className="font-mono underline"
              >
                {recibido.folio}
              </Link>
              .
              {recibido.apartados.length > 0 &&
                ` Quedó apartado: ${recibido.apartados
                  .map(
                    (a) =>
                      `${formatearNumero(a.cantidad)} ${a.material} para ${a.folio} ${a.unidadObra}`,
                  )
                  .join('; ')}.`}
            </Aviso>
          )}
          {recibiendo && (
            <FormularioRecepcion
              pedido={p}
              alTerminar={(resultado) => {
                setRecibiendo(false)
                setRecibido(resultado)
                despues(resultado.pedido)
                void cliente.invalidateQueries({ queryKey: ['movimientos'] })
                void cliente.invalidateQueries({ queryKey: ['existencias'] })
              }}
              alCancelar={() => setRecibiendo(false)}
            />
          )}
          <Tarjeta>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <Dato titulo="Capturó" valor={`${p.capturo} · ${formatearFecha(p.creado)}`} />
              <Dato
                titulo="Envió"
                valor={
                  p.envio
                    ? `${p.envio}${p.enviadoEn ? ` · ${formatearFecha(p.enviadoEn)}` : ''}`
                    : null
                }
              />
              <Dato
                titulo="Subtotal"
                valor={p.subtotal == null ? null : formatearMoneda(p.subtotal)}
              />
              <Dato titulo="IVA" valor={p.iva == null ? null : formatearMoneda(p.iva)} />
              <Dato titulo="Total" valor={p.total == null ? null : formatearMoneda(p.total)} />
              <Dato titulo="Cierre" valor={p.motivoCierre} />
              <Dato titulo="Observaciones" valor={p.observaciones} />
              <div>
                <dt className="text-tenue">Recibido</dt>
                <dd>
                  <Avance valor={p.avance} />
                </dd>
              </div>
            </dl>
          </Tarjeta>
        </>
      }
    >
      {pestana === 'renglones' && <Renglones pedido={p} />}
      {pestana === 'recibido' && <Recepciones pedido={p} />}
      {pestana === 'historial' && (
        <PanelPestana>
          <HistorialDocumento entidad="pedidos" id={p.id} valores={{ estado: ESTADOS_PEDIDO }} />
        </PanelPestana>
      )}
    </Documento>
  )
}

/** Corregir un pedido en borrador o enviado sin recibir, en su propia ruta. */
export function PantallaEditarPedido({ id }: { id: number }) {
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const consulta = useQuery(consultasAbastecimiento.pedido(id))
  const guardar = useMutation({
    mutationFn: async ({ datos, version }: { datos: DatosPedido; version: number }) =>
      exigir(
        await api.PUT('/api/v1/pedidos/{id}', {
          params: { path: { id }, header: siCoincide(version) },
          body: datos,
        }),
      ),
    onSuccess: (p) => {
      cliente.setQueryData(consultasAbastecimiento.pedido(id).queryKey, p)
      void cliente.invalidateQueries({ queryKey: ['pedidos'] })
      void cliente.invalidateQueries({ queryKey: ['faltantes'] })
      void cliente.invalidateQueries({ queryKey: ['historial', 'pedidos', id] })
      void navegar({
        to: '/pedidos/$id',
        params: { id: String(id) },
        state: { aviso: 'Cambios guardados.' },
      })
    },
  })
  const volver = () => void navegar({ to: '/pedidos/$id', params: { id: String(id) } })

  if (consulta.isError) return <Aviso>{mensajeDe(consulta.error)}</Aviso>
  const p = consulta.data
  if (!p) return <p className="text-tenue">Cargando…</p>
  if (!p.acciones.editar) {
    return (
      <div className="flex max-w-3xl flex-col gap-4">
        <Aviso>El pedido {p.folio} ya no se puede corregir.</Aviso>
        <Link to="/pedidos/$id" params={{ id: String(id) }} className="text-marca underline">
          Volver al pedido
        </Link>
      </div>
    )
  }

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo={`Corregir ${p.folio}`}
        descripcion="Mientras no llegue nada se pueden cambiar renglones, precios y proveedor."
      />
      <EditorPedido
        titulo="Datos del pedido"
        inicial={{
          proveedorId: p.proveedorId,
          almacenId: p.almacenId,
          fechaEntrega: p.fechaEntrega,
          observaciones: p.observaciones,
          renglones: p.renglones.map((r) => ({
            materialId: r.materialId,
            material: r.material,
            unidad: r.unidadControl,
            cantidad: r.cantidadCaptura,
            unidadId: r.unidadCapturaId,
            precio: r.precio ?? undefined,
            tasaIva: r.tasaIva,
            requisicionLineaIds: r.requisiciones.map((c) => c.requisicionLineaId),
            cubre: r.requisiciones.map((c) => `${c.folio} ${c.unidadObra}`),
          })),
        }}
        guardando={guardar.isPending}
        error={guardar.isError ? mensajeDe(guardar.error) : undefined}
        alGuardar={(datos) => guardar.mutate({ datos, version: p.version })}
        alCancelar={volver}
      />
    </div>
  )
}

function Renglones({ pedido: p }: { pedido: Pedido }) {
  return (
    <Tarjeta className="p-0">
      <Tabla
        filas={p.renglones}
        clave={(r) => r.id}
        columnas={[
          { titulo: '#', celda: (r) => r.renglon, clase: 'text-right' },
          {
            titulo: 'Material',
            celda: (r) => (
              <span>
                {r.material}
                {r.requisiciones.length > 0 && (
                  <span className="block text-xs text-tenue">
                    Para{' '}
                    {r.requisiciones
                      .map((c) => `${c.folio} ${c.unidadObra} (${formatearNumero(c.cantidad)})`)
                      .join(', ')}
                  </span>
                )}
              </span>
            ),
          },
          {
            titulo: 'Pedido',
            celda: (r) => `${formatearNumero(r.cantidadCaptura)} ${r.unidadCaptura}`,
            clase: 'text-right whitespace-nowrap',
          },
          {
            titulo: 'Precio',
            celda: (r) => (r.precio == null ? '—' : formatearMoneda(r.precio)),
            clase: 'text-right',
          },
          {
            titulo: 'IVA',
            celda: (r) => `${formatearNumero(r.tasaIva * 100)}%`,
            clase: 'text-right',
          },
          {
            titulo: 'Importe',
            celda: (r) => (r.importe == null ? '—' : formatearMoneda(r.importe)),
            clase: 'text-right',
          },
          {
            titulo: 'Recibido',
            celda: (r) => `${formatearNumero(r.recibido)} ${r.unidadControl}`,
            clase: 'text-right whitespace-nowrap',
          },
          {
            titulo: 'Falta',
            celda: (r) =>
              r.pendiente > 0 ? `${formatearNumero(r.pendiente)} ${r.unidadControl}` : '—',
            clase: 'text-right whitespace-nowrap',
          },
        ]}
      />
    </Tarjeta>
  )
}

function Recepciones({ pedido: p }: { pedido: Pedido }) {
  return (
    <Tarjeta className="p-0">
      <Tabla
        filas={p.recepciones}
        clave={(r) => r.id}
        vacio="Todavía no llega nada."
        columnas={[
          {
            titulo: 'Folio',
            celda: (r) => (
              <Link
                to="/movimientos/$id"
                params={{ id: String(r.id) }}
                className="font-mono text-marca hover:underline"
              >
                {r.folio}
              </Link>
            ),
          },
          { titulo: 'Fecha', celda: (r) => formatearDia(r.fecha) },
          { titulo: 'Estado', celda: (r) => <TonoEstado estado={r.estado} /> },
        ]}
      />
    </Tarjeta>
  )
}

/** Lo que llegó, renglón por renglón, en la unidad en que se pidió. Se aplica de una vez. */
function FormularioRecepcion({
  pedido,
  alTerminar,
  alCancelar,
}: {
  pedido: Pedido
  alTerminar: (resultado: ResultadoRecepcion) => void
  alCancelar: () => void
}) {
  const pendientes = pedido.renglones.filter((r) => r.pendiente > 0)
  const [fecha, setFecha] = useState(hoy())
  const [folioFactura, setFolioFactura] = useState('')
  const [flete, setFlete] = useState('')
  const [cantidades, setCantidades] = useState<Record<number, string>>(() =>
    Object.fromEntries(pendientes.map((r) => [r.id, String(pendienteEnCaptura(r))])),
  )
  const [aviso, setAviso] = useState<string>()
  const recibir = useMutation({
    mutationFn: async () =>
      exigir(
        await api.POST('/api/v1/pedidos/{id}/recibir', {
          params: { path: { id: pedido.id } },
          body: {
            fecha,
            folioFactura: folioFactura.trim() || undefined,
            flete: numero(flete),
            renglones: pendientes
              .map((r) => ({ pedidoLineaId: r.id, cantidad: numero(cantidades[r.id]) ?? 0 }))
              .filter((r) => r.cantidad > 0),
          },
        }),
      ),
    onSuccess: alTerminar,
  })
  const algo = pendientes.some((r) => (numero(cantidades[r.id]) ?? 0) > 0)

  return (
    <Tarjeta className="flex flex-col gap-4">
      <div>
        <h2 className="font-medium">Recibir contra el pedido</h2>
        <p className="text-sm text-tenue">
          Se registra y aplica la recepción con el precio del pedido; lo que llega se aparta para
          las requisiciones que cubre, la más urgente primero.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Campo
          etiqueta="Fecha"
          type="date"
          max={hoy()}
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
        <Campo
          etiqueta="Folio de la factura"
          value={folioFactura}
          onChange={(e) => setFolioFactura(e.target.value)}
        />
        <Campo
          etiqueta="Flete ($, sin IVA)"
          inputMode="decimal"
          value={flete}
          onChange={(e) => setFlete(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        {pendientes.map((r) => (
          <div key={r.id} className="grid items-end gap-3 md:grid-cols-12">
            <p className="text-sm md:col-span-7">
              {r.material}
              <span className="block text-xs text-tenue">
                Faltan {formatearNumero(pendienteEnCaptura(r))} {r.unidadCaptura}
              </span>
            </p>
            <div className="md:col-span-3">
              <Campo
                etiqueta={`Llegó (${r.unidadCaptura})`}
                inputMode="decimal"
                value={cantidades[r.id] ?? ''}
                onChange={(e) => setCantidades({ ...cantidades, [r.id]: e.target.value })}
              />
            </div>
          </div>
        ))}
      </div>
      {aviso && <Aviso>{aviso}</Aviso>}
      {recibir.isError && <Aviso>{mensajeDe(recibir.error)}</Aviso>}
      <div className="flex gap-2">
        <Boton
          disabled={recibir.isPending}
          onClick={() => {
            if (!algo) {
              setAviso('Escribe lo que llegó de al menos un renglón.')
              return
            }
            setAviso(undefined)
            recibir.mutate()
          }}
        >
          Registrar recepción
        </Boton>
        <Boton variante="fantasma" onClick={alCancelar}>
          No
        </Boton>
      </div>
    </Tarjeta>
  )
}
