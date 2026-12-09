import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Pencil, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { api } from '@/api/cliente'
import { ErrorApi, exigir, mensajeDe } from '@/api/errores'
import { ConRegistro, Ficha, PanelPestana } from '@/components/catalogo/Ficha'
import { Casilla, PaginaFormulario } from '@/components/catalogo/Formulario'
import { Historial } from '@/components/catalogo/Historial'
import { ListaDatos } from '@/components/catalogo/ListaDatos'
import { useAvisoDeLlegada, useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { normalizar } from '@/components/navegacion/buscar'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo } from '@/components/ui/insignia'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { cn } from '@/lib/clases'
import { aTexto, id, texto } from '@/lib/valores'
import { PERMISOS, puede, useSesion } from '@/sesion/sesion'
import { consultas, profundidades, siCoincide, type Paquete } from './consultas'

/**
 * Filtros de la búsqueda de paquetes, en la dirección. `catalogo` es el id del cliente (cobro);
 * sin él, el catálogo propio (destajo y material).
 */
export interface FiltrosPaquetes {
  catalogo?: number
  q?: string
}

const ETIQUETAS_PAQUETE: Record<string, string> = {
  clave: 'Clave',
  nombre: 'Nombre',
  unidad: 'Unidad',
  orden: 'Orden',
  padre_id: 'Dentro de',
  cliente_id: 'Catálogo',
  activo: 'Activo',
}

/**
 * Buscar paquetes (I4): el catálogo propio (destajo y material) o el de un cliente (cobro), en
 * árbol. La clave lleva a la ficha, donde está la equivalencia; el alta es otra pantalla.
 */
export function PantallaPaquetes({ filtros }: { filtros: FiltrosPaquetes }) {
  const sesion = useSesion()
  const aviso = useAvisoDeLlegada()
  const administra = puede(sesion, PERMISOS.administrar)
  const filtrar = useFiltrosEnUrl<FiltrosPaquetes>()
  const [busqueda, escribir] = useTextoEnUrl(filtros.q, (q) => filtrar({ q }))
  const paquetes = useQuery(consultas.paquetes)
  const clientes = useQuery(consultas.clientes)
  const niveles = useMemo(() => profundidades(paquetes.data ?? []), [paquetes.data])
  const delCatalogo = (paquetes.data ?? []).filter((p) =>
    filtros.catalogo === undefined ? p.clienteId == null : p.clienteId === filtros.catalogo,
  )
  const palabras = filtros.q ? normalizar(filtros.q).split(/\s+/) : []
  const visibles = delCatalogo.filter((p) => {
    const textoPaquete = normalizar(`${p.clave} ${p.nombre}`)
    return palabras.every((palabra) => textoPaquete.includes(palabra))
  })

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Paquetes"
        descripcion="El paquete es la unidad con la que se cobra al cliente, se paga destajo y se carga material."
        accion={
          administra && (
            <EnlaceBoton
              to="/paquetes/alta"
              search={filtros.catalogo ? { catalogo: filtros.catalogo } : {}}
            >
              <Plus aria-hidden className="size-4" /> Alta de paquete
            </EnlaceBoton>
          )
        }
      />
      {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      <BarraFiltros
        columnas="md:grid-cols-[1fr_2fr]"
        activos={filtros.q ? 1 : 0}
        alLimpiar={() => filtrar({ q: undefined })}
        resultado={paquetes.data && `${visibles.length} de ${delCatalogo.length} paquetes`}
      >
        <Seleccion
          etiqueta="Catálogo"
          opciones={[
            { valor: 'propio', texto: 'Propio (destajo y material)' },
            ...(clientes.data ?? []).map((c) => ({ valor: c.id, texto: `De ${c.nombre} (cobro)` })),
          ]}
          value={filtros.catalogo === undefined ? 'propio' : String(filtros.catalogo)}
          onChange={(e) =>
            filtrar({
              catalogo: e.target.value === 'propio' ? undefined : Number(e.target.value),
            })
          }
        />
        <Campo
          etiqueta="Buscar"
          type="search"
          placeholder="Clave o nombre"
          value={busqueda}
          onChange={(e) => escribir(e.target.value)}
        />
      </BarraFiltros>

      <Tarjeta className="p-0">
        {paquetes.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(paquetes.error)}</Aviso>
          </div>
        )}
        {paquetes.isSuccess && visibles.length === 0 && (
          <p className="p-6 text-sm text-tenue">
            {delCatalogo.length === 0
              ? 'Este catálogo todavía no tiene paquetes.'
              : 'Ningún paquete coincide con la búsqueda.'}
          </p>
        )}
        <ul aria-label="Paquetes del catálogo" className="divide-y divide-borde">
          {visibles.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-2 px-4 py-2.5 text-sm"
              style={{ paddingLeft: `${1 + (filtros.q ? 0 : (niveles.get(p.id) ?? 0)) * 1.5}rem` }}
            >
              <Link
                to="/paquetes/$id"
                params={{ id: String(p.id) }}
                className="flex min-h-8 flex-1 items-center gap-2 underline-offset-2 hover:underline"
              >
                <span className="font-mono text-tenue">{p.clave}</span>
                <span className={cn('text-marca', (niveles.get(p.id) ?? 0) === 0 && 'font-medium')}>
                  {p.nombre}
                </span>
                {p.unidad && <span className="text-xs text-tenue">({p.unidad})</span>}
              </Link>
              {!p.activo && <EstadoActivo activo={false} />}
            </li>
          ))}
        </ul>
      </Tarjeta>
    </div>
  )
}

