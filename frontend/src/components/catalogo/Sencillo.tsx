import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
  type UseQueryResult,
} from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ErrorApi, mensajeDe } from '@/api/errores'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Tabla, type Columna } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo } from '@/components/ui/insignia'
import { Tarjeta } from '@/components/ui/tarjeta'
import type { Valores } from '@/lib/valores'
import { useSesion, type Sesion } from '@/sesion/sesion'
import { ConRegistro, Ficha, PanelPestana } from './Ficha'
import { CamposFormulario, PaginaFormulario, type CampoFormulario } from './Formulario'
import { Historial } from './Historial'
import { ListaDatos, type Dato } from './ListaDatos'
import type { Destino } from './navegacion'

/** Un registro de catálogo: todos llevan id y versión (If-Match al cambiarlos). */
export interface Registro {
  id: number
  version: number
}

/**
 * Un catálogo sencillo (I4): clientes, frentes, prototipos, unidades, categorías y proveedores.
 * Con su definición salen sus cuatro pantallas: buscar (la tabla), alta, ficha (Datos e
 * Historial) y editar.
 */
export interface DefinicionSencilla<F extends Registro> {
  /** Como en la API de historial: clientes, frentes, proveedores… */
  entidad: string
  /** «cliente», para los textos («Editar cliente»). */
  singular: string
  /** «Nuevo cliente». */
  textoAlta: string
  descripcion?: string
  rutas: {
    buscar: Destino
    alta: Destino
    ficha: (id: number) => Destino
    editar: (id: number) => Destino
  }
  /** La lista completa (son catálogos chicos); es un hook. */
  useLista: () => UseQueryResult<F[]>
  /** Trae un registro por id; sin ella, se busca en la lista. */
  uno?: (id: number) => Promise<F>
  /** Lo que se invalida al guardar. */
  claveConsulta: QueryKey
  /** La primera columna lleva a la ficha. */
  columnas: Columna<F>[]
  nombre: (fila: F) => string
  /** Los campos del formulario (puede consultar opciones, por eso es un hook). */
  useCampos: () => CampoFormulario[]
  inicial: Valores
  aValores: (fila: F) => Valores
  /** Alta si no viene `editando`; cambio con su versión si viene. */
  guardar: (valores: Valores, editando?: F) => Promise<F>
  datos: (fila: F) => Dato[]
  activo: (fila: F) => boolean
  /** Si se puede editar (las unidades del sistema no); por omisión, todos. */
  editable?: (fila: F) => boolean
  /** Por qué no se puede editar, para la ficha. */
  noEditable?: string
  /** Cómo se llaman sus columnas en el historial. */
  etiquetas: Record<string, string>
  /** Cómo mostrar un valor del historial (un id como su nombre); es un hook. */
  useValorHistorial?: () => (campo: string, texto: string) => ReactNode
  puedeEditar: (sesion: Sesion | null) => boolean
}

/** La tabla de un catálogo sencillo; la primera columna lleva a la ficha. */
export function TablaSencilla<F extends Registro>({
  def,
  filas,
  error,
  cargando,
  vacio,
}: {
  def: DefinicionSencilla<F>
  filas: F[] | undefined
  error?: unknown
  cargando?: boolean
  vacio?: string
}) {
  const [primera, ...resto] = def.columnas
  const columnas: Columna<F>[] = primera
    ? [
        {
          ...primera,
          celda: (f) => (
            <Link
              {...def.rutas.ficha(f.id)}
              className="font-medium text-marca underline-offset-2 hover:underline"
            >
              {primera.celda(f)}
            </Link>
          ),
        },
        ...resto,
      ]
    : []
  return (
    <Tarjeta className="p-0">
      {error ? (
        <div className="p-4">
          <Aviso>{mensajeDe(error)}</Aviso>
        </div>
      ) : null}
      {cargando && <p className="p-4 text-sm text-tenue">Cargando…</p>}
      <Tabla filas={filas} columnas={columnas} clave={(f) => f.id} vacio={vacio} />
    </Tarjeta>
  )
}

/** El registro por id: con `uno` si lo hay, si no buscándolo en la lista. */
function useRegistro<F extends Registro>(def: DefinicionSencilla<F>, id: number) {
  const lista = def.useLista()
  const uno = useQuery({
    queryKey: [...def.claveConsulta, id],
    queryFn: () => def.uno!(id),
    enabled: !!def.uno,
  })
  return def.uno
    ? { consulta: uno, registro: uno.data }
    : { consulta: lista, registro: lista.data?.find((f) => f.id === id) }
}

/** Alta de un catálogo sencillo: al guardar lleva a la ficha del nuevo registro. */
export function AltaSencilla<F extends Registro>({ def }: { def: DefinicionSencilla<F> }) {
  useNombreFicha(def.textoAlta)
  return <FormularioSencillo def={def} />
}

