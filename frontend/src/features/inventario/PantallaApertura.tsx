import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Ban, ClipboardList, Download, Eraser, FileDown, PenLine, Plus, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '@/api/cliente'
import { exigir, mensajeDe } from '@/api/errores'
import { PanelPestana } from '@/components/catalogo/Ficha'
import { usePestanaEnUrl } from '@/components/catalogo/navegacion'
import { Buscador } from '@/components/Buscador'
import type { OpcionDocumento } from '@/components/documento/acciones'
import { useConfirmar } from '@/components/documento/confirmar'
import { Documento } from '@/components/documento/Documento'
import { HistorialDocumento } from '@/components/documento/HistorialDocumento'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { Insignia } from '@/components/ui/insignia'
import { PieAcciones } from '@/components/ui/pie-acciones'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { consultasCatalogo, type Material } from '@/features/catalogo/consultas'
import { siCoincide } from '@/features/estructura/consultas'
import { formatearMoneda, formatearNumero } from '@/lib/formato'
import { numero } from '@/lib/valores'
import { PERMISOS, puede, puedeAlguno, useSesion } from '@/sesion/sesion'
import {
  ESTADO_APERTURA,
  ESTADO_PRESTAMO_APERTURA,
  FILTROS_LINEAS,
  ORIGEN_COSTO,
  filtrarLineas,
  pasoInicial,
  textoFirmas,
  type FiltroLineas,
  type PasoApertura,
} from './apertura'
import {
  buscarMateriales,
  buscarPersonas,
  consultasInventario,
  formatearDia,
  hoy,
  type DetalleApertura,
  type LineaApertura,
  type PersonaNombre,
  type PrestamoApertura,
} from './consultas'

type Confirmar = 'firmar' | 'enCero' | 'retirar' | 'cancelar'

/**
 * Una apertura de almacén en tres pasos (I5): Conteo (lo que se cuenta a ciegas), Revisión
 * (préstamos y costos) y Firmas (coordinación y administración; ya aplicada, el acta y el plan de
 * reversa). Arriba, solo lo que toca: capturar el conteo o firmar; lo demás en «Más acciones».
 */
