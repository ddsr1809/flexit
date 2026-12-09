import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Ban, Check, CircleSlash, Lock, PackageCheck, Pencil, Send, Truck, X } from 'lucide-react'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { exigir, mensajeDe } from '@/api/errores'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { DialogoConfirmar } from '@/components/ui/dialogo-confirmar'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { Insignia } from '@/components/ui/insignia'
import type { AccionMenu } from '@/components/ui/menu-acciones'
import { Tarjeta } from '@/components/ui/tarjeta'
import { formatearDia, hoy } from '@/features/inventario/consultas'
import { TonoEstado } from '@/features/inventario/PantallaMovimientos'
import { formatearFecha, formatearNumero } from '@/lib/formato'
import { numero } from '@/lib/valores'
import { sugerirSurtido } from './calculos'
import { Avance, Dato, EstadoPedido, EstadoRequisicion } from './Comunes'
import { consultasAbastecimiento, type RenglonRequisicion, type Requisicion } from './consultas'

type Accion = 'enviar' | 'autorizar' | 'reservar'
type ConMotivo = 'rechazar' | 'cerrar' | 'cancelar'

const CONFIRMAR: Record<
  ConMotivo,
  { titulo: string; descripcion?: string; boton: string; pregunta: string }
> = {
  rechazar: {
    titulo: 'Rechazar la requisición',
    descripcion: 'Regresa a quien la pidió para que la corrija.',
    boton: 'Regresar a quien la pidió',
    pregunta: '¿Qué hay que corregir?',
  },
  cerrar: {
    titulo: 'Cerrar la requisición',
    descripcion: 'Lo apartado se libera.',
    boton: 'Cerrar la requisición',
    pregunta: '¿Por qué se cierra?',
  },
  cancelar: {
    titulo: 'Cancelar la requisición',
    boton: 'Cancelar la requisición',
    pregunta: '¿Por qué se cancela?',
  },
}

