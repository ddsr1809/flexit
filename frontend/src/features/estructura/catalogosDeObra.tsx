import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/cliente'
import { exigir } from '@/api/errores'
import { a } from '@/components/catalogo/navegacion'
import type { DefinicionSencilla } from '@/components/catalogo/Sencillo'
import { EstadoActivo, Insignia } from '@/components/ui/insignia'
import { consultasCatalogo, type Categoria, type UnidadMedida } from '@/features/catalogo/consultas'
import { aTexto, casilla, id, texto } from '@/lib/valores'
import { PERMISOS, puede } from '@/sesion/sesion'
import { consultas, siCoincide, type Cliente, type Frente, type Prototipo } from './consultas'
import type { TipoCatalogo } from './tiposCatalogo'

const rutas = (tipo: TipoCatalogo) => ({
  buscar: a('/catalogos', undefined, tipo === 'clientes' ? {} : { vista: tipo }),
  alta: a('/catalogos/$tipo/alta', { tipo }),
  ficha: (n: number) => a('/catalogos/$tipo/$id', { tipo, id: String(n) }),
  editar: (n: number) => a('/catalogos/$tipo/$id/editar', { tipo, id: String(n) }),
})

const MAGNITUDES = [
  { valor: 'conteo', texto: 'Conteo (pieza, caja, saco…)' },
  { valor: 'masa', texto: 'Masa' },
  { valor: 'volumen', texto: 'Volumen' },
  { valor: 'longitud', texto: 'Longitud' },
  { valor: 'superficie', texto: 'Superficie' },
]

const ACTIVO = { activo: 'Activo', activa: 'Activa' }

const clientes: DefinicionSencilla<Cliente> = {
  entidad: 'clientes',
  singular: 'cliente',
  textoAlta: 'Nuevo cliente',
  descripcion: 'Quien paga la obra: Ruba, gobierno, una cadena.',
  rutas: rutas('clientes'),
  useLista: () => useQuery(consultas.clientes),
  claveConsulta: consultas.clientes.queryKey,
  columnas: [
    { titulo: 'Nombre', celda: (c) => c.nombre },
    { titulo: 'RFC', celda: (c) => <span className="font-mono">{c.rfc ?? '—'}</span> },
    { titulo: 'Estado', celda: (c) => <EstadoActivo activo={c.activo} /> },
  ],
  nombre: (c) => c.nombre,
  useCampos: () => [
    { nombre: 'nombre', etiqueta: 'Nombre' },
    { nombre: 'rfc', etiqueta: 'RFC (opcional)' },
    { nombre: 'activo', etiqueta: 'Activo', tipo: 'casilla', soloEdicion: true },
  ],
  inicial: { nombre: '', rfc: '', activo: true },
  aValores: (c) => ({ nombre: c.nombre, rfc: aTexto(c.rfc), activo: c.activo }),
  guardar: async (v, editando) => {
    const body = { nombre: texto(v.nombre) ?? '', rfc: texto(v.rfc), activo: casilla(v.activo) }
    return editando
      ? exigir(
          await api.PATCH('/api/v1/clientes/{id}', {
            params: { path: { id: editando.id }, header: siCoincide(editando.version) },
            body,
          }),
        )
      : exigir(await api.POST('/api/v1/clientes', { body }))
  },
  datos: (c) => [
    { etiqueta: 'Nombre', valor: c.nombre },
    { etiqueta: 'RFC', valor: c.rfc && <span className="font-mono">{c.rfc}</span> },
  ],
  activo: (c) => c.activo,
  etiquetas: { nombre: 'Nombre', rfc: 'RFC', ...ACTIVO },
  puedeEditar: (s) => puede(s, PERMISOS.administrar),
}

