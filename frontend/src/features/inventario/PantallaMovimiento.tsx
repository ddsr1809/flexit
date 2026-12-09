import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Check, Pencil, Send, Undo2, X } from 'lucide-react'
import { api } from '@/api/cliente'
import { exigir, mensajeDe } from '@/api/errores'
import { PanelPestana } from '@/components/catalogo/Ficha'
import { usePestanaEnUrl } from '@/components/catalogo/navegacion'
import type { OpcionDocumento } from '@/components/documento/acciones'
import { useConfirmar } from '@/components/documento/confirmar'
import { Documento } from '@/components/documento/Documento'
import { HistorialDocumento } from '@/components/documento/HistorialDocumento'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { Tarjeta } from '@/components/ui/tarjeta'
import { formatearFecha, formatearMoneda, formatearNumero } from '@/lib/formato'
import {
  consultasInventario,
  ESTADOS,
  formatearDia,
  nombreTipo,
  TIPOS,
  type LineaMovimiento,
  type Movimiento,
} from './consultas'
import { TonoEstado } from './PantallaMovimientos'

type Accion = 'enviar' | 'autorizar' | 'aplicar'
type ConMotivo = 'rechazar' | 'cancelar'
type Vista = 'renglones' | 'historial'

/**
 * Un documento del almacén con sus líneas (I5): arriba solo lo que toca según su estado (enviar,
 * autorizar, aplicar) y en «Más acciones» corregir, la devolución, imprimir el vale para firma,
 * rechazar y cancelar (estos dos con motivo).
 */
