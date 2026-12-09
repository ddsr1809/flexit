import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { mensajeDe } from '@/api/errores'
import { useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { Insignia } from '@/components/ui/insignia'
import { MenuAcciones } from '@/components/ui/menu-acciones'
import { Paginacion } from '@/components/ui/paginacion'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { formatearMoneda } from '@/lib/formato'
import { PERMISOS, puede, useSesion } from '@/sesion/sesion'
import {
  consultasInventario,
  ESTADOS,
  formatearDia,
  nombreEstado,
  nombreTipo,
  TAMANO_PAGINA,
  TIPOS,
  type BusquedaMovimientos,
  type ResumenMovimiento,
} from './consultas'

export const TonoEstado = ({ estado }: { estado: string }) => (
  <Insignia tono={estado === 'aplicado' ? 'exito' : estado === 'cancelado' ? 'apagado' : 'neutro'}>
    {nombreEstado(estado)}
  </Insignia>
)

/**
 * Documentos del almacén con filtros, y el acceso a capturar uno nuevo de cada tipo. Los filtros
 * viven en la dirección: «Mis pendientes» lleva aquí con el estado puesto (`?estado=autorizado`).
 */
export function PantallaMovimientos({ filtros }: { filtros: BusquedaMovimientos }) {
  const sesion = useSesion()
  const captura = puede(sesion, PERMISOS.movimientoCapturar)
  const navegar = useNavigate()
  const filtrar = useFiltrosEnUrl<BusquedaMovimientos>()
  // Cambiar un filtro regresa a la primera página.
  const [folio, escribirFolio] = useTextoEnUrl(filtros.folio, (f) =>
    filtrar({ folio: f, pagina: undefined }),
  )
  const pagina = (filtros.pagina ?? 1) - 1
  const almacenes = useQuery(consultasInventario.almacenes)
  const movimientos = useQuery(
    consultasInventario.movimientos({
      tipo: filtros.tipo,
      estados: filtros.estado,
      almacenId: filtros.almacen,
      folio: filtros.folio,
      pagina,
    }),
  )
  const activos = [filtros.tipo, filtros.estado, filtros.almacen, filtros.folio].filter(
    Boolean,
  ).length

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Documentos del almacén"
        descripcion="Se capturan en borrador, se autorizan si hace falta y se aplican: aplicar es lo único que mueve la existencia."
        accion={
          captura && (
            <MenuAcciones
              texto="Nuevo documento"
              variante="principal"
              acciones={Object.entries(TIPOS)
                .filter(([, info]) => info.capturable)
                .map(([clave, info]) => ({
                  texto: info.nuevo,
                  icono: Plus,
                  ayuda: info.descripcion,
                  alElegir: () =>
                    void navegar({
                      to: '/movimientos/nuevo/$tipo',
                      params: { tipo: clave },
                      search: {},
                    }),
                }))}
            />
          )
        }
      />

      <BarraFiltros
        etiqueta="Filtros de documentos"
        columnas="md:grid-cols-4"
        activos={activos}
        alLimpiar={() =>
          filtrar({
            tipo: undefined,
            estado: undefined,
            almacen: undefined,
            folio: undefined,
            pagina: undefined,
          })
        }
      >
        <Seleccion
          etiqueta="Tipo"
          vacio="Todos"
          opciones={Object.entries(TIPOS).map(([valor, info]) => ({ valor, texto: info.nombre }))}
          value={filtros.tipo ?? ''}
          onChange={(e) => filtrar({ tipo: e.target.value || undefined, pagina: undefined })}
        />
        <Seleccion
          etiqueta="Estado"
          vacio="Todos"
          opciones={Object.entries(ESTADOS).map(([valor, texto]) => ({ valor, texto }))}
          value={filtros.estado ?? ''}
          onChange={(e) => filtrar({ estado: e.target.value || undefined, pagina: undefined })}
        />
        <Seleccion
          etiqueta="Almacén"
          vacio="Todos"
          opciones={(almacenes.data ?? []).map((a) => ({ valor: a.id, texto: a.clave }))}
          value={filtros.almacen ?? ''}
          onChange={(e) =>
            filtrar({ almacen: Number(e.target.value) || undefined, pagina: undefined })
          }
        />
        <Campo
          etiqueta="Folio"
          type="search"
          placeholder="SAL-2026-000123"
          value={folio}
          onChange={(e) => escribirFolio(e.target.value)}
        />
      </BarraFiltros>

      <Tarjeta className="p-0">
        {movimientos.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(movimientos.error)}</Aviso>
          </div>
        )}
        <TablaMovimientos filas={movimientos.data} />
        <Paginacion
          pagina={pagina}
          hayMas={(movimientos.data?.length ?? 0) >= TAMANO_PAGINA}
          alCambiar={(n) => filtrar({ pagina: n > 0 ? n + 1 : undefined })}
        />
      </Tarjeta>
    </div>
  )
}

export function TablaMovimientos({
  filas,
  seleccion,
}: {
  filas: ResumenMovimiento[] | undefined
  seleccion?: { elegidos: Set<number>; cambiar: (id: number, elegido: boolean) => void }
}) {
  return (
    <Tabla
      filas={filas}
      clave={(m) => m.id}
      vacio="No hay documentos con esos filtros."
      columnas={[
        ...(seleccion
          ? [
              {
                titulo: 'Elegir',
                celda: (m: ResumenMovimiento) => (
                  <input
                    type="checkbox"
                    className="size-5"
                    aria-label={`Elegir ${m.folio}`}
                    checked={seleccion.elegidos.has(m.id)}
                    onChange={(e) => seleccion.cambiar(m.id, e.target.checked)}
                  />
                ),
              },
            ]
          : []),
        {
          titulo: 'Folio',
          celda: (m) => (
            <Link
              to="/movimientos/$id"
              params={{ id: String(m.id) }}
              className="font-mono text-marca hover:underline"
            >
              {m.folio}
            </Link>
          ),
          clase: 'whitespace-nowrap',
        },
        { titulo: 'Tipo', celda: (m) => nombreTipo(m.tipo) },
        { titulo: 'Fecha', celda: (m) => formatearDia(m.fecha), clase: 'whitespace-nowrap' },
        {
          titulo: 'Almacén',
          celda: (m) => (m.almacenDestino ? `${m.almacen} → ${m.almacenDestino}` : m.almacen),
        },
        {
          titulo: 'Contratos',
          celda: (m) => (m.contratos.length > 0 ? m.contratos.join(', ') : '—'),
          clase: 'max-w-56 truncate',
        },
        { titulo: 'Líneas', celda: (m) => m.lineas, clase: 'text-right' },
        {
          titulo: 'Importe',
          celda: (m) => (m.importe == null ? '—' : formatearMoneda(m.importe)),
          clase: 'text-right whitespace-nowrap',
        },
        { titulo: 'Capturó', celda: (m) => m.capturo },
        { titulo: 'Estado', celda: (m) => <TonoEstado estado={m.estado} /> },
      ]}
    />
  )
}