const frentes: DefinicionSencilla<Frente> = {
  entidad: 'frentes',
  singular: 'frente',
  textoAlta: 'Nuevo frente',
  descripcion:
    'Fraccionamiento u obra de un cliente. La clave corta (CORCELES) encabeza las claves de lote al importar.',
  rutas: rutas('frentes'),
  useLista: () => useQuery(consultas.frentes),
  claveConsulta: consultas.frentes.queryKey,
  columnas: [
    { titulo: 'Nombre', celda: (f) => f.nombre },
    { titulo: 'Clave', celda: (f) => <span className="font-mono">{f.clave}</span> },
    { titulo: 'Cliente', celda: (f) => f.cliente },
    { titulo: 'Estado', celda: (f) => <EstadoActivo activo={f.activo} /> },
  ],
  nombre: (f) => f.nombre,
  useCampos: () => {
    const lista = useQuery(consultas.clientes)
    return [
      {
        nombre: 'clienteId',
        etiqueta: 'Cliente',
        tipo: 'seleccion',
        vacio: 'Elige el cliente',
        opciones: (lista.data ?? []).map((c) => ({ valor: c.id, texto: c.nombre })),
      },
      { nombre: 'clave', etiqueta: 'Clave corta', ayuda: 'De 2 a 12 letras o números' },
      { nombre: 'nombre', etiqueta: 'Nombre' },
      { nombre: 'activo', etiqueta: 'Activo', tipo: 'casilla', soloEdicion: true },
    ]
  },
  inicial: { clienteId: '', clave: '', nombre: '', activo: true },
  aValores: (f) => ({
    clienteId: String(f.clienteId),
    clave: f.clave,
    nombre: f.nombre,
    activo: f.activo,
  }),
  guardar: async (v, editando) => {
    const body = {
      clienteId: id(v.clienteId) ?? 0,
      clave: texto(v.clave) ?? '',
      nombre: texto(v.nombre) ?? '',
      activo: casilla(v.activo),
    }
    return editando
      ? exigir(
          await api.PATCH('/api/v1/frentes/{id}', {
            params: { path: { id: editando.id }, header: siCoincide(editando.version) },
            body,
          }),
        )
      : exigir(await api.POST('/api/v1/frentes', { body }))
  },
  datos: (f) => [
    { etiqueta: 'Nombre', valor: f.nombre },
    { etiqueta: 'Clave corta', valor: <span className="font-mono">{f.clave}</span> },
    { etiqueta: 'Cliente', valor: f.cliente },
  ],
  activo: (f) => f.activo,
  etiquetas: { nombre: 'Nombre', clave: 'Clave corta', cliente_id: 'Cliente', ...ACTIVO },
  useValorHistorial: () => {
    const lista = useQuery(consultas.clientes)
    return (campo, valor) =>
      campo === 'cliente_id' ? lista.data?.find((c) => c.id === Number(valor))?.nombre : undefined
  },
  puedeEditar: (s) => puede(s, PERMISOS.administrar),
}

const prototipos: DefinicionSencilla<Prototipo> = {
  entidad: 'prototipos',
  singular: 'prototipo',
  textoAlta: 'Nuevo prototipo',
  descripcion: 'Modelos de vivienda. Cada lote lleva su prototipo.',
  rutas: rutas('prototipos'),
  useLista: () => useQuery(consultas.prototipos),
  claveConsulta: consultas.prototipos.queryKey,
  columnas: [
    { titulo: 'Clave', celda: (p) => <span className="font-mono">{p.clave}</span> },
    { titulo: 'Nombre', celda: (p) => p.nombre },
    { titulo: 'Descripción', celda: (p) => p.descripcion ?? '—' },
    { titulo: 'Estado', celda: (p) => <EstadoActivo activo={p.activo} /> },
  ],
  nombre: (p) => p.clave,
  useCampos: () => [
    { nombre: 'clave', etiqueta: 'Clave', ayuda: 'Como P-65' },
    { nombre: 'nombre', etiqueta: 'Nombre' },
    { nombre: 'descripcion', etiqueta: 'Descripción (opcional)', ancho: true },
    { nombre: 'activo', etiqueta: 'Activo', tipo: 'casilla', soloEdicion: true },
  ],
  inicial: { clave: '', nombre: '', descripcion: '', activo: true },
  aValores: (p) => ({
    clave: p.clave,
    nombre: p.nombre,
    descripcion: aTexto(p.descripcion),
    activo: p.activo,
  }),
  guardar: async (v, editando) => {
    const body = {
      clave: texto(v.clave) ?? '',
      nombre: texto(v.nombre) ?? '',
      descripcion: texto(v.descripcion),
      activo: casilla(v.activo),
    }
    return editando
      ? exigir(
          await api.PATCH('/api/v1/prototipos/{id}', {
            params: { path: { id: editando.id }, header: siCoincide(editando.version) },
            body,
          }),
        )
      : exigir(await api.POST('/api/v1/prototipos', { body }))
  },
  datos: (p) => [
    { etiqueta: 'Clave', valor: <span className="font-mono">{p.clave}</span> },
    { etiqueta: 'Nombre', valor: p.nombre },
    { etiqueta: 'Descripción', valor: p.descripcion, ancho: true },
  ],
  activo: (p) => p.activo,
  etiquetas: { clave: 'Clave', nombre: 'Nombre', descripcion: 'Descripción', ...ACTIVO },
  puedeEditar: (s) => puede(s, PERMISOS.administrar),
}