export function PantallaMovimiento({ id }: { id: number }) {
  const cliente = useQueryClient()
  const movimiento = useQuery(consultasInventario.movimiento(id))
  const [pestana, setPestana] = usePestanaEnUrl<Vista>(['renglones', 'historial'])

  const despues = (m: Movimiento) => {
    cliente.setQueryData(consultasInventario.movimiento(id).queryKey, m)
    void cliente.invalidateQueries({ queryKey: ['movimientos'] })
    void cliente.invalidateQueries({ queryKey: ['existencias'] })
    void cliente.invalidateQueries({ queryKey: ['kardex'] })
    void cliente.invalidateQueries({ queryKey: ['prestamos'] })
    void cliente.invalidateQueries({ queryKey: ['historial', 'movimientos', id] })
  }

  const accion = useMutation({
    mutationFn: async (que: Accion) =>
      exigir(await api.POST(`/api/v1/movimientos/{id}/${que}`, { params: { path: { id } } })),
    onSuccess: despues,
  })
  const m = movimiento.data
  const confirmar = useConfirmar({
    confirmaciones: {
      rechazar: {
        titulo: 'Rechazar el documento',
        descripcion: 'Regresa a quien lo capturó para que lo corrija.',
        boton: 'Regresar a quien capturó',
        motivo: '¿Qué hay que corregir?',
      },
      cancelar: {
        titulo: 'Cancelar el documento',
        descripcion:
          m?.estado === 'aplicado'
            ? m.tipo === 'salida'
              ? 'Se registra la devolución de lo que queda en obra.'
              : 'Se registra la devolución al proveedor de lo que queda.'
            : undefined,
        boton: 'Cancelar el documento',
        motivo: '¿Por qué se cancela?',
      },
    },
    ejecutar: async (que: ConMotivo, texto: string) =>
      que === 'rechazar'
        ? exigir(
            await api.POST('/api/v1/movimientos/{id}/rechazar', {
              params: { path: { id } },
              body: { nota: texto },
            }),
          )
        : exigir(
            await api.POST('/api/v1/movimientos/{id}/cancelar', {
              params: { path: { id } },
              body: { motivo: texto },
            }),
          ),
    alTerminar: despues,
  })

  if (movimiento.isError) return <Aviso>{mensajeDe(movimiento.error)}</Aviso>
  if (!m) return <p className="text-tenue">Cargando…</p>

  const opciones: OpcionDocumento[] = [
    {
      texto: 'Enviar a autorizar',
      icono: Send,
      puede: m.acciones.enviar,
      alElegir: () => accion.mutate('enviar'),
    },
    {
      texto: 'Autorizar',
      icono: Check,
      puede: m.acciones.autorizar,
      alElegir: () => accion.mutate('autorizar'),
    },
    {
      texto: m.tipo === 'salida' ? 'Entregar y aplicar' : 'Aplicar',
      icono: Check,
      puede: m.acciones.aplicar,
      alElegir: () => accion.mutate('aplicar'),
    },
    {
      texto: 'Corregir',
      icono: Pencil,
      puede: m.acciones.editar,
      soloMenu: true,
      a: { to: '/movimientos/$id/editar', params: { id: String(m.id) } },
    },
    {
      texto: 'Devolución',
      icono: Undo2,
      ayuda: 'Regresa al almacén lo que no se usó de este vale',
      puede: m.estado === 'aplicado' && (m.tipo === 'salida' || m.tipo === 'reasignacion'),
      soloMenu: true,
      a: {
        to: '/movimientos/nuevo/$tipo',
        params: { tipo: 'devolucion' },
        search: { origen: m.id },
      },
    },
    {
      texto: 'Rechazar',
      icono: X,
      peligro: true,
      puede: m.acciones.autorizar,
      alElegir: () => confirmar.abrir('rechazar'),
    },
    {
      texto: 'Cancelar',
      icono: Ban,
      peligro: true,
      puede: m.acciones.cancelar,
      alElegir: () => confirmar.abrir('cancelar'),
    },
  ]

  return (
    <Documento
      tipo={nombreTipo(m.tipo)}
      folio={m.folio}
      estado={<TonoEstado estado={m.estado} />}
      descripcion={
        <>
          {formatearDia(m.fecha)} · {m.almacen}
          {m.almacenDestino && ` → ${m.almacenDestino}`}
        </>
      }
      opciones={opciones}
      imprimible
      ocupado={accion.isPending || confirmar.ocupado}
      error={accion.error}
      etiqueta={`${nombreTipo(m.tipo)} ${m.folio}`}
      pestanas={[
        { valor: 'renglones', texto: `Renglones (${m.lineas.length})` },
        { valor: 'historial', texto: 'Historial' },
      ]}
      pestana={pestana}
      alCambiar={setPestana}
      avisos={
        <>
          {m.notaRechazo && m.estado === 'borrador' && (
            <Aviso>Regresado para corregir: {m.notaRechazo}</Aviso>
          )}
          {confirmar.dialogo}
          <Datos movimiento={m} />
        </>
      }
    >
      {pestana === 'renglones' && <Renglones movimiento={m} />}
      {pestana === 'historial' && (
        <PanelPestana>
          <HistorialDocumento
            entidad="movimientos"
            id={m.id}
            valores={{
              estado: ESTADOS,
              tipo: Object.fromEntries(Object.keys(TIPOS).map((t) => [t, nombreTipo(t)])),
            }}
          />
        </PanelPestana>
      )}
    </Documento>
  )
}

function Datos({ movimiento: m }: { movimiento: Movimiento }) {
  return (
    <Tarjeta>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <Dato titulo="Capturó" valor={m.capturo} />
        <Dato
          titulo="Autorizó"
          valor={
            m.autorizo
              ? `${m.autorizo}${m.autorizadoEn ? ` · ${formatearFecha(m.autorizadoEn)}` : ''}`
              : undefined
          }
        />
        <Dato
          titulo="Aplicó"
          valor={
            m.aplico
              ? `${m.aplico}${m.aplicadoEn ? ` · ${formatearFecha(m.aplicadoEn)}` : ''}`
              : undefined
          }
        />
        <Dato titulo="Solicitó" valor={m.solicitante} />
        <Dato titulo="Proveedor" valor={m.proveedor} />
        <Dato titulo="Factura" valor={m.folioFactura} />
        <Dato titulo="Flete" valor={m.flete == null ? undefined : formatearMoneda(m.flete)} />
        <Dato titulo="Motivo" valor={m.motivo} />
        <Dato titulo="Cancelación" valor={m.motivoCancelacion} />
        <Dato titulo="Observaciones" valor={m.observaciones} />
        <Dato
          titulo="Importe (sin IVA)"
          valor={m.importe == null ? undefined : formatearMoneda(m.importe)}
        />
        {m.archivoId != null && (
          <div>
            <dt className="text-tenue">Foto</dt>
            <dd>
              <a
                href={`/api/v1/archivos/${m.archivoId}`}
                target="_blank"
                rel="noreferrer"
                className="text-marca hover:underline"
              >
                Ver evidencia
              </a>
            </dd>
          </div>
        )}
      </dl>
    </Tarjeta>
  )
}