export function PantallaApertura({ id }: { id: number }) {
  const sesion = useSesion()
  const cliente = useQueryClient()
  const administra = puede(sesion, PERMISOS.administrar)
  const captura = puede(sesion, PERMISOS.movimientoCapturar)
  const firmante = puedeAlguno(sesion, PERMISOS.documentoAutorizar, PERMISOS.administrar)
  const consulta = useQuery(consultasInventario.apertura(id))
  const d = consulta.data
  const [pestana, setPestana] = usePestanaEnUrl<PasoApertura | 'historial'>(
    ['conteo', 'revision', 'firmas', 'historial'],
    d && pasoInicial(d.apertura.estado, d.resumen.sinContar),
  )
  const [nuevoPrestamo, setNuevoPrestamo] = useState(false)

  const actualizar = (detalle: DetalleApertura) => {
    cliente.setQueryData(consultasInventario.apertura(id).queryKey, detalle)
    void cliente.invalidateQueries({ queryKey: ['aperturas'], exact: true })
    void cliente.invalidateQueries({ queryKey: ['conteos'] })
    void cliente.invalidateQueries({ queryKey: ['historial', 'aperturas', id] })
  }
  const traer = useMutation({
    mutationFn: async () =>
      exigir(
        await api.POST('/api/v1/aperturas/{id}/prestamos/traer', { params: { path: { id } } }),
      ),
    onSuccess: (detalle) => {
      actualizar(detalle)
      setPestana('revision')
    },
  })
  const segunda = d?.apertura.estado === 'en_firma'
  const como = d?.firmaComo === 'coordinacion' ? 'coordinación' : 'administración'
  const confirmar = useConfirmar({
    confirmaciones: {
      firmar: {
        titulo: `Firmar como ${como}`,
        descripcion: d && (
          <>
            Revisé el conteo, los préstamos y los costos. Saldo de apertura de {d.apertura.almacen}:{' '}
            {d.resumen.conExistencia} materiales con existencia y {d.resumen.prestamosListos}{' '}
            préstamos vivos
            {d.resumen.importe != null && <>, por {formatearMoneda(d.resumen.importe)}</>} sin IVA.{' '}
            {segunda
              ? 'Con tu firma se aplica: entra al kardex, se cierra el conteo y los préstamos quedan vivos. No se deshace.'
              : 'Con tu firma queda congelado lo que se firma; para cambiar algo habrá que retirar las firmas.'}
          </>
        ),
        boton: segunda ? 'Firmar y aplicar' : 'Firmar',
        peligro: false,
      },
      enCero: {
        titulo: 'Marcar en 0 lo no encontrado',
        descripcion: `Los ${d?.resumen.sinContar ?? 0} materiales sin contar quedan contados en 0.`,
        boton: 'Marcar en 0',
        peligro: false,
      },
      retirar: {
        titulo: 'Retirar las firmas',
        descripcion: 'Lo firmado deja de estar congelado; habrá que volver a firmar las dos.',
        boton: 'Retirar las firmas',
      },
      cancelar: {
        titulo: 'Cancelar la apertura',
        descripcion: 'Se cancela también su conteo.',
        boton: 'Cancelar la apertura',
        motivo: '¿Por qué se cancela?',
      },
    },
    ejecutar: async (que: Confirmar, motivo: string) => {
      const ruta = { params: { path: { id } } }
      switch (que) {
        case 'firmar':
          return exigir(
            await api.POST('/api/v1/aperturas/{id}/firmar', {
              ...ruta,
              body: { huella: d?.huella ?? '' },
            }),
          )
        case 'enCero':
          return exigir(await api.POST('/api/v1/aperturas/{id}/sin-contar-en-cero', ruta))
        case 'retirar':
          return exigir(await api.POST('/api/v1/aperturas/{id}/retirar-firmas', ruta))
        case 'cancelar':
          return exigir(
            await api.POST('/api/v1/aperturas/{id}/cancelar', { ...ruta, body: { motivo } }),
          )
      }
    },
    alTerminar: actualizar,
  })

  if (consulta.isError) return <Aviso>{mensajeDe(consulta.error)}</Aviso>
  if (!d) return <p className="text-tenue">Cargando…</p>
  const a = d.apertura
  const abierta = a.estado === 'abierta'
  const enCurso = abierta || a.estado === 'en_firma'
  const r = d.resumen
  const alConteo = { to: '/conteos/$id', params: { id: String(a.conteoId) } } as const
  const porContar = abierta && captura && r.sinContar > 0
  const listaParaFirmar = enCurso && !!d.firmaComo && d.faltaParaFirmar.length === 0
  const firmadas = (a.firmaCoordinacion ? 1 : 0) + (a.firmaAdministracion ? 1 : 0)

  const opciones: OpcionDocumento[] = [
    {
      texto: segunda ? 'Firmar y aplicar' : 'Firmar',
      icono: PenLine,
      puede: listaParaFirmar,
      alElegir: () => confirmar.abrir('firmar'),
    },
    {
      texto: 'Capturar el conteo',
      icono: ClipboardList,
      puede: porContar,
      a: alConteo,
    },
    {
      texto: `Ver el conteo ${a.conteoFolio}`,
      icono: ClipboardList,
      puede: !porContar,
      soloMenu: true,
      a: alConteo,
    },
    {
      texto: `Marcar en 0 lo no encontrado (${r.sinContar})`,
      icono: Eraser,
      puede: porContar,
      soloMenu: true,
      alElegir: () => confirmar.abrir('enCero'),
    },
    {
      texto: 'Volver a traer los préstamos del Excel',
      icono: Download,
      puede: abierta && administra,
      soloMenu: true,
      alElegir: () => traer.mutate(),
    },
    {
      texto: 'Agregar un préstamo que no estaba',
      icono: Plus,
      puede: abierta && administra,
      soloMenu: true,
      alElegir: () => {
        setNuevoPrestamo(true)
        setPestana('revision')
      },
    },
    {
      texto: 'Acta en Excel',
      icono: FileDown,
      puede: firmante,
      soloMenu: true,
      alElegir: () => window.location.assign(`/api/v1/aperturas/${id}/acta.xlsx`),
    },
    {
      texto: 'Retirar firmas',
      icono: Undo2,
      peligro: true,
      puede: a.estado === 'en_firma' && firmante,
      alElegir: () => confirmar.abrir('retirar'),
    },
    {
      texto: 'Cancelar apertura',
      icono: Ban,
      peligro: true,
      puede: enCurso && administra,
      alElegir: () => confirmar.abrir('cancelar'),
    },
  ]

  return (
    <Documento
      tipo="Apertura"
      folio={a.folio}
      estado={
        <Insignia
          tono={a.estado === 'aplicada' ? 'exito' : a.estado === 'cancelada' ? 'apagado' : 'neutro'}
        >
          {ESTADO_APERTURA[a.estado]}
        </Insignia>
      }
      descripcion={
        <>
          {a.almacen} · corte del {formatearDia(a.fecha)} · abrió {a.abrio}
          <span className="block text-sm">{textoFirmas(a)}</span>
        </>
      }
      opciones={opciones}
      ocupado={traer.isPending || confirmar.ocupado}
      error={traer.error}
      etiqueta={`Pasos de la apertura ${a.folio}`}
      pestanas={[
        { valor: 'conteo', texto: `1 · Conteo (${r.contados} de ${r.materiales})` },
        { valor: 'revision', texto: '2 · Revisión' },
        { valor: 'firmas', texto: `3 · Firmas (${firmadas} de 2)` },
        { valor: 'historial', texto: 'Historial' },
      ]}
      pestana={pestana}
      alCambiar={setPestana}
      avisos={
        <>
          {confirmar.dialogo}
          {a.estado === 'cancelada' && <Aviso>Cancelada: {a.motivoCancelacion}</Aviso>}
          <section aria-label="Resumen" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Dato
              titulo="Contados"
              valor={`${r.contados} de ${r.materiales}`}
              alerta={r.sinContar > 0}
            />
            <Dato
              titulo="Préstamos"
              valor={`${r.prestamosListos} listos · ${r.prestamosPendientes} por resolver`}
              alerta={r.prestamosPendientes > 0}
            />
            <Dato
              titulo="Con existencia"
              valor={`${r.conExistencia}${r.sinCosto > 0 ? ` · ${r.sinCosto} sin costo` : ''}`}
              alerta={r.sinCosto > 0}
            />
            <Dato
              titulo="Valor sin IVA"
              valor={r.importe == null ? '—' : formatearMoneda(r.importe)}
            />
          </section>
        </>
      }
    >
      {pestana === 'conteo' && (
        <div className="flex flex-col gap-4">
          <Tarjeta className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="max-w-2xl">
              Se cuenta a ciegas en el conteo <span className="font-mono">{a.conteoFolio}</span>,
              como cualquier conteo: quien cuenta no ve la existencia. Lo contado más lo prestado es
              el saldo con que arranca el almacén.
            </p>
            <EnlaceBoton variante="secundario" {...alConteo}>
              <ClipboardList aria-hidden className="size-4" /> Abrir el conteo {a.conteoFolio}
            </EnlaceBoton>
          </Tarjeta>
          <Materiales detalle={d} modo="conteo" editable={false} alCambiar={actualizar} />
        </div>
      )}
      {pestana === 'revision' && (
        <div className="flex flex-col gap-6">
          {!r.conFotoExcel && enCurso && administra && (
            <p className="text-sm text-tenue">
              No está cargada la foto de Existencias del Excel (Migración › Histórico: foto de
              Existencias): sin ella no se compara lo contado con lo que decía el Excel.
            </p>
          )}
          <Prestamos
            detalle={d}
            editable={abierta && administra}
            nuevo={nuevoPrestamo}
            alCerrarNuevo={() => setNuevoPrestamo(false)}
            alCambiar={actualizar}
          />
          <Materiales
            detalle={d}
            modo="revision"
            editable={abierta && administra}
            alCambiar={actualizar}
          />
        </div>
      )}
      {pestana === 'firmas' && (
        <Firmas detalle={d} listaParaFirmar={listaParaFirmar} enCurso={enCurso} />
      )}
      {pestana === 'historial' && (
        <PanelPestana>
          <HistorialDocumento
            entidad="aperturas"
            id={a.id}
            valores={{ estado: ESTADO_APERTURA }}
            etiquetas={{ importe: 'Valor sin IVA' }}
          />
        </PanelPestana>
      )}
    </Documento>
  )
}