/** Una requisición con el avance de cada renglón, sus vales y sus pedidos. */
export function PantallaRequisicion({ id }: { id: number }) {
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const consulta = useQuery(consultasAbastecimiento.requisicion(id))
  const [confirmando, setConfirmando] = useState<ConMotivo>()
  const [surtiendo, setSurtiendo] = useState(false)

  const despues = (r: Requisicion) => {
    cliente.setQueryData(consultasAbastecimiento.requisicion(id).queryKey, r)
    void cliente.invalidateQueries({ queryKey: ['requisiciones'] })
    void cliente.invalidateQueries({ queryKey: ['faltantes'] })
    void cliente.invalidateQueries({ queryKey: ['existencias'] })
    setConfirmando(undefined)
  }
  const accion = useMutation({
    mutationFn: async (que: Accion) =>
      exigir(await api.POST(`/api/v1/requisiciones/{id}/${que}`, { params: { path: { id } } })),
    onSuccess: despues,
  })
  const conNota = useMutation({
    mutationFn: async ({ que, texto }: { que: ConMotivo; texto: string }) =>
      que === 'rechazar'
        ? exigir(
            await api.POST('/api/v1/requisiciones/{id}/rechazar', {
              params: { path: { id } },
              body: { nota: texto },
            }),
          )
        : exigir(
            await api.POST(`/api/v1/requisiciones/{id}/${que}`, {
              params: { path: { id } },
              body: { motivo: texto },
            }),
          ),
    onSuccess: despues,
  })

  if (consulta.isError) return <Aviso>{mensajeDe(consulta.error)}</Aviso>
  const r = consulta.data
  if (!r) return <p className="text-tenue">Cargando…</p>
  // La acción principal es la primera que el estado permite; las demás van en «Más acciones»
  // y las que no se deshacen piden motivo.
  const opciones: (AccionMenu & { puede: boolean })[] = [
    {
      texto: 'Autorizar y apartar',
      icono: Check,
      puede: r.acciones.autorizar,
      alElegir: () => accion.mutate('autorizar'),
    },
    {
      texto: 'Enviar a autorizar',
      icono: Send,
      puede: r.acciones.enviar,
      alElegir: () => accion.mutate('enviar'),
    },
    {
      texto: 'Surtir (vale)',
      icono: PackageCheck,
      puede: r.acciones.surtir,
      alElegir: () => setSurtiendo(true),
    },
    {
      texto: 'Corregir',
      icono: Pencil,
      puede: r.acciones.editar,
      alElegir: () =>
        void navegar({ to: '/requisiciones/$id/editar', params: { id: String(r.id) } }),
    },
    {
      texto: 'Apartar lo que llegó',
      icono: Lock,
      puede: r.acciones.reservar,
      ayuda: 'Aparta lo que ya hay libre en el almacén para los renglones pendientes',
      alElegir: () => accion.mutate('reservar'),
    },
    {
      texto: 'Rechazar',
      icono: X,
      peligro: true,
      puede: r.acciones.autorizar,
      alElegir: () => setConfirmando('rechazar'),
    },
    {
      texto: 'Cerrar',
      icono: CircleSlash,
      peligro: true,
      puede: r.acciones.cerrar,
      alElegir: () => setConfirmando('cerrar'),
    },
    {
      texto: 'Cancelar',
      icono: Ban,
      peligro: true,
      puede: r.acciones.cancelar,
      alElegir: () => setConfirmando('cancelar'),
    },
  ]
  const disponibles = opciones.filter((o) => o.puede)
  const principal = disponibles.find((o) => !o.peligro)
  const Icono = principal?.icono
  const pregunta = confirmando && CONFIRMAR[confirmando]

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        migas={[
          { texto: 'Compras' },
          { texto: 'Requisiciones', to: '/requisiciones' },
          { texto: r.folio },
        ]}
        titulo={
          <>
            Requisición <span className="font-mono">{r.folio}</span>
          </>
        }
        estado={
          <>
            <EstadoRequisicion estado={r.estado} />
            {r.urgente && <Insignia>Urgente</Insignia>}
          </>
        }
        descripcion={
          <>
            {r.contrato} · {r.almacen} · para el {formatearDia(r.fechaRequerida)}
          </>
        }
        accion={
          principal && (
            <Boton disabled={accion.isPending} onClick={principal.alElegir}>
              {Icono && <Icono aria-hidden className="size-4" />} {principal.texto}
            </Boton>
          )
        }
        acciones={disponibles.filter((o) => o !== principal)}
        ocupado={accion.isPending || conNota.isPending}
      />

      {accion.error && <Aviso>{mensajeDe(accion.error)}</Aviso>}
      {r.notaRechazo && r.estado === 'borrador' && (
        <Aviso>Regresada para corregir: {r.notaRechazo}</Aviso>
      )}

      <DialogoConfirmar
        abierto={!!confirmando}
        alCerrar={() => {
          setConfirmando(undefined)
          conNota.reset()
        }}
        titulo={pregunta?.titulo ?? ''}
        descripcion={pregunta?.descripcion}
        confirmar={pregunta?.boton ?? ''}
        motivo={pregunta && { etiqueta: pregunta.pregunta, obligatorio: true }}
        ocupado={conNota.isPending}
        error={conNota.error && mensajeDe(conNota.error)}
        alConfirmar={(texto) => confirmando && conNota.mutate({ que: confirmando, texto })}
      />

      {surtiendo && (
        <FormularioSurtido
          requisicion={r}
          alTerminar={(movimientoId) => {
            void cliente.invalidateQueries({ queryKey: ['requisiciones'] })
            void cliente.invalidateQueries({ queryKey: ['movimientos'] })
            void navegar({ to: '/movimientos/$id', params: { id: String(movimientoId) } })
          }}
          alCancelar={() => setSurtiendo(false)}
        />
      )}

      <Tarjeta>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Dato titulo="Pidió" valor={`${r.capturo} · ${formatearFecha(r.creado)}`} />
          <Dato
            titulo="Autorizó"
            valor={
              r.autorizo
                ? `${r.autorizo}${r.autorizadaEn ? ` · ${formatearFecha(r.autorizadaEn)}` : ''}`
                : undefined
            }
          />
          <Dato titulo="Cierre" valor={r.motivoCierre} />
          <Dato titulo="Observaciones" valor={r.observaciones} />
          <div>
            <dt className="text-tenue">Surtido</dt>
            <dd>
              <Avance valor={r.avance} />
            </dd>
          </div>
        </dl>
      </Tarjeta>

      <Tarjeta className="p-0">
        <Tabla
          filas={r.renglones}
          clave={(x) => x.id}
          columnas={[
            { titulo: '#', celda: (x) => x.renglon, clase: 'text-right' },
            { titulo: 'Lote', celda: (x) => x.unidadObra, clase: 'font-mono whitespace-nowrap' },
            {
              titulo: 'Material',
              celda: (x) => (
                <span>
                  {x.material}
                  <span className="block text-xs text-tenue">
                    {x.paquete} · {x.clasificacion}
                  </span>
                </span>
              ),
            },
            { titulo: 'Pedido', celda: (x) => cantidad(x.cantidad, x), clase: 'text-right' },
            { titulo: 'Surtido', celda: (x) => cantidad(x.surtido, x), clase: 'text-right' },
            { titulo: 'En vale', celda: (x) => cantidad(x.enVale, x), clase: 'text-right' },
            { titulo: 'Apartado', celda: (x) => cantidad(x.reservado, x), clase: 'text-right' },
            {
              titulo: 'Por llegar',
              celda: (x) => cantidad(x.porRecibir, x),
              clase: 'text-right',
            },
            {
              titulo: 'Falta comprar',
              celda: (x) =>
                x.faltante > 0 ? (
                  <span className="font-medium text-peligro">{cantidad(x.faltante, x)}</span>
                ) : (
                  '—'
                ),
              clase: 'text-right',
            },
            {
              titulo: 'Libre en almacén',
              celda: (x) => cantidad(x.disponible, x),
              clase: 'text-right text-tenue',
            },
          ]}
        />
      </Tarjeta>

      <div className="grid gap-6 md:grid-cols-2">
        <Tarjeta className="p-0">
          <h2 className="px-4 pt-4 font-medium">Vales</h2>
          <Tabla
            filas={r.vales}
            clave={(v) => v.id}
            vacio="Todavía no se surte."
            columnas={[
              {
                titulo: 'Folio',
                celda: (v) => (
                  <Link
                    to="/movimientos/$id"
                    params={{ id: String(v.id) }}
                    className="font-mono text-marca hover:underline"
                  >
                    {v.folio}
                  </Link>
                ),
              },
              { titulo: 'Fecha', celda: (v) => formatearDia(v.fecha) },
              { titulo: 'Renglones', celda: (v) => v.renglones, clase: 'text-right' },
              { titulo: 'Estado', celda: (v) => <TonoEstado estado={v.estado} /> },
            ]}
          />
        </Tarjeta>
        <Tarjeta className="p-0">
          <h2 className="flex items-center gap-2 px-4 pt-4 font-medium">
            <Truck className="size-4" /> Pedidos a proveedor
          </h2>
          <Tabla
            filas={r.pedidos}
            clave={(p) => p.id}
            vacio="No se ha pedido nada para esta requisición."
            columnas={[
              {
                titulo: 'Folio',
                celda: (p) => (
                  <Link
                    to="/pedidos/$id"
                    params={{ id: String(p.id) }}
                    className="font-mono text-marca hover:underline"
                  >
                    {p.folio}
                  </Link>
                ),
              },
              { titulo: 'Cubre', celda: (p) => formatearNumero(p.cantidad), clase: 'text-right' },
              {
                titulo: 'Recibido',
                celda: (p) => formatearNumero(p.recibido),
                clase: 'text-right',
              },
              { titulo: 'Estado', celda: (p) => <EstadoPedido estado={p.estado} /> },
            ]}
          />
        </Tarjeta>
      </div>
    </div>
  )
}