/** Editar un registro de un catálogo sencillo. */
export function EditarSencilla<F extends Registro>({
  def,
  id,
}: {
  def: DefinicionSencilla<F>
  id: number
}) {
  const { consulta, registro } = useRegistro(def, id)
  return (
    <ConRegistro
      consulta={consulta}
      registro={registro}
      volver={def.rutas.buscar}
      textoVolver="Volver a la búsqueda"
    >
      {(f) =>
        (def.editable?.(f) ?? true) ? (
          <EditarRegistro key={f.id} def={def} registro={f} />
        ) : (
          <Aviso>{def.noEditable ?? 'Este registro no se puede cambiar.'}</Aviso>
        )
      }
    </ConRegistro>
  )
}

function EditarRegistro<F extends Registro>({
  def,
  registro,
}: {
  def: DefinicionSencilla<F>
  registro: F
}) {
  useNombreFicha(def.nombre(registro))
  return <FormularioSencillo def={def} editando={registro} />
}

function FormularioSencillo<F extends Registro>({
  def,
  editando,
}: {
  def: DefinicionSencilla<F>
  editando?: F
}) {
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const campos = def.useCampos()
  const [valores, setValores] = useState<Valores>(() =>
    editando ? { ...def.inicial, ...def.aValores(editando) } : def.inicial,
  )
  const guardar = useMutation({
    mutationFn: () => def.guardar(valores, editando),
    onSuccess: (guardado) => {
      void cliente.invalidateQueries({ queryKey: def.claveConsulta })
      void cliente.invalidateQueries({ queryKey: ['historial', def.entidad, guardado.id] })
      void navegar({
        ...def.rutas.ficha(guardado.id),
        state: { aviso: editando ? 'Cambios guardados.' : 'Alta guardada.' },
      })
    },
    onError: (error) => {
      if (error instanceof ErrorApi && error.codigo === 'VERSION_DESACTUALIZADA') {
        void cliente.invalidateQueries({ queryKey: def.claveConsulta })
      }
    },
  })
  const errores = guardar.error instanceof ErrorApi ? guardar.error.campos : {}

  return (
    <PaginaFormulario
      titulo={editando ? `Editar ${def.singular}: ${def.nombre(editando)}` : def.textoAlta}
      descripcion={def.descripcion}
      etiqueta={editando ? `Editar ${def.singular}` : def.textoAlta}
      alEnviar={() => guardar.mutate()}
      ocupado={guardar.isPending}
      error={guardar.isError ? mensajeDe(guardar.error) : undefined}
      textoGuardar={editando ? 'Guardar cambios' : 'Dar de alta'}
      cancelar={editando ? def.rutas.ficha(editando.id) : def.rutas.buscar}
    >
      <CamposFormulario
        campos={campos}
        valores={valores}
        errores={errores}
        editando={!!editando}
        alCambiar={(nombre, valor) => setValores((v) => ({ ...v, [nombre]: valor }))}
      />
    </PaginaFormulario>
  )
}

type PestanaSencilla = 'datos' | 'historial'

/** Ficha de un catálogo sencillo: Datos e Historial; «Editar» si puede editar. */
export function FichaSencilla<F extends Registro>({
  def,
  id,
}: {
  def: DefinicionSencilla<F>
  id: number
}) {
  const { consulta, registro } = useRegistro(def, id)
  return (
    <ConRegistro
      consulta={consulta}
      registro={registro}
      volver={def.rutas.buscar}
      textoVolver="Volver a la búsqueda"
    >
      {(f) => <FichaRegistro def={def} registro={f} />}
    </ConRegistro>
  )
}

function FichaRegistro<F extends Registro>({
  def,
  registro,
}: {
  def: DefinicionSencilla<F>
  registro: F
}) {
  const sesion = useSesion()
  const valorHistorial = (def.useValorHistorial ?? sinValor)()
  const nombre = def.nombre(registro)
  const editable = def.editable?.(registro) ?? true
  return (
    <Ficha<PestanaSencilla>
      titulo={nombre}
      nombre={nombre}
      etiqueta={`Ficha: ${def.singular}`}
      estado={<EstadoActivo activo={def.activo(registro)} />}
      descripcion={editable ? undefined : def.noEditable}
      accion={
        def.puedeEditar(sesion) &&
        editable && (
          <EnlaceBoton {...def.rutas.editar(registro.id)}>
            <Pencil aria-hidden className="size-4" /> Editar
          </EnlaceBoton>
        )
      }
      pestanas={[
        { valor: 'datos', texto: 'Datos' },
        { valor: 'historial', texto: 'Historial' },
      ]}
    >
      {(pestana) => (
        <PanelPestana>
          {pestana === 'datos' ? (
            <ListaDatos datos={def.datos(registro)} />
          ) : (
            <Historial
              entidad={def.entidad}
              id={registro.id}
              etiquetas={def.etiquetas}
              valor={valorHistorial}
            />
          )}
        </PanelPestana>
      )}
    </Ficha>
  )
}

const sinValor = () => () => undefined