type PestanaPaquete = 'datos' | 'equivalencia' | 'historial'

/** Ficha de un paquete (I4): datos, su equivalencia (o dónde se usa, si es propio) e historial. */
export function PantallaPaquete({ id: paqueteId }: { id: number }) {
  const paquetes = useQuery(consultas.paquetes)
  return (
    <ConRegistro
      consulta={paquetes}
      registro={paquetes.data?.find((p) => p.id === paqueteId)}
      volver={{ to: '/paquetes' }}
      textoVolver="Volver a paquetes"
    >
      {(p) => <FichaPaquete paquete={p} todos={paquetes.data ?? []} />}
    </ConRegistro>
  )
}

function FichaPaquete({ paquete, todos }: { paquete: Paquete; todos: Paquete[] }) {
  const sesion = useSesion()
  const administra = puede(sesion, PERMISOS.administrar)
  const niveles = useMemo(() => profundidades(todos), [todos])
  const propios = todos.filter((p) => p.clienteId == null)
  const padre = todos.find((p) => p.id === paquete.padreId)
  const nombre = `${paquete.clave} ${paquete.nombre}`

  return (
    <Ficha<PestanaPaquete>
      titulo={nombre}
      nombre={nombre}
      etiqueta="Ficha del paquete"
      estado={<EstadoActivo activo={paquete.activo} />}
      descripcion={
        paquete.clienteId == null
          ? 'Catálogo propio (destajo y material)'
          : `Catálogo de ${paquete.cliente} (cobro)`
      }
      accion={
        administra && (
          <EnlaceBoton to="/paquetes/$id/editar" params={{ id: String(paquete.id) }}>
            <Pencil aria-hidden className="size-4" /> Editar
          </EnlaceBoton>
        )
      }
      pestanas={[
        { valor: 'datos', texto: 'Datos' },
        {
          valor: 'equivalencia',
          texto: paquete.clienteId == null ? 'Forma parte de' : 'Equivalencia',
        },
        { valor: 'historial', texto: 'Historial' },
      ]}
    >
      {(pestana) => (
        <PanelPestana>
          {pestana === 'datos' && (
            <ListaDatos
              datos={[
                { etiqueta: 'Clave', valor: <span className="font-mono">{paquete.clave}</span> },
                { etiqueta: 'Unidad', valor: paquete.unidad },
                { etiqueta: 'Nombre', valor: paquete.nombre, ancho: true },
                {
                  etiqueta: 'Dentro de',
                  valor: padre ? (
                    <Link
                      to="/paquetes/$id"
                      params={{ id: String(padre.id) }}
                      className="text-marca underline-offset-2 hover:underline"
                    >
                      {padre.clave} {padre.nombre}
                    </Link>
                  ) : (
                    'Ninguno (es una sección)'
                  ),
                },
                { etiqueta: 'Orden', valor: paquete.orden },
              ]}
            />
          )}
          {pestana === 'equivalencia' &&
            (paquete.clienteId == null ? (
              <UsadoEn paquete={paquete} todos={todos} />
            ) : (
              <EquivalenciasDe
                key={paquete.id}
                paquete={paquete}
                propios={propios}
                niveles={niveles}
                administra={administra}
              />
            ))}
          {pestana === 'historial' && (
            <Historial
              entidad="paquetes"
              id={paquete.id}
              etiquetas={ETIQUETAS_PAQUETE}
              valor={(campo, valor) =>
                campo === 'padre_id' ? todos.find((p) => p.id === Number(valor))?.clave : undefined
              }
            />
          )}
        </PanelPestana>
      )}
    </Ficha>
  )
}