const cantidad = (valor: number, r: RenglonRequisicion) =>
  valor === 0 ? '—' : `${formatearNumero(valor)} ${r.unidadControl}`

/** El vale que surte la requisición: lo apartado primero y lo libre después. */
function FormularioSurtido({
  requisicion,
  alTerminar,
  alCancelar,
}: {
  requisicion: Requisicion
  alTerminar: (movimientoId: number) => void
  alCancelar: () => void
}) {
  const pendientes = requisicion.renglones.filter((x) => x.porSurtir > 0)
  const [fecha, setFecha] = useState(hoy())
  const [observaciones, setObservaciones] = useState('')
  const [cantidades, setCantidades] = useState<Record<number, string>>(() => {
    const sugerido = sugerirSurtido(pendientes)
    return Object.fromEntries(pendientes.map((x) => [x.id, String(sugerido.get(x.id) ?? 0)]))
  })
  const [aviso, setAviso] = useState<string>()
  const surtir = useMutation({
    mutationFn: async () => {
      const renglones = pendientes
        .map((x) => ({ requisicionLineaId: x.id, cantidad: numero(cantidades[x.id]) ?? 0 }))
        .filter((x) => x.cantidad > 0)
      return exigir(
        await api.POST('/api/v1/requisiciones/{id}/surtir', {
          params: { path: { id: requisicion.id } },
          body: { fecha, observaciones: observaciones.trim() || undefined, renglones },
        }),
      )
    },
    onSuccess: (vale) => alTerminar(vale.movimientoId),
  })
  const total = pendientes.reduce((suma, x) => suma + (numero(cantidades[x.id]) ?? 0), 0)

  return (
    <Tarjeta className="flex flex-col gap-4">
      <div>
        <h2 className="font-medium">Surtir con un vale</h2>
        <p className="text-sm text-tenue">
          El vale sale con el contrato, lote, paquete y razón de cada renglón y va a autorizar. Lo
          apartado para la requisición se consume al aplicarlo.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Campo
          etiqueta="Fecha del vale"
          type="date"
          max={hoy()}
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
        <div className="md:col-span-2">
          <Campo
            etiqueta="Observaciones"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {pendientes.map((x) => (
          <div key={x.id} className="grid items-end gap-3 md:grid-cols-12">
            <p className="text-sm md:col-span-7">
              <span className="font-mono">{x.unidadObra}</span> · {x.material}
              <span className="block text-xs text-tenue">
                Faltan {formatearNumero(x.porSurtir)} · apartado {formatearNumero(x.reservado)} ·
                libre {formatearNumero(x.disponible)} {x.unidadControl}
              </span>
            </p>
            <div className="md:col-span-3">
              <Campo
                etiqueta={`Cantidad (${x.unidadControl})`}
                inputMode="decimal"
                value={cantidades[x.id] ?? ''}
                onChange={(e) => setCantidades({ ...cantidades, [x.id]: e.target.value })}
              />
            </div>
          </div>
        ))}
      </div>
      {aviso && <Aviso>{aviso}</Aviso>}
      {surtir.isError && <Aviso>{mensajeDe(surtir.error)}</Aviso>}
      <div className="flex gap-2">
        <Boton
          disabled={surtir.isPending}
          onClick={() => {
            if (total <= 0) {
              setAviso('Escribe cuánto sale de al menos un renglón.')
              return
            }
            setAviso(undefined)
            surtir.mutate()
          }}
        >
          Crear el vale
        </Boton>
        <Boton variante="fantasma" onClick={alCancelar}>
          No
        </Boton>
      </div>
    </Tarjeta>
  )
}
