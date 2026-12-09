import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Ban, CheckCheck, Save } from 'lucide-react'
import { useState } from 'react'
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
import { Insignia } from '@/components/ui/insignia'
import { PieAcciones } from '@/components/ui/pie-acciones'
import { Tarjeta } from '@/components/ui/tarjeta'
import type { Material } from '@/features/catalogo/consultas'
import { formatearNumero } from '@/lib/formato'
import { numero } from '@/lib/valores'
import { PERMISOS, puede, puedeAlguno, useSesion } from '@/sesion/sesion'
import {
  buscarMateriales,
  consultasInventario,
  ESTADO_CONTEO,
  formatearDia,
  type DetalleConteo,
  type LineaConteo,
} from './consultas'

type Vista = 'renglones' | 'historial'
type Terminar = 'cerrar' | 'cancelar'

/**
 * Captura de un conteo. Mientras está abierto, quien cuenta no ve la existencia del sistema (conteo
 * a ciegas); administración sí, y al cerrar ve la diferencia de cada material. El conteo de una
 * apertura (H8) se captura aquí, pero se cierra con las firmas de la apertura. Lo capturado se
 * guarda con la barra fija del pie; cerrar y cancelar piden confirmación (I5).
 */
export function PantallaConteo({ id }: { id: number }) {
  const sesion = useSesion()
  const cliente = useQueryClient()
  const captura = puedeAlguno(sesion, PERMISOS.movimientoCapturar, PERMISOS.administrar)
  const administra = puede(sesion, PERMISOS.administrar)
  const conteo = useQuery(consultasInventario.conteo(id))
  const [contados, setContados] = useState<Record<number, string>>({})
  const [costos, setCostos] = useState<Record<number, string>>({})
  const [pestana, setPestana] = usePestanaEnUrl<Vista>(['renglones', 'historial'])

  const actualizar = (detalle: DetalleConteo) => {
    cliente.setQueryData(consultasInventario.conteo(id).queryKey, detalle)
    void cliente.invalidateQueries({ queryKey: ['conteos'], exact: false })
    void cliente.invalidateQueries({ queryKey: ['historial', 'conteos', id] })
  }
  const guardar = useMutation({
    mutationFn: async (lineas: { materialId: number; contado: number; costoUnitario?: number }[]) =>
      exigir(
        await api.PUT('/api/v1/conteos/{id}/lineas', {
          params: { path: { id } },
          body: { lineas },
        }),
      ),
    onSuccess: (detalle) => {
      setContados({})
      setCostos({})
      actualizar(detalle)
    },
  })
  const confirmar = useConfirmar({
    confirmaciones: {
      cerrar: {
        titulo: 'Cerrar el conteo',
        descripcion:
          'Se fija la existencia del sistema y se aplican los ajustes por las diferencias. No se deshace.',
        boton: 'Cerrar y aplicar ajustes',
        peligro: false,
      },
      cancelar: {
        titulo: 'Cancelar el conteo',
        descripcion: 'Lo contado no se aplica.',
        boton: 'Cancelar el conteo',
      },
    },
    ejecutar: async (que: Terminar) =>
      exigir(await api.POST(`/api/v1/conteos/{id}/${que}`, { params: { path: { id } } })),
    alTerminar: (detalle) => {
      actualizar(detalle)
      void cliente.invalidateQueries({ queryKey: ['existencias'] })
      void cliente.invalidateQueries({ queryKey: ['movimientos'] })
    },
  })

  if (conteo.isError) return <Aviso>{mensajeDe(conteo.error)}</Aviso>
  const detalle = conteo.data
  if (!detalle) return <p className="text-tenue">Cargando…</p>
  const c = detalle.conteo
  const abierto = c.estado === 'abierto'
  const deApertura = c.aperturaId != null
  const cambios = Object.entries(contados)
    .filter(([, valor]) => valor.trim() !== '')
    .map(([material, valor]) => ({
      materialId: Number(material),
      contado: numero(valor) ?? Number.NaN,
      costoUnitario: numero(costos[Number(material)]),
    }))
  const invalido = cambios.some((l) => Number.isNaN(l.contado) || l.contado < 0)
  const capturando = abierto && captura

  const opciones: OpcionDocumento[] = [
    {
      texto: 'Cerrar y aplicar ajustes',
      icono: CheckCheck,
      puede: abierto && administra && !deApertura,
      deshabilitada: cambios.length > 0,
      ayuda: cambios.length > 0 ? 'Guarda primero lo capturado' : undefined,
      alElegir: () => confirmar.abrir('cerrar'),
    },
    {
      texto: 'Cancelar conteo',
      icono: Ban,
      peligro: true,
      puede: capturando && !deApertura,
      alElegir: () => confirmar.abrir('cancelar'),
    },
  ]

  return (
    <Documento
      tipo="Conteo"
      folio={c.folio}
      estado={
        <Insignia
          tono={c.estado === 'cerrado' ? 'exito' : c.estado === 'cancelado' ? 'apagado' : 'neutro'}
        >
          {ESTADO_CONTEO[c.estado] ?? c.estado}
        </Insignia>
      }
      descripcion={
        <>
          {c.almacen} · {formatearDia(c.fecha)} · {c.contadas} de {c.lineas} contados
        </>
      }
      opciones={opciones}
      ocupado={guardar.isPending || confirmar.ocupado}
      error={guardar.error}
      etiqueta={`Conteo ${c.folio}`}
      pestanas={[
        { valor: 'renglones', texto: `Renglones (${detalle.lineas.length})` },
        { valor: 'historial', texto: 'Historial' },
      ]}
      pestana={pestana}
      alCambiar={setPestana}
      avisos={
        <>
          {confirmar.dialogo}
          {deApertura && (
            <Tarjeta className="text-sm">
              Es el conteo de la apertura{' '}
              <Link
                to="/aperturas/$id"
                params={{ id: String(c.aperturaId) }}
                className="font-medium text-marca underline"
              >
                {c.aperturaFolio}
              </Link>
              : lo que se cuenta aquí entra como saldo de apertura cuando la firman coordinación y
              administración.
              {administra && ' Quien captura lo contado ya no puede firmar la apertura.'}
            </Tarjeta>
          )}
          {c.estado === 'cerrado' && !deApertura && (
            <Aviso tipo="exito">
              Cerrado por {c.cerro}. Los ajustes ya se aplicaron;{' '}
              <Link to="/movimientos" className="font-medium underline">
                están en Documentos
              </Link>
              .
            </Aviso>
          )}
        </>
      }
    >
      {pestana === 'historial' ? (
        <PanelPestana>
          <HistorialDocumento entidad="conteos" id={c.id} valores={{ estado: ESTADO_CONTEO }} />
        </PanelPestana>
      ) : (
        <div className="flex flex-col gap-4">
          {capturando && (
            <Tarjeta>
              <Buscador<Material>
                etiqueta="Agregar un material que no está en la lista"
                placeholder="Clave o nombre"
                nombre="materiales"
                buscar={buscarMateriales}
                texto={(m) => m.nombre}
                detalle={(m) => m.clave}
                clave={(m) => m.id}
                alElegir={(m) => guardar.mutate([{ materialId: m.id, contado: 0 }])}
              />
              <p className="mt-2 text-sm text-tenue">
                Se agrega con 0; escribe después lo contado.
              </p>
            </Tarjeta>
          )}
          <Tarjeta className="p-0">
            <Tabla
              filas={detalle.lineas}
              clave={(l) => l.materialId}
              vacio="El conteo no tiene materiales."
              columnas={[
                { titulo: 'Clave', celda: (l) => <span className="font-mono">{l.clave}</span> },
                { titulo: 'Material', celda: (l) => l.material },
                {
                  titulo: 'Contado',
                  celda: (l: LineaConteo) =>
                    abierto && captura ? (
                      <input
                        aria-label={`Contado de ${l.material}`}
                        inputMode="decimal"
                        className="min-h-11 w-28 rounded-md border border-borde px-2 text-right"
                        placeholder={l.contado == null ? '—' : String(l.contado)}
                        value={contados[l.materialId] ?? ''}
                        onChange={(e) =>
                          setContados({ ...contados, [l.materialId]: e.target.value })
                        }
                      />
                    ) : l.contado == null ? (
                      '—'
                    ) : (
                      formatearNumero(l.contado)
                    ),
                  clase: 'text-right',
                },
                { titulo: 'Unidad', celda: (l) => l.unidad },
                ...(detalle.lineas.some((l) => l.existenciaSistema != null)
                  ? [
                      {
                        titulo: 'Sistema',
                        celda: (l: LineaConteo) =>
                          l.existenciaSistema == null ? '—' : formatearNumero(l.existenciaSistema),
                        clase: 'text-right',
                      },
                      {
                        titulo: 'Diferencia',
                        celda: (l: LineaConteo) =>
                          l.diferencia == null || l.diferencia === 0 ? (
                            '—'
                          ) : (
                            <span className={l.diferencia < 0 ? 'text-peligro' : 'text-exito'}>
                              {l.diferencia > 0 ? '+' : ''}
                              {formatearNumero(l.diferencia)}
                            </span>
                          ),
                        clase: 'text-right font-medium',
                      },
                    ]
                  : []),
                ...(abierto && captura && !deApertura
                  ? [
                      {
                        titulo: 'Costo si sobra',
                        celda: (l: LineaConteo) => (
                          <input
                            aria-label={`Costo de ${l.material}`}
                            inputMode="decimal"
                            className="min-h-11 w-28 rounded-md border border-borde px-2 text-right"
                            placeholder={
                              l.costoUnitario == null ? 'opcional' : String(l.costoUnitario)
                            }
                            value={costos[l.materialId] ?? ''}
                            onChange={(e) =>
                              setCostos({ ...costos, [l.materialId]: e.target.value })
                            }
                          />
                        ),
                        clase: 'text-right',
                      },
                    ]
                  : []),
              ]}
            />
          </Tarjeta>
          {capturando && (
            <PieAcciones
              etiqueta="Guardar lo contado"
              resumen={
                cambios.length > 0
                  ? `${cambios.length} sin guardar · ${c.contadas} de ${c.lineas} contados`
                  : `${c.contadas} de ${c.lineas} contados`
              }
            >
              <Boton
                disabled={cambios.length === 0 || invalido || guardar.isPending}
                onClick={() => guardar.mutate(cambios)}
              >
                <Save aria-hidden className="size-4" /> Guardar
                {cambios.length > 0 ? ` ${cambios.length}` : ''}
              </Boton>
            </PieAcciones>
          )}
        </div>
      )}
    </Documento>
  )
}
