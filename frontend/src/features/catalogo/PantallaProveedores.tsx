import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { api } from '@/api/cliente'
import { exigir } from '@/api/errores'
import {
  a,
  useAvisoDeLlegada,
  useFiltrosEnUrl,
  useTextoEnUrl,
} from '@/components/catalogo/navegacion'
import {
  AltaSencilla,
  EditarSencilla,
  FichaSencilla,
  TablaSencilla,
  type DefinicionSencilla,
} from '@/components/catalogo/Sencillo'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo } from '@/components/ui/insignia'
import { siCoincide } from '@/features/estructura/consultas'
import { aTexto, casilla, numero, texto } from '@/lib/valores'
import { PERMISOS, puede } from '@/sesion/sesion'
import { consultasCatalogo, type Proveedor } from './consultas'

const TASAS = [
  { valor: '0.16', texto: '16 %' },
  { valor: '0.08', texto: '8 % (región fronteriza)' },
  { valor: '0', texto: '0 %' },
]

const tasa = (p: Proveedor) => (p.tasaIva == null ? null : `${Math.round(p.tasaIva * 100)} %`)

const PROVEEDORES: DefinicionSencilla<Proveedor> = {
  entidad: 'proveedores',
  singular: 'proveedor',
  textoAlta: 'Alta de proveedor',
  descripcion: 'Con RFC para no repetirlos y la tasa de IVA con la que facturan.',
  rutas: {
    buscar: a('/proveedores'),
    alta: a('/proveedores/alta'),
    ficha: (n) => a('/proveedores/$id', { id: String(n) }),
    editar: (n) => a('/proveedores/$id/editar', { id: String(n) }),
  },
  useLista: () => useQuery(consultasCatalogo.proveedores()),
  uno: async (id) =>
    exigir(await api.GET('/api/v1/proveedores/{id}', { params: { path: { id } } })),
  claveConsulta: ['proveedores'],
  columnas: [
    { titulo: 'Nombre', celda: (p) => p.nombre },
    { titulo: 'RFC', celda: (p) => <span className="font-mono">{p.rfc ?? '—'}</span> },
    {
      titulo: 'Contacto',
      celda: (p) => [p.contacto, p.telefono].filter(Boolean).join(' · ') || '—',
    },
    { titulo: 'IVA', celda: (p) => tasa(p) ?? '—' },
    {
      titulo: 'Crédito',
      celda: (p) => (p.diasCredito == null ? '—' : `${p.diasCredito} días`),
    },
    { titulo: 'Estado', celda: (p) => <EstadoActivo activo={p.activo} /> },
  ],
  nombre: (p) => p.nombre,
  useCampos: () => [
    { nombre: 'nombre', etiqueta: 'Nombre o razón social', ancho: true },
    { nombre: 'rfc', etiqueta: 'RFC (opcional)' },
    { nombre: 'contacto', etiqueta: 'Contacto (opcional)' },
    { nombre: 'telefono', etiqueta: 'Teléfono (opcional)' },
    { nombre: 'correo', etiqueta: 'Correo (opcional)' },
    {
      nombre: 'tasaIva',
      etiqueta: 'IVA',
      tipo: 'seleccion',
      vacio: 'Sin definir',
      opciones: TASAS,
    },
    { nombre: 'diasCredito', etiqueta: 'Días de crédito (opcional)', tipo: 'numero' },
    { nombre: 'activo', etiqueta: 'Activo', tipo: 'casilla', soloEdicion: true },
  ],
  inicial: {
    nombre: '',
    rfc: '',
    contacto: '',
    telefono: '',
    correo: '',
    tasaIva: '0.16',
    diasCredito: '',
    activo: true,
  },
  aValores: (p) => ({
    nombre: p.nombre,
    rfc: aTexto(p.rfc),
    contacto: aTexto(p.contacto),
    telefono: aTexto(p.telefono),
    correo: aTexto(p.correo),
    tasaIva: aTexto(p.tasaIva),
    diasCredito: aTexto(p.diasCredito),
    activo: p.activo,
  }),
  guardar: async (v, editando) => {
    const body = {
      nombre: texto(v.nombre) ?? '',
      rfc: texto(v.rfc),
      contacto: texto(v.contacto),
      telefono: texto(v.telefono),
      correo: texto(v.correo),
      tasaIva: numero(v.tasaIva),
      diasCredito: numero(v.diasCredito),
      activo: casilla(v.activo),
    }
    return editando
      ? exigir(
          await api.PATCH('/api/v1/proveedores/{id}', {
            params: { path: { id: editando.id }, header: siCoincide(editando.version) },
            body,
          }),
        )
      : exigir(await api.POST('/api/v1/proveedores', { body }))
  },
  datos: (p) => [
    { etiqueta: 'Nombre o razón social', valor: p.nombre, ancho: true },
    { etiqueta: 'RFC', valor: p.rfc && <span className="font-mono">{p.rfc}</span> },
    { etiqueta: 'Contacto', valor: p.contacto },
    { etiqueta: 'Teléfono', valor: p.telefono },
    { etiqueta: 'Correo', valor: p.correo },
    { etiqueta: 'IVA', valor: tasa(p) },
    { etiqueta: 'Días de crédito', valor: p.diasCredito == null ? null : `${p.diasCredito} días` },
  ],
  activo: (p) => p.activo,
  etiquetas: {
    nombre: 'Nombre',
    rfc: 'RFC',
    contacto: 'Contacto',
    telefono: 'Teléfono',
    correo: 'Correo',
    tasa_iva: 'IVA',
    dias_credito: 'Días de crédito',
    activo: 'Activo',
  },
  puedeEditar: (s) => puede(s, PERMISOS.catalogoEditar),
}