/** Las líneas y, en el vale impreso, las firmas de quien entrega, recibe y autoriza. */
function Renglones({ movimiento: m }: { movimiento: Movimiento }) {
  const conObra = m.lineas.some((l) => l.contratoId != null)
  const conCosto = m.lineas.some((l) => l.importe != null)
  const conPrecio = m.lineas.some((l) => l.precio != null)
  return (
    <>
      <Tarjeta className="p-0">
        <Tabla
          filas={m.lineas}
          clave={(l) => l.id}
          columnas={[
            { titulo: '#', celda: (l) => l.renglon, clase: 'text-tenue' },
            {
              titulo: 'Material',
              celda: (l) => (
                <>
                  <span className="font-mono text-tenue">{l.materialClave}</span> {l.material}
                </>
              ),
            },
            {
              titulo: 'Capturado',
              celda: (l) => `${formatearNumero(l.cantidadCaptura)} ${l.unidadCaptura}`,
              clase: 'text-right whitespace-nowrap',
            },
            {
              titulo: 'Cantidad',
              celda: (l) => `${formatearNumero(l.cantidad)} ${l.unidadControl}`,
              clase: 'text-right whitespace-nowrap font-medium',
            },
            ...(conObra
              ? [
                  { titulo: 'Contrato', celda: (l: LineaMovimiento) => l.contrato ?? '—' },
                  {
                    titulo: 'Lote',
                    celda: (l: LineaMovimiento) => (
                      <span className="font-mono">{l.unidadObra}</span>
                    ),
                  },
                  { titulo: 'Paquete', celda: (l: LineaMovimiento) => l.paquete ?? '—' },
                  { titulo: 'Razón', celda: (l: LineaMovimiento) => l.clasificacion ?? '—' },
                ]
              : []),
            ...(conPrecio
              ? [
                  {
                    titulo: 'Precio',
                    celda: (l: LineaMovimiento) =>
                      l.precio == null ? '—' : formatearMoneda(l.precio),
                    clase: 'text-right',
                  },
                ]
              : []),
            ...(m.tipo === 'ajuste_costo'
              ? [
                  {
                    titulo: 'Costo nuevo',
                    celda: (l: LineaMovimiento) =>
                      l.costoNuevo == null ? '—' : formatearMoneda(l.costoNuevo),
                    clase: 'text-right',
                  },
                ]
              : []),
            ...(conCosto
              ? [
                  {
                    titulo: 'Costo unit.',
                    celda: (l: LineaMovimiento) =>
                      l.costoUnitario == null ? '—' : formatearMoneda(l.costoUnitario),
                    clase: 'text-right whitespace-nowrap',
                  },
                  {
                    titulo: m.tipo === 'ajuste_costo' ? 'Diferencia' : 'Importe',
                    celda: (l: LineaMovimiento) =>
                      l.importe == null ? '—' : formatearMoneda(l.importe),
                    clase: 'text-right whitespace-nowrap',
                  },
                ]
              : []),
          ]}
        />
      </Tarjeta>

      {m.tipo === 'salida' && (
        <div className="hidden grid-cols-3 gap-8 pt-16 text-center text-sm print:grid">
          <p className="border-t border-texto pt-2">Entregó (almacén)</p>
          <p className="border-t border-texto pt-2">
            Recibió{m.solicitante ? `: ${m.solicitante}` : ''}
          </p>
          <p className="border-t border-texto pt-2">
            Autorizó{m.autorizo ? `: ${m.autorizo}` : ''}
          </p>
        </div>
      )}
    </>
  )
}

function Dato({ titulo, valor }: { titulo: string; valor: string | null | undefined }) {
  if (!valor) return null
  return (
    <div>
      <dt className="text-tenue">{titulo}</dt>
      <dd>{valor}</dd>
    </div>
  )
}
