import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ShoppingCart } from 'lucide-react'
import { mensajeDe } from '@/api/errores'
import { useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { Paginacion } from '@/components/ui/paginacion'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { consultasCatalogo } from '@/features/catalogo/consultas'
import { formatearDia } from '@/features/inventario/consultas'
import { formatearMoneda } from '@/lib/formato'
import { PERMISOS, puede, useSesion } from '@/sesion/sesion'
import { EstadoPedido } from './Comunes'
import {
  consultasAbastecimiento,
  ESTADOS_PEDIDO,
  TAMANO_PAGINA,
  type BusquedaPedidos,
} from './consultas'

/**
 * Buscar pedidos a proveedor (I6: «Falta comprar» es otra pantalla). Los filtros viven en la
 * dirección: «Mis pendientes» lleva aquí con el estado puesto (`?estado=enviado`).
 */
export function PantallaPedidos({ filtros }: { filtros: BusquedaPedidos }) {
  const sesion = useSesion()
  const compra = puede(sesion, PERMISOS.pedidoCrear)
  const filtrar = useFiltrosEnUrl<BusquedaPedidos>()
  // Cambiar un filtro regresa a la primera página.
  const [folio, escribirFolio] = useTextoEnUrl(filtros.folio, (f) =>
    filtrar({ folio: f, pagina: undefined }),
  )
  const pagina = (filtros.pagina ?? 1) - 1
  const proveedores = useQuery(consultasCatalogo.proveedores())
  const pedidos = useQuery(
    consultasAbastecimiento.pedidos({
      estados: filtros.estado,
      proveedorId: filtros.proveedor,
      folio: filtros.folio,
      pagina,
    }),
  )
  const activos = [filtros.estado, filtros.proveedor, filtros.folio].filter(Boolean).length
  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Pedidos a proveedor"
        descripcion="Al recibir contra el pedido, lo que llega se aparta para la requisición más urgente."
        accion={
          compra && (
            <EnlaceBoton to="/pedidos/faltantes">
              <ShoppingCart aria-hidden className="size-4" /> Armar pedido
            </EnlaceBoton>
          )
        }
      />
      <BarraFiltros
        etiqueta="Filtros de pedidos"
        activos={activos}
        alLimpiar={() =>
          filtrar({ estado: undefined, proveedor: undefined, folio: undefined, pagina: undefined })
        }
      >
        <Seleccion
          etiqueta="Estado"
          vacio="Todos"
          opciones={Object.entries(ESTADOS_PEDIDO).map(([valor, texto]) => ({ valor, texto }))}
          value={filtros.estado ?? ''}
          onChange={(e) => filtrar({ estado: e.target.value || undefined, pagina: undefined })}
        />
        <Seleccion
          etiqueta="Proveedor"
          vacio="Todos"
          opciones={(proveedores.data ?? []).map((p) => ({ valor: p.id, texto: p.nombre }))}
          value={filtros.proveedor ?? ''}
          onChange={(e) =>
            filtrar({ proveedor: Number(e.target.value) || undefined, pagina: undefined })
          }
        />
        <Campo
          etiqueta="Folio"
          type="search"
          placeholder="PED-2026-000012"
          value={folio}
          onChange={(e) => escribirFolio(e.target.value)}
        />
      </BarraFiltros>
      <Tarjeta className="p-0">
        {pedidos.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(pedidos.error)}</Aviso>
          </div>
        )}
        <Tabla
          filas={pedidos.data}
          clave={(p) => p.id}
          vacio="No hay pedidos con esos filtros."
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
              clase: 'whitespace-nowrap',
            },
            { titulo: 'Proveedor', celda: (p) => p.proveedor },
            { titulo: 'Almacén', celda: (p) => p.almacen },
            { titulo: 'Fecha', celda: (p) => formatearDia(p.fecha), clase: 'whitespace-nowrap' },
            { titulo: 'Entrega', celda: (p) => formatearDia(p.fechaEntrega) },
            { titulo: 'Renglones', celda: (p) => p.renglones, clase: 'text-right' },
            {
              titulo: 'Subtotal',
              celda: (p) => (p.subtotal == null ? '—' : formatearMoneda(p.subtotal)),
              clase: 'text-right whitespace-nowrap',
            },
            { titulo: 'Estado', celda: (p) => <EstadoPedido estado={p.estado} /> },
          ]}
        />
        <Paginacion
          pagina={pagina}
          hayMas={(pedidos.data?.length ?? 0) >= TAMANO_PAGINA}
          alCambiar={(n) => filtrar({ pagina: n > 0 ? n + 1 : undefined })}
        />
      </Tarjeta>
    </div>
  )
}