const unidades: DefinicionSencilla<UnidadMedida> = {
  entidad: 'unidades-medida',
  singular: 'unidad de medida',
  textoAlta: 'Nueva unidad',
  descripcion:
    'Agrega una propia solo si ninguna del sistema sirve. Las conversiones de un material (1 caja = 4 piezas) se capturan en su ficha.',
  rutas: rutas('unidades'),
  useLista: () => useQuery(consultasCatalogo.unidades),
  claveConsulta: consultasCatalogo.unidades.queryKey,
  columnas: [
    { titulo: 'Clave', celda: (u) => <span className="font-mono">{u.clave}</span> },
    { titulo: 'Nombre', celda: (u) => u.nombre },
    { titulo: 'Magnitud', celda: (u) => u.magnitud },
    { titulo: 'Fracciones', celda: (u) => (u.fraccionable ? 'Sí' : 'No') },
    {
      titulo: 'Origen',
      celda: (u) =>
        u.delSistema ? (
          <Insignia>Del sistema</Insignia>
        ) : (
          <Insignia tono="apagado">Propia</Insignia>
        ),
    },
  ],
  nombre: (u) => `${u.clave} · ${u.nombre}`,
  useCampos: () => [
    { nombre: 'clave', etiqueta: 'Clave', ayuda: 'De 1 a 6 letras, como JGO' },
    { nombre: 'nombre', etiqueta: 'Nombre' },
    { nombre: 'magnitud', etiqueta: 'Magnitud', tipo: 'seleccion', opciones: MAGNITUDES },
    { nombre: 'fraccionable', etiqueta: 'Admite fracciones (0.5)', tipo: 'casilla' },
    { nombre: 'activa', etiqueta: 'Activa', tipo: 'casilla', soloEdicion: true },
  ],
  inicial: { clave: '', nombre: '', magnitud: 'conteo', fraccionable: false, activa: true },
  aValores: (u) => ({
    clave: u.clave,
    nombre: u.nombre,
    magnitud: u.magnitud,
    fraccionable: u.fraccionable,
    activa: u.activa,
  }),
  guardar: async (v, editando) => {
    const body = {
      clave: texto(v.clave) ?? '',
      nombre: texto(v.nombre) ?? '',
      magnitud: texto(v.magnitud) ?? 'conteo',
      fraccionable: casilla(v.fraccionable),
      activa: casilla(v.activa),
    }
    return editando
      ? exigir(
          await api.PATCH('/api/v1/unidades-medida/{id}', {
            params: { path: { id: editando.id }, header: siCoincide(editando.version) },
            body,
          }),
        )
      : exigir(await api.POST('/api/v1/unidades-medida', { body }))
  },
  datos: (u) => [
    { etiqueta: 'Clave', valor: <span className="font-mono">{u.clave}</span> },
    { etiqueta: 'Nombre', valor: u.nombre },
    { etiqueta: 'Magnitud', valor: MAGNITUDES.find((m) => m.valor === u.magnitud)?.texto },
    { etiqueta: 'Admite fracciones', valor: u.fraccionable ? 'Sí' : 'No' },
    { etiqueta: 'Origen', valor: u.delSistema ? 'Del sistema' : 'Propia de la empresa' },
  ],
  activo: (u) => u.activa,
  editable: (u) => !u.delSistema,
  noEditable: 'Es del sistema: no se cambia.',
  etiquetas: {
    clave: 'Clave',
    nombre: 'Nombre',
    magnitud: 'Magnitud',
    fraccionable: 'Admite fracciones',
    ...ACTIVO,
  },
  puedeEditar: (s) => puede(s, PERMISOS.catalogoEditar),
}

const categorias: DefinicionSencilla<Categoria> = {
  entidad: 'categorias',
  singular: 'categoría',
  textoAlta: 'Nueva categoría',
  descripcion: 'Agrupan los materiales para buscarlos y para los reportes.',
  rutas: rutas('categorias'),
  useLista: () => useQuery(consultasCatalogo.categorias),
  claveConsulta: consultasCatalogo.categorias.queryKey,
  columnas: [
    { titulo: 'Nombre', celda: (c) => c.nombre },
    { titulo: 'Estado', celda: (c) => <EstadoActivo activo={c.activa} /> },
  ],
  nombre: (c) => c.nombre,
  useCampos: () => [
    { nombre: 'nombre', etiqueta: 'Nombre' },
    { nombre: 'activa', etiqueta: 'Activa', tipo: 'casilla', soloEdicion: true },
  ],
  inicial: { nombre: '', activa: true },
  aValores: (c) => ({ nombre: c.nombre, activa: c.activa }),
  guardar: async (v, editando) => {
    const body = { nombre: texto(v.nombre) ?? '', activa: casilla(v.activa) }
    return editando
      ? exigir(
          await api.PATCH('/api/v1/categorias/{id}', {
            params: { path: { id: editando.id }, header: siCoincide(editando.version) },
            body,
          }),
        )
      : exigir(await api.POST('/api/v1/categorias', { body }))
  },
  datos: (c) => [{ etiqueta: 'Nombre', valor: c.nombre }],
  activo: (c) => c.activa,
  etiquetas: { nombre: 'Nombre', ...ACTIVO },
  puedeEditar: (s) => puede(s, PERMISOS.catalogoEditar),
}

/** Definición de cada catálogo de obra. */
export const CATALOGOS_DE_OBRA = {
  clientes,
  frentes,
  prototipos,
  unidades,
  categorias,
} satisfies Record<TipoCatalogo, unknown>

/** Nombre de cada pestaña. */
export const NOMBRE_CATALOGO: Record<TipoCatalogo, string> = {
  clientes: 'Clientes',
  frentes: 'Frentes',
  prototipos: 'Prototipos',
  unidades: 'Unidades de medida',
  categorias: 'Categorías',
}