function Dato({ titulo, valor, alerta }: { titulo: string; valor: string; alerta?: boolean }) {
  return (
    <Tarjeta>
      <p className="text-sm text-tenue">{titulo}</p>
      <p className={alerta ? 'text-lg font-semibold text-peligro' : 'text-lg font-semibold'}>
        {valor}
      </p>
    </Tarjeta>
  )
}

// ------------------------------------------------------------------------------------- firmas

/** Paso 3: quién firmó, qué falta para firmar y, ya aplicada, el acta y el plan de reversa. */
function Firmas({
  detalle,
  listaParaFirmar,
  enCurso,
}: {
  detalle: DetalleApertura
  listaParaFirmar: boolean
  enCurso: boolean
}) {
  const a = detalle.apertura
  const como = detalle.firmaComo === 'coordinacion' ? 'coordinación' : 'administración'
  return (
    <div className="flex flex-col gap-4">
      <Tarjeta>
        <h2 className="font-medium">Firmas</h2>
        <p className="mt-1 text-sm text-tenue">
          Firman coordinación y administración, personas distintas que no contaron. Con la primera
          queda congelado lo que se firma; con la segunda se aplica.
        </p>
      </Tarjeta>
      {enCurso && detalle.faltaParaFirmar.length > 0 && (
        <Tarjeta>
          <h2 className="font-medium">Falta para firmar</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {detalle.faltaParaFirmar.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Tarjeta>
      )}
      {listaParaFirmar && (
        <Aviso tipo="exito">
          Lista para tu firma como {como}: usa «
          {a.estado === 'en_firma' ? 'Firmar y aplicar' : 'Firmar'}» arriba.
        </Aviso>
      )}
      {a.estado === 'aplicada' && <Aplicada detalle={detalle} />}
    </div>
  )
}

function Aplicada({ detalle }: { detalle: DetalleApertura }) {
  const a = detalle.apertura
  const [desde, setDesde] = useState(a.fecha)
  const [hasta, setHasta] = useState(hoy())
  return (
    <Tarjeta className="flex flex-col gap-3">
      <Aviso tipo="exito">
        Aplicada: el almacén arrancó con este saldo.{' '}
        {a.movimientoId != null && (
          <Link
            to="/movimientos/$id"
            params={{ id: String(a.movimientoId) }}
            className="font-medium underline"
          >
            Ver el saldo de apertura en Documentos
          </Link>
        )}
      </Aviso>
      <div>
        <h2 className="font-medium">Plan de reversa</h2>
        <p className="text-sm text-tenue">
          Si hubiera que regresar al Excel: los vales, devoluciones y reasignaciones del sistema con
          las columnas de la hoja Salidas, para pegarlos tal cual.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-[12rem_12rem_auto] md:items-end">
        <Campo
          etiqueta="Desde"
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
        />
        <Campo
          etiqueta="Hasta"
          type="date"
          value={hasta}
          onChange={(e) => setHasta(e.target.value)}
        />
        <a
          href={`/api/v1/almacenes/${a.almacenId}/salidas.xlsx?desde=${desde}&hasta=${hasta}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-borde bg-white px-4 text-sm font-medium hover:bg-fondo"
        >
          <Download className="size-4" /> Salidas en Excel
        </a>
      </div>
    </Tarjeta>
  )
}

// ---------------------------------------------------------------------------------- préstamos

function Prestamos({
  detalle,
  editable,
  nuevo,
  alCerrarNuevo,
  alCambiar,
}: {
  detalle: DetalleApertura
  editable: boolean
  /** «Agregar un préstamo que no estaba» (en «Más acciones») abre aquí el formulario. */
  nuevo: boolean
  alCerrarNuevo: () => void
  alCambiar: (d: DetalleApertura) => void
}) {
  const id = detalle.apertura.id
  const [resolviendo, setResolviendo] = useState<PrestamoApertura>()
  return (
    <section aria-label="Préstamos abiertos" className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">Préstamos abiertos al corte</h2>
        <p className="text-sm text-tenue">
          Lo prestado no está en el anaquel pero es del almacén: entra con lo contado y queda
          apartado como préstamo vivo con su responsable.
        </p>
      </div>
      {nuevo && editable && (
        <NuevoPrestamoApertura
          apertura={id}
          alCerrar={alCerrarNuevo}
          alGuardar={(d) => {
            alCerrarNuevo()
            alCambiar(d)
          }}
        />
      )}
      {resolviendo && (
        <ResolverPrestamo
          key={resolviendo.id}
          apertura={id}
          prestamo={resolviendo}
          alCerrar={() => setResolviendo(undefined)}
          alGuardar={(d) => {
            setResolviendo(undefined)
            alCambiar(d)
          }}
        />
      )}
      <Tarjeta className="p-0">
        <Tabla
          filas={detalle.prestamos}
          clave={(p) => p.id}
          vacio="El Excel no tiene préstamos abiertos de este frente."
          columnas={[
            {
              titulo: 'Fila',
              celda: (p) => (p.filaExcel == null ? 'a mano' : p.filaExcel),
              clase: 'text-tenue',
            },
            { titulo: 'Artículo (Excel)', celda: (p) => p.articulo },
            {
              titulo: 'Cantidad',
              celda: (p) => formatearNumero(p.cantidad),
              clase: 'text-right',
            },
            {
              titulo: 'Material',
              celda: (p) =>
                p.material ? (
                  <span>
                    <span className="font-mono">{p.materialClave}</span> {p.material}
                  </span>
                ) : (
                  <span className="text-peligro">Sin ligar</span>
                ),
            },
            {
              titulo: 'Responsable',
              celda: (p) =>
                p.responsable ?? <span className="text-tenue">{p.responsableTexto ?? '—'}</span>,
            },
            { titulo: 'Desde', celda: (p) => formatearDia(p.fecha), clase: 'whitespace-nowrap' },
            {
              titulo: 'Estado',
              celda: (p) => (
                <span title={p.motivo ?? undefined}>
                  <Insignia
                    tono={
                      p.estado === 'listo'
                        ? 'exito'
                        : p.estado === 'descartado'
                          ? 'apagado'
                          : 'neutro'
                    }
                  >
                    {ESTADO_PRESTAMO_APERTURA[p.estado]}
                  </Insignia>
                </span>
              ),
            },
          ]}
          acciones={(p) =>
            editable ? (
              <Boton variante="fantasma" onClick={() => setResolviendo(p)}>
                Resolver
              </Boton>
            ) : null
          }
        />
      </Tarjeta>
    </section>
  )
}

function ResolverPrestamo({
  apertura,
  prestamo,
  alCerrar,
  alGuardar,
}: {
  apertura: number
  prestamo: PrestamoApertura
  alCerrar: () => void
  alGuardar: (d: DetalleApertura) => void
}) {
  const unidades = useQuery(consultasCatalogo.unidades)
  const [material, setMaterial] = useState<{ id: number; nombre: string } | undefined>(
    prestamo.materialId && prestamo.material
      ? { id: prestamo.materialId, nombre: prestamo.material }
      : undefined,
  )
  const [persona, setPersona] = useState<PersonaNombre | undefined>(
    prestamo.responsableId && prestamo.responsable
      ? { id: prestamo.responsableId, nombre: prestamo.responsable, activa: true }
      : undefined,
  )
  const [cantidad, setCantidad] = useState(String(prestamo.cantidad))
  const [motivo, setMotivo] = useState(prestamo.motivo ?? '')
  const [unidadId, setUnidadId] = useState('')
  const piezas = unidades.data?.find((u) => u.clave === 'PZA')
  const unidad = unidadId || String(piezas?.id ?? unidades.data?.[0]?.id ?? '')

  const guardar = useMutation({
    mutationFn: async (estado: 'pendiente' | 'listo' | 'descartado') =>
      exigir(
        await api.PATCH('/api/v1/aperturas/{id}/prestamos/{prestamoId}', {
          params: {
            path: { id: apertura, prestamoId: prestamo.id },
            header: siCoincide(prestamo.version),
          },
          body: {
            materialId: material?.id,
            responsableId: persona?.id,
            cantidad: numero(cantidad) ?? 0,
            estado,
            motivo: estado === 'descartado' ? motivo : undefined,
          },
        }),
      ),
    onSuccess: alGuardar,
  })
  const alta = useMutation({
    mutationFn: async () =>
      exigir(
        await api.POST('/api/v1/aperturas/{id}/prestamos/{prestamoId}/herramienta', {
          params: { path: { id: apertura, prestamoId: prestamo.id } },
          body: { unidadId: Number(unidad) },
        }),
      ),
    onSuccess: alGuardar,
  })
  const cantidadValida = (numero(cantidad) ?? 0) > 0
  const error = guardar.error ?? alta.error

  return (
    <Tarjeta className="flex flex-col gap-4">
      <h3 className="font-medium">
        {prestamo.articulo}
        {prestamo.filaExcel != null && (
          <span className="text-sm font-normal text-tenue">
            {' '}
            · fila {prestamo.filaExcel} del Excel
          </span>
        )}
      </h3>
      <div className="grid gap-4 md:grid-cols-[2fr_2fr_7rem] md:items-end">
        <Buscador<Material>
          etiqueta="Material"
          placeholder="Clave o nombre"
          nombre="materiales"
          buscar={buscarMateriales}
          texto={(m) => m.nombre}
          detalle={(m) => m.clave}
          clave={(m) => m.id}
          valor={material?.nombre}
          alElegir={(m) => setMaterial({ id: m.id, nombre: m.nombre })}
        />
        <Buscador<PersonaNombre>
          etiqueta={`Quién la tiene${prestamo.responsableTexto ? ` (Excel: ${prestamo.responsableTexto})` : ''}`}
          placeholder="Nombre"
          nombre="personas"
          buscar={buscarPersonas}
          texto={(p) => p.nombre}
          clave={(p) => p.id}
          valor={persona?.nombre}
          alElegir={setPersona}
        />
        <Campo
          etiqueta="Cantidad"
          inputMode="decimal"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
        />
      </div>
      {!material && (
        <div className="grid gap-4 rounded-md bg-fondo p-3 md:grid-cols-[1fr_12rem_auto] md:items-end">
          <p className="text-sm">
            ¿No es un material del catálogo? Se da de alta como <b>{prestamo.articulo}</b>, con la
            categoría Herramienta y sin precio de referencia (su costo se captura abajo).
          </p>
          <Seleccion
            etiqueta="Unidad"
            opciones={(unidades.data ?? []).map((u) => ({ valor: u.id, texto: u.clave }))}
            value={unidad}
            onChange={(e) => setUnidadId(e.target.value)}
          />
          <Boton
            variante="secundario"
            disabled={!unidad || alta.isPending}
            onClick={() => alta.mutate()}
          >
            Dar de alta como herramienta
          </Boton>
        </div>
      )}
      {error && <Aviso>{mensajeDe(error)}</Aviso>}
      <div className="flex flex-wrap items-end gap-2">
        <Boton
          disabled={!material || !persona || !cantidadValida || guardar.isPending}
          onClick={() => guardar.mutate('listo')}
        >
          Listo: se vuelve préstamo vivo
        </Boton>
        <div className="min-w-64 flex-1">
          <Campo
            etiqueta="Motivo para descartarlo"
            placeholder="Ya regresó, es de otro almacén…"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
        <Boton
          variante="secundario"
          disabled={!motivo.trim() || !cantidadValida || guardar.isPending}
          onClick={() => guardar.mutate('descartado')}
        >
          Descartar
        </Boton>
        {prestamo.estado !== 'pendiente' && (
          <Boton
            variante="fantasma"
            disabled={!cantidadValida || guardar.isPending}
            onClick={() => guardar.mutate('pendiente')}
          >
            Dejar por resolver
          </Boton>
        )}
        <Boton variante="fantasma" onClick={alCerrar}>
          Cerrar
        </Boton>
      </div>
    </Tarjeta>
  )
}

function NuevoPrestamoApertura({
  apertura,
  alCerrar,
  alGuardar,
}: {
  apertura: number
  alCerrar: () => void
  alGuardar: (d: DetalleApertura) => void
}) {
  const [articulo, setArticulo] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [responsable, setResponsable] = useState('')
  const agregar = useMutation({
    mutationFn: async () =>
      exigir(
        await api.POST('/api/v1/aperturas/{id}/prestamos', {
          params: { path: { id: apertura } },
          body: {
            articulo,
            cantidad: numero(cantidad) ?? 0,
            responsableTexto: responsable.trim() || undefined,
          },
        }),
      ),
    onSuccess: alGuardar,
  })
  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    agregar.mutate()
  }
  return (
    <Tarjeta>
      <form
        aria-label="Agregar préstamo"
        onSubmit={enviar}
        className="grid gap-4 md:grid-cols-[2fr_7rem_2fr_auto_auto] md:items-end"
      >
        <Campo etiqueta="Artículo" value={articulo} onChange={(e) => setArticulo(e.target.value)} />
        <Campo
          etiqueta="Cantidad"
          inputMode="decimal"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
        />
        <Campo
          etiqueta="Quién la tiene"
          value={responsable}
          onChange={(e) => setResponsable(e.target.value)}
        />
        <Boton type="submit" disabled={!articulo.trim() || agregar.isPending}>
          Agregar
        </Boton>
        <Boton variante="fantasma" onClick={alCerrar}>
          Cancelar
        </Boton>
      </form>
      {agregar.error && <Aviso>{mensajeDe(agregar.error)}</Aviso>}
    </Tarjeta>
  )
}

// --------------------------------------------------------------------------------- materiales

/**
 * Los materiales de la apertura. En el paso Conteo, lo contado (sin costos; primero lo que falta
 * contar); en Revisión, los costos, que se capturan y se guardan con la barra fija del pie.
 */
function Materiales({
  detalle,
  modo,
  editable,
  alCambiar,
}: {
  detalle: DetalleApertura
  modo: 'conteo' | 'revision'
  editable: boolean
  alCambiar: (d: DetalleApertura) => void
}) {
  const id = detalle.apertura.id
  const [filtro, setFiltro] = useState<FiltroLineas>(
    modo === 'conteo'
      ? detalle.resumen.sinContar > 0
        ? 'sin-contar'
        : 'todas'
      : detalle.resumen.sinCosto > 0
        ? 'sin-costo'
        : 'existencia',
  )
  const [texto, setTexto] = useState('')
  const [costos, setCostos] = useState<Record<number, string>>({})
  const conCostos =
    modo === 'revision' && (detalle.lineas.some((l) => l.costoUnitario != null) || editable)
  const conExcel = detalle.lineas.some((l) => l.existenciaExcel != null)
  const lineas = filtrarLineas(detalle.lineas, filtro, texto)
  const cambios = Object.entries(costos)
    .filter(([, v]) => v.trim() !== '')
    .map(([m, v]) => ({ materialId: Number(m), costoUnitario: numero(v) ?? Number.NaN }))
  const invalido = cambios.some((c) => Number.isNaN(c.costoUnitario) || c.costoUnitario < 0)

  const guardar = useMutation({
    mutationFn: async (lista: { materialId: number; costoUnitario?: number }[]) =>
      exigir(
        await api.PUT('/api/v1/aperturas/{id}/costos', {
          params: { path: { id } },
          body: { costos: lista },
        }),
      ),
    onSuccess: (d) => {
      setCostos({})
      alCambiar(d)
    },
  })

  return (
    <section aria-label="Materiales" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Materiales</h2>
          <p className="text-sm text-tenue">
            Entra lo contado más lo prestado. El costo sin IVA es el capturado, o el ponderado de
            las entradas del Excel hasta el corte, o el precio de referencia.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Seleccion
            etiqueta="Ver"
            opciones={FILTROS_LINEAS.filter((f) => f.valor !== 'diferencia' || conExcel)}
            value={filtro}
            onChange={(e) => setFiltro(e.target.value as FiltroLineas)}
          />
          <Campo etiqueta="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
      </div>
      {guardar.error && <Aviso>{mensajeDe(guardar.error)}</Aviso>}
      <Tarjeta className="p-0">
        <Tabla
          filas={lineas}
          clave={(l) => l.materialId}
          vacio="No hay materiales con ese filtro."
          columnas={[
            { titulo: 'Clave', celda: (l) => <span className="font-mono">{l.clave}</span> },
            { titulo: 'Material', celda: (l) => l.material },
            { titulo: 'Unidad', celda: (l) => l.unidad },
            {
              titulo: 'Contado',
              celda: (l) => (l.contado == null ? '—' : formatearNumero(l.contado)),
              clase: 'text-right',
            },
            {
              titulo: 'Prestado',
              celda: (l) => (l.prestado === 0 ? '' : formatearNumero(l.prestado)),
              clase: 'text-right',
            },
            {
              titulo: 'Entra',
              celda: (l) => formatearNumero(l.cantidad),
              clase: 'text-right font-medium',
            },
            ...(conCostos
              ? [
                  {
                    titulo: 'Costo sin IVA',
                    celda: (l: LineaApertura) =>
                      editable ? (
                        <input
                          aria-label={`Costo de ${l.material}`}
                          inputMode="decimal"
                          className={`min-h-11 w-28 rounded-md border px-2 text-right ${l.faltaCosto ? 'border-peligro' : 'border-borde'}`}
                          placeholder={l.costoUnitario == null ? 'falta' : String(l.costoUnitario)}
                          value={costos[l.materialId] ?? ''}
                          onChange={(e) => setCostos({ ...costos, [l.materialId]: e.target.value })}
                        />
                      ) : l.costoUnitario == null ? (
                        '—'
                      ) : (
                        formatearMoneda(l.costoUnitario)
                      ),
                    clase: 'text-right',
                  },
                  {
                    titulo: 'De dónde',
                    celda: (l: LineaApertura) =>
                      l.origenCosto ? (
                        <span title={l.detalleCosto ?? undefined} className="text-sm">
                          {ORIGEN_COSTO[l.origenCosto]}
                          {editable && l.origenCosto === 'capturado' && (
                            <button
                              type="button"
                              className="ml-2 text-marca underline"
                              onClick={() =>
                                guardar.mutate([
                                  { materialId: l.materialId, costoUnitario: undefined },
                                ])
                              }
                            >
                              quitar
                            </button>
                          )}
                        </span>
                      ) : l.faltaCosto ? (
                        <span className="text-sm text-peligro">Falta</span>
                      ) : (
                        ''
                      ),
                  },
                  {
                    titulo: 'Importe',
                    celda: (l: LineaApertura) =>
                      l.importe == null || l.cantidad === 0 ? '' : formatearMoneda(l.importe),
                    clase: 'text-right',
                  },
                ]
              : []),
            ...(conExcel
              ? [
                  {
                    titulo: 'Excel',
                    celda: (l: LineaApertura) =>
                      l.existenciaExcel == null ? '—' : formatearNumero(l.existenciaExcel),
                    clase: 'text-right text-tenue',
                  },
                  {
                    titulo: 'Diferencia',
                    celda: (l: LineaApertura) =>
                      l.diferenciaExcel == null || l.diferenciaExcel === 0 ? (
                        ''
                      ) : (
                        <span className={l.diferenciaExcel < 0 ? 'text-peligro' : 'text-exito'}>
                          {l.diferenciaExcel > 0 ? '+' : ''}
                          {formatearNumero(l.diferenciaExcel)}
                        </span>
                      ),
                    clase: 'text-right',
                  },
                ]
              : []),
          ]}
        />
      </Tarjeta>
      {conExcel && (
        <p className="text-sm text-tenue">
          Excel = inventario inicial + entradas − salidas entregadas, de todo el almacén del Excel
          (no tiene frente): es una referencia. El conteo es el que vale; la diferencia no se busca
          a quién cargarla.
        </p>
      )}
      {editable && (
        <PieAcciones
          etiqueta="Guardar costos"
          resumen={
            cambios.length > 0
              ? `${cambios.length} costos sin guardar`
              : detalle.resumen.sinCosto > 0
                ? `${detalle.resumen.sinCosto} materiales con existencia sin costo`
                : 'Todos los materiales con existencia tienen costo'
          }
        >
          <Boton
            disabled={cambios.length === 0 || invalido || guardar.isPending}
            onClick={() => guardar.mutate(cambios)}
          >
            Guardar costos{cambios.length > 0 ? ` (${cambios.length})` : ''}
          </Boton>
        </PieAcciones>
      )}
    </section>
  )
}