/** Alta de paquete (I4), en el catálogo que venía en la búsqueda (`?catalogo=`). */
export function PantallaAltaPaquete({ catalogo }: { catalogo?: number }) {
  useNombreFicha('Nuevo paquete')
  return <FormularioPaquete catalogoInicial={catalogo} />
}

/** Editar un paquete (I4). */
export function PantallaEditarPaquete({ id: paqueteId }: { id: number }) {
  const paquetes = useQuery(consultas.paquetes)
  return (
    <ConRegistro
      consulta={paquetes}
      registro={paquetes.data?.find((p) => p.id === paqueteId)}
      volver={{ to: '/paquetes' }}
      textoVolver="Volver a paquetes"
    >
      {(p) => <EditarPaquete key={p.id} paquete={p} />}
    </ConRegistro>
  )
}

function EditarPaquete({ paquete }: { paquete: Paquete }) {
  useNombreFicha(`${paquete.clave} ${paquete.nombre}`)
  return <FormularioPaquete editando={paquete} catalogoInicial={paquete.clienteId ?? undefined} />
}

function FormularioPaquete({
  editando,
  catalogoInicial,
}: {
  editando?: Paquete
  catalogoInicial?: number
}) {
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const paquetes = useQuery(consultas.paquetes)
  const clientes = useQuery(consultas.clientes)
  const [catalogo, setCatalogo] = useState(aTexto(catalogoInicial))
  const [padre, setPadre] = useState(aTexto(editando?.padreId))
  const [clave, setClave] = useState(editando?.clave ?? '')
  const [nombre, setNombre] = useState(editando?.nombre ?? '')
  const [unidad, setUnidad] = useState(aTexto(editando?.unidad))
  const [orden, setOrden] = useState(aTexto(editando?.orden))
  const [activo, setActivo] = useState(editando?.activo ?? true)
  const clienteId = id(catalogo)
  const niveles = useMemo(() => profundidades(paquetes.data ?? []), [paquetes.data])
  const posiblesPadres = (paquetes.data ?? []).filter(
    (p) => (p.clienteId ?? undefined) === clienteId && p.id !== editando?.id,
  )

  const guardar = useMutation({
    mutationFn: async () => {
      const body = {
        clienteId,
        padreId: id(padre),
        clave: texto(clave) ?? '',
        nombre: texto(nombre) ?? '',
        unidad: texto(unidad),
        orden: texto(orden) ? Number(orden) : undefined,
        activo,
      }
      return editando
        ? exigir(
            await api.PATCH('/api/v1/paquetes/{id}', {
              params: { path: { id: editando.id }, header: siCoincide(editando.version) },
              body,
            }),
          )
        : exigir(await api.POST('/api/v1/paquetes', { body }))
    },
    onSuccess: (guardado) => {
      void cliente.invalidateQueries({ queryKey: consultas.paquetes.queryKey })
      void cliente.invalidateQueries({ queryKey: ['historial', 'paquetes', guardado.id] })
      void navegar({
        to: '/paquetes/$id',
        params: { id: String(guardado.id) },
        state: { aviso: editando ? 'Cambios guardados.' : 'Paquete dado de alta.' },
      })
    },
    onError: (error) => {
      if (error instanceof ErrorApi && error.codigo === 'VERSION_DESACTUALIZADA') {
        void cliente.invalidateQueries({ queryKey: consultas.paquetes.queryKey })
      }
    },
  })
  const errores = guardar.error instanceof ErrorApi ? guardar.error.campos : {}

  return (
    <PaginaFormulario
      titulo={editando ? `Editar ${editando.clave}` : 'Alta de paquete'}
      descripcion="Un paquete sin «Dentro de» es una sección del catálogo."
      etiqueta={editando ? 'Editar paquete' : 'Alta de paquete'}
      alEnviar={() => guardar.mutate()}
      ocupado={guardar.isPending}
      error={guardar.isError ? mensajeDe(guardar.error) : undefined}
      textoGuardar={editando ? 'Guardar cambios' : 'Dar de alta'}
      cancelar={
        editando
          ? { to: '/paquetes/$id', params: { id: String(editando.id) } }
          : { to: '/paquetes', search: clienteId ? { catalogo: clienteId } : {} }
      }
    >
      <Seleccion
        etiqueta="Catálogo"
        opciones={[
          { valor: '', texto: 'Propio (destajo y material)' },
          ...(clientes.data ?? []).map((c) => ({ valor: c.id, texto: `De ${c.nombre} (cobro)` })),
        ]}
        value={catalogo}
        disabled={!!editando}
        onChange={(e) => {
          setCatalogo(e.target.value)
          setPadre('')
        }}
      />
      <Seleccion
        etiqueta="Dentro de"
        vacio="Ninguno (es una sección)"
        opciones={posiblesPadres.map((p) => ({
          valor: p.id,
          texto: `${'· '.repeat(niveles.get(p.id) ?? 0)}${p.clave} ${p.nombre}`,
        }))}
        value={padre}
        onChange={(e) => setPadre(e.target.value)}
      />
      <Campo
        etiqueta="Clave"
        placeholder="2.1"
        value={clave}
        error={errores.clave}
        onChange={(e) => setClave(e.target.value)}
      />
      <Campo
        etiqueta="Unidad (opcional)"
        placeholder="Lote"
        value={unidad}
        onChange={(e) => setUnidad(e.target.value)}
      />
      <div className="md:col-span-2">
        <Campo
          etiqueta="Nombre"
          value={nombre}
          error={errores.nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>
      <Campo
        etiqueta="Orden (opcional)"
        inputMode="numeric"
        ayuda="Para acomodar los paquetes; si no, van por clave"
        value={orden}
        onChange={(e) => setOrden(e.target.value)}
      />
      {editando && <Casilla etiqueta="Activo" checked={activo} alCambiar={setActivo} />}
    </PaginaFormulario>
  )
}

function EquivalenciasDe({
  paquete,
  propios,
  niveles,
  administra,
}: {
  paquete: Paquete
  propios: Paquete[]
  niveles: Map<number, number>
  administra: boolean
}) {
  const cliente = useQueryClient()
  const equivalencias = useQuery(consultas.equivalencias)
  const [elegidos, setElegidos] = useState<Set<number>>()
  const actuales =
    elegidos ??
    new Set(
      (equivalencias.data ?? [])
        .filter((e) => e.paqueteClienteId === paquete.id)
        .map((e) => e.paquetePropioId),
    )

  const guardar = useMutation({
    mutationFn: async () =>
      exigir(
        await api.PUT('/api/v1/paquetes/{id}/equivalencias', {
          params: { path: { id: paquete.id } },
          body: { paquetePropioIds: [...actuales] },
        }),
      ),
    onSuccess: () => {
      setElegidos(undefined)
      void cliente.invalidateQueries({ queryKey: consultas.equivalencias.queryKey })
    },
  })

  const alternar = (propio: number) => {
    const siguiente = new Set(actuales)
    if (siguiente.has(propio)) siguiente.delete(propio)
    else siguiente.add(propio)
    setElegidos(siguiente)
  }

  return (
    <div>
      <p className="text-sm text-tenue">Paquetes propios que lo forman (destajo y material).</p>
      {propios.length === 0 && (
        <p className="mt-3 text-sm text-tenue">
          Primero da de alta paquetes en el catálogo propio.
        </p>
      )}
      <ul className="mt-3 flex max-h-96 flex-col overflow-y-auto">
        {propios.map((p) => (
          <li key={p.id} style={{ paddingLeft: `${(niveles.get(p.id) ?? 0) * 1.25}rem` }}>
            <label className="flex min-h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={actuales.has(p.id)}
                disabled={!administra}
                onChange={() => alternar(p.id)}
              />
              <span className="font-mono text-tenue">{p.clave}</span> {p.nombre}
            </label>
          </li>
        ))}
      </ul>
      {administra && (
        <div className="mt-3 flex flex-col gap-3">
          {guardar.isError && <Aviso>{mensajeDe(guardar.error)}</Aviso>}
          {guardar.isSuccess && <Aviso tipo="exito">Equivalencia guardada.</Aviso>}
          <Boton
            variante="secundario"
            className="self-start"
            disabled={elegidos === undefined || guardar.isPending}
            onClick={() => guardar.mutate()}
          >
            Guardar equivalencia
          </Boton>
        </div>
      )}
    </div>
  )
}

function UsadoEn({ paquete, todos }: { paquete: Paquete; todos: Paquete[] }) {
  const equivalencias = useQuery(consultas.equivalencias)
  const delCliente = (equivalencias.data ?? [])
    .filter((e) => e.paquetePropioId === paquete.id)
    .map((e) => todos.find((p) => p.id === e.paqueteClienteId))
    .filter((p): p is Paquete => p !== undefined)
  return (
    <div>
      <p className="text-sm text-tenue">Forma parte de estos paquetes de cliente:</p>
      {delCliente.length === 0 ? (
        <p className="mt-3 text-sm text-tenue">Ninguno todavía.</p>
      ) : (
        <ul className="mt-3 list-disc pl-5 text-sm">
          {delCliente.map((p) => (
            <li key={p.id}>
              {p.cliente}: <span className="font-mono">{p.clave}</span> {p.nombre}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
