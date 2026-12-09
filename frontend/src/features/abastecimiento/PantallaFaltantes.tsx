import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { exigir, mensajeDe } from '@/api/errores'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Boton } from '@/components/ui/boton'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { Insignia } from '@/components/ui/insignia'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { consultasInventario, formatearDia } from '@/features/inventario/consultas'
import { formatearMoneda, formatearNumero } from '@/lib/formato'
import { armarPedido } from './calculos'
import { consultasAbastecimiento, type DatosPedido, type GrupoFaltantes } from './consultas'
import { EditorPedido, type PedidoInicial } from './EditorPedido'

/**
 * Falta comprar (I6, antes arriba de la búsqueda de pedidos): lo autorizado que el almacén no cubre,
 * por proveedor sugerido. Se eligen renglones y se arma el pedido; al guardarlo se abre su ficha.
 */
export function PantallaFaltantes() {
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const [almacen, setAlmacen] = useState('')
  const almacenes = useQuery(consultasInventario.almacenes)
  const grupos = useQuery(
    consultasAbastecimiento.faltantes(undefined, almacen ? Number(almacen) : undefined),
  )
  const [elegidos, setElegidos] = useState<Set<number>>(new Set())
  const [armando, setArmando] = useState<{ grupo: GrupoFaltantes; inicial: PedidoInicial }>()
  const [aviso, setAviso] = useState<string>()

  const crear = useMutation({
    mutationFn: async (datos: DatosPedido) =>
      exigir(await api.POST('/api/v1/pedidos', { body: datos })),
    onSuccess: (p) => {
      void cliente.invalidateQueries({ queryKey: ['faltantes'] })
      void cliente.invalidateQueries({ queryKey: ['pedidos'] })
      void cliente.invalidateQueries({ queryKey: ['requisiciones'] })
      void navegar({ to: '/pedidos/$id', params: { id: String(p.id) } })
    },
  })

  const armar = (grupo: GrupoFaltantes) => {
    const deEste = grupo.faltantes.filter((f) => elegidos.has(f.requisicionLineaId))
    const lista = deEste.length > 0 ? deEste : grupo.faltantes
    const almacenesElegidos = new Set(lista.map((f) => f.almacenId))
    if (almacenesElegidos.size > 1) {
      setAviso('Un pedido llega a un solo almacén: elige faltantes de un mismo almacén.')
      return
    }
    setAviso(undefined)
    setArmando({
      grupo,
      inicial: {
        proveedorId: grupo.proveedorId,
        almacenId: lista[0]?.almacenId,
        renglones: armarPedido(lista),
      },
    })
  }

  if (armando) {
    return (
      <EditorPedido
        titulo={`Pedido a ${armando.grupo.proveedor}`}
        inicial={armando.inicial}
        guardando={crear.isPending}
        error={crear.isError ? mensajeDe(crear.error) : undefined}
        alGuardar={(datos) => crear.mutate(datos)}
        alCancelar={() => setArmando(undefined)}
      />
    )
  }

  const cambiar = (id: number, si: boolean) => {
    const siguiente = new Set(elegidos)
    if (si) siguiente.add(id)
    else siguiente.delete(id)
    setElegidos(siguiente)
  }

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Falta comprar"
        descripcion="Lo que las requisiciones autorizadas necesitan y el almacén no tiene. Elige renglones de un mismo almacén y arma el pedido."
      />
      <BarraFiltros
        etiqueta="Filtros de lo que falta comprar"
        activos={almacen ? 1 : 0}
        alLimpiar={() => setAlmacen('')}
      >
        <Seleccion
          etiqueta="Almacén"
          vacio="Todos"
          opciones={(almacenes.data ?? []).map((a) => ({ valor: a.id, texto: a.clave }))}
          value={almacen}
          onChange={(e) => setAlmacen(e.target.value)}
        />
      </BarraFiltros>
      {grupos.isError && <Aviso>{mensajeDe(grupos.error)}</Aviso>}
      {aviso && <Aviso>{aviso}</Aviso>}
      {grupos.data?.length === 0 && (
        <Tarjeta>
          <p className="text-tenue">
            No falta nada: lo autorizado está apartado, en vale o ya pedido.
          </p>
        </Tarjeta>
      )}
      {grupos.data?.map((grupo) => (
        <Tarjeta key={grupo.proveedorId ?? 'sin'} className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
            <h2 className="font-medium">{grupo.proveedor}</h2>
            <Boton onClick={() => armar(grupo)}>
              <ShoppingCart className="size-4" /> Armar pedido
              {grupo.faltantes.some((f) => elegidos.has(f.requisicionLineaId))
                ? ' con lo elegido'
                : ''}
            </Boton>
          </div>
          <Tabla
            filas={grupo.faltantes}
            clave={(f) => f.requisicionLineaId}
            columnas={[
              {
                titulo: 'Elegir',
                celda: (f) => (
                  <input
                    type="checkbox"
                    className="size-5"
                    aria-label={`Elegir ${f.folio} ${f.unidadObra} ${f.material}`}
                    checked={elegidos.has(f.requisicionLineaId)}
                    onChange={(e) => cambiar(f.requisicionLineaId, e.target.checked)}
                  />
                ),
              },
              {
                titulo: 'Requisición',
                celda: (f) => (
                  <Link
                    to="/requisiciones/$id"
                    params={{ id: String(f.requisicionId) }}
                    className="font-mono text-marca hover:underline"
                  >
                    {f.folio}
                  </Link>
                ),
              },
              {
                titulo: 'Para el',
                celda: (f) => (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    {formatearDia(f.fechaRequerida)}
                    {f.urgente && <Insignia>Urgente</Insignia>}
                  </span>
                ),
              },
              { titulo: 'Lote', celda: (f) => `${f.contrato} ${f.unidadObra}` },
              { titulo: 'Material', celda: (f) => f.material },
              {
                titulo: 'Falta',
                celda: (f) => `${formatearNumero(f.faltante)} ${f.unidadControl}`,
                clase: 'text-right whitespace-nowrap',
              },
              {
                titulo: 'Último precio',
                celda: (f) =>
                  f.precioReferencia == null ? '—' : formatearMoneda(f.precioReferencia),
                clase: 'text-right',
              },
              {
                titulo: 'Sugerido por',
                celda: (f) =>
                  f.origenSugerencia === 'excel'
                    ? 'Histórico (Excel)'
                    : f.origenSugerencia === 'sistema'
                      ? 'Última compra'
                      : '—',
                clase: 'text-tenue',
              },
            ]}
          />
        </Tarjeta>
      ))}
    </div>
  )
}