export interface FiltrosProveedores {
  q?: string
}

/**
 * Buscar proveedores (I4): por nombre o RFC. El nombre lleva a la ficha; el alta es otra pantalla.
 */
export function PantallaProveedores({ filtros }: { filtros: FiltrosProveedores }) {
  const aviso = useAvisoDeLlegada()
  const filtrar = useFiltrosEnUrl<FiltrosProveedores>()
  const [busqueda, escribir] = useTextoEnUrl(filtros.q, (q) => filtrar({ q }))
  const consulta = useQuery(consultasCatalogo.proveedores(filtros.q))
  const total = consulta.data?.length ?? 0

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Proveedores"
        descripcion={PROVEEDORES.descripcion}
        accion={
          <EnlaceBoton to="/proveedores/alta">
            <Plus aria-hidden className="size-4" /> Alta de proveedor
          </EnlaceBoton>
        }
      />
      {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      <div className="max-w-md">
        <BarraFiltros
          columnas="grid-cols-1"
          activos={filtros.q ? 1 : 0}
          alLimpiar={() => filtrar({ q: undefined })}
          resultado={consulta.data && `${total} ${total === 1 ? 'proveedor' : 'proveedores'}`}
        >
          <Campo
            etiqueta="Buscar"
            type="search"
            placeholder="Nombre o RFC"
            value={busqueda}
            onChange={(e) => escribir(e.target.value)}
          />
        </BarraFiltros>
      </div>
      <TablaSencilla
        def={PROVEEDORES}
        filas={consulta.data}
        error={consulta.error}
        cargando={consulta.isPending}
        vacio={filtros.q ? 'Ningún proveedor coincide.' : 'Todavía no hay proveedores.'}
      />
    </div>
  )
}

/** Alta de proveedor (I4). */
export const PantallaAltaProveedor = () => <AltaSencilla def={PROVEEDORES} />

/** Ficha de un proveedor (I4): Datos e Historial. */
export const PantallaProveedor = ({ id }: { id: number }) => (
  <FichaSencilla def={PROVEEDORES} id={id} />
)

/** Editar un proveedor (I4). */
export const PantallaEditarProveedor = ({ id }: { id: number }) => (
  <EditarSencilla def={PROVEEDORES} id={id} />
)
