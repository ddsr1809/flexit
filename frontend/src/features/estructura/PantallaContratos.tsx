import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { mensajeDe } from '@/api/errores'
import { useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { normalizar } from '@/components/navegacion/buscar'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { Insignia } from '@/components/ui/insignia'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { PERMISOS, puede, useSesion } from '@/sesion/sesion'
import { consultas, vigencia, type Contrato } from './consultas'

const ESTADOS = [
  { valor: 'activo', texto: 'Activos' },
  { valor: 'terminado', texto: 'Terminados' },
  { valor: 'cancelado', texto: 'Cancelados' },
]

export const EstadoContrato = ({ estado }: { estado: string }) => (
  <Insignia tono={estado === 'activo' ? 'exito' : 'apagado'}>
    {estado.charAt(0).toUpperCase() + estado.slice(1)}
  </Insignia>
)

/** Filtros de la búsqueda de contratos, en la dirección. Sin estado: los activos. */
export interface FiltrosContratos {
  estado?: 'todos' | 'terminado' | 'cancelado'
  q?: string
}

const coincide = (c: Contrato, q: string | undefined) => {
  if (!q) return true
  const texto = normalizar(
    [c.codigo, c.cliente, c.frente, c.numeroObra, c.descripcion].filter(Boolean).join(' '),
  )
  return normalizar(q)
    .split(/\s+/)
    .every((p) => texto.includes(p))
}

/**
 * Buscar contratos (I4): solo filtros y tabla, con el alcance del usuario (el residente, solo los
 * suyos). El código lleva a la ficha; el alta es otra pantalla.
 */
export function PantallaContratos({ filtros }: { filtros: FiltrosContratos }) {
  const sesion = useSesion()
  const filtrar = useFiltrosEnUrl<FiltrosContratos>()
  const [texto, escribir] = useTextoEnUrl(filtros.q, (q) => filtrar({ q }))
  const estado = filtros.estado ?? 'activo'
  const contratos = useQuery(consultas.contratos(estado === 'todos' ? undefined : estado))
  const administra = puede(sesion, PERMISOS.administrar)
  const veTodo = puede(sesion, PERMISOS.estructuraVerTodo)
  const filas = contratos.data?.filter((c) => coincide(c, filtros.q))
  const activos = (filtros.q ? 1 : 0) + (filtros.estado ? 1 : 0)

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Contratos"
        descripcion={
          veTodo ? 'Cada contrato es un centro de costo.' : 'Los contratos que tienes asignados.'
        }
        accion={
          administra && (
            <EnlaceBoton to="/contratos/alta">
              <Plus aria-hidden className="size-4" /> Nuevo contrato
            </EnlaceBoton>
          )
        }
      />

      <BarraFiltros
        columnas="md:grid-cols-[2fr_1fr]"
        activos={activos}
        alLimpiar={() => filtrar({ q: undefined, estado: undefined })}
        resultado={filas && `${filas.length} ${filas.length === 1 ? 'contrato' : 'contratos'}`}
      >
        <Campo
          etiqueta="Buscar"
          type="search"
          placeholder="Código, cliente, frente o no. de obra"
          value={texto}
          onChange={(e) => escribir(e.target.value)}
        />
        <Seleccion
          etiqueta="Mostrar"
          opciones={[...ESTADOS, { valor: 'todos', texto: 'Todos' }]}
          value={estado}
          onChange={(e) =>
            filtrar({
              estado:
                e.target.value === 'activo'
                  ? undefined
                  : (e.target.value as FiltrosContratos['estado']),
            })
          }
        />
      </BarraFiltros>

      <Tarjeta className="p-0">
        {contratos.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(contratos.error)}</Aviso>
          </div>
        )}
        {contratos.isPending && <p className="p-4 text-sm text-tenue">Cargando…</p>}
        <Tabla
          filas={filas}
          clave={(c) => c.id}
          vacio={
            veTodo
              ? 'No hay contratos con esos filtros.'
              : 'No tienes contratos asignados. Pide a administración que te asigne.'
          }
          columnas={[
            {
              titulo: 'Código',
              celda: (c) => (
                <Link
                  to="/contratos/$contratoId"
                  params={{ contratoId: String(c.id) }}
                  className="font-mono font-medium text-marca underline-offset-2 hover:underline"
                >
                  {c.codigo}
                </Link>
              ),
            },
            { titulo: 'Cliente', celda: (c) => c.cliente },
            { titulo: 'Frente', celda: (c) => c.frente ?? '—' },
            {
              titulo: 'No. obra',
              celda: (c) => <span className="font-mono">{c.numeroObra ?? '—'}</span>,
            },
            { titulo: 'Vigencia', celda: vigencia, clase: 'whitespace-nowrap' },
            { titulo: 'Unidades', celda: (c) => c.unidades, clase: 'text-right' },
            { titulo: 'Estado', celda: (c) => <EstadoContrato estado={c.estado} /> },
          ]}
        />
      </Tarjeta>
    </div>
  )
}
