import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { mensajeDe } from '@/api/errores'
import { useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { Insignia } from '@/components/ui/insignia'
import { Paginacion } from '@/components/ui/paginacion'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { consultas } from '@/features/estructura/consultas'
import { formatearDia } from '@/features/inventario/consultas'
import { PERMISOS, puede, useSesion } from '@/sesion/sesion'
import { Avance, EstadoRequisicion } from './Comunes'
import {
  consultasAbastecimiento,
  ESTADOS_REQUISICION,
  TAMANO_PAGINA,
  type BusquedaRequisiciones,
  type ResumenRequisicion,
} from './consultas'

/**
 * Requisiciones de obra: lo que el residente pide, coordinación autoriza, el almacén aparta y surte
 * y compras pide al proveedor cuando falta. Los filtros viven en la dirección: «Mis pendientes»
 * lleva aquí con el estado puesto (`?estado=autorizada`).
 */
export function PantallaRequisiciones({ filtros }: { filtros: BusquedaRequisiciones }) {
  const sesion = useSesion()
  const crea = puede(sesion, PERMISOS.requisicionCrear)
  const autoriza = puede(sesion, PERMISOS.documentoAutorizar)
  const filtrar = useFiltrosEnUrl<BusquedaRequisiciones>()
  // Cambiar un filtro regresa a la primera página.
  const [folio, escribirFolio] = useTextoEnUrl(filtros.folio, (f) =>
    filtrar({ folio: f, pagina: undefined }),
  )
  const pagina = (filtros.pagina ?? 1) - 1
  const contratos = useQuery(consultas.contratos())
  const porAutorizar = useQuery({ ...consultasAbastecimiento.porAutorizar, enabled: autoriza })
  const lista = useQuery(
    consultasAbastecimiento.requisiciones({
      estados: filtros.estado,
      contratoId: filtros.contrato,
      folio: filtros.folio,
      pagina,
    }),
  )
  const activos = [filtros.estado, filtros.contrato, filtros.folio].filter(Boolean).length

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Requisiciones"
        descripcion="Al autorizar se aparta lo que hay en el almacén; lo que falta lo ve compras para pedirlo."
        accion={
          crea && (
            <EnlaceBoton to="/requisiciones/nueva">
              <Plus aria-hidden className="size-4" /> Nueva requisición
            </EnlaceBoton>
          )
        }
      />

      {autoriza && activos === 0 && (porAutorizar.data?.length ?? 0) > 0 && (
        <Tarjeta className="p-0">
          <h2 className="px-4 pt-4 font-medium">Por autorizar</h2>
          <TablaRequisiciones filas={porAutorizar.data} />
        </Tarjeta>
      )}

      <BarraFiltros
        etiqueta="Filtros de requisiciones"
        activos={activos}
        alLimpiar={() =>
          filtrar({ estado: undefined, contrato: undefined, folio: undefined, pagina: undefined })
        }
      >
        <Seleccion
          etiqueta="Estado"
          vacio="Todos"
          opciones={Object.entries(ESTADOS_REQUISICION).map(([valor, texto]) => ({ valor, texto }))}
          value={filtros.estado ?? ''}
          onChange={(e) => filtrar({ estado: e.target.value || undefined, pagina: undefined })}
        />
        <Seleccion
          etiqueta="Contrato"
          vacio="Todos"
          opciones={(contratos.data ?? []).map((c) => ({ valor: c.id, texto: c.codigo }))}
          value={filtros.contrato ?? ''}
          onChange={(e) =>
            filtrar({ contrato: Number(e.target.value) || undefined, pagina: undefined })
          }
        />
        <Campo
          etiqueta="Folio"
          type="search"
          placeholder="REQ-2026-000045"
          value={folio}
          onChange={(e) => escribirFolio(e.target.value)}
        />
      </BarraFiltros>

      <Tarjeta className="p-0">
        {lista.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(lista.error)}</Aviso>
          </div>
        )}
        <TablaRequisiciones filas={lista.data} />
        <Paginacion
          pagina={pagina}
          hayMas={(lista.data?.length ?? 0) >= TAMANO_PAGINA}
          alCambiar={(n) => filtrar({ pagina: n > 0 ? n + 1 : undefined })}
        />
      </Tarjeta>
    </div>
  )
}

function TablaRequisiciones({ filas }: { filas: ResumenRequisicion[] | undefined }) {
  return (
    <Tabla
      filas={filas}
      clave={(r) => r.id}
      vacio="No hay requisiciones con esos filtros."
      columnas={[
        {
          titulo: 'Folio',
          celda: (r) => (
            <Link
              to="/requisiciones/$id"
              params={{ id: String(r.id) }}
              className="font-mono text-marca hover:underline"
            >
              {r.folio}
            </Link>
          ),
          clase: 'whitespace-nowrap',
        },
        { titulo: 'Contrato', celda: (r) => r.contrato },
        {
          titulo: 'Para el',
          celda: (r) => (
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              {formatearDia(r.fechaRequerida)}
              {r.urgente && <Insignia>Urgente</Insignia>}
            </span>
          ),
        },
        { titulo: 'Renglones', celda: (r) => r.renglones, clase: 'text-right' },
        { titulo: 'Surtido', celda: (r) => <Avance valor={r.avance} /> },
        {
          titulo: 'Falta comprar',
          celda: (r) => (r.conFaltante ? <Insignia>Sí</Insignia> : '—'),
        },
        { titulo: 'Pidió', celda: (r) => r.capturo },
        { titulo: 'Estado', celda: (r) => <EstadoRequisicion estado={r.estado} /> },
      ]}
    />
  )
}
