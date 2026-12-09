import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Pencil } from 'lucide-react'
import { ConRegistro, Ficha, PanelPestana } from '@/components/catalogo/Ficha'
import { Historial } from '@/components/catalogo/Historial'
import { ListaDatos } from '@/components/catalogo/ListaDatos'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo } from '@/components/ui/insignia'
import type { AccionMenu } from '@/components/ui/menu-acciones'
import { formatearMoneda } from '@/lib/formato'
import { PERMISOS, puede, puedeAlguno, useSesion } from '@/sesion/sesion'
import { Conversiones } from './Conversiones'
import { consultasCatalogo, ETIQUETAS_MATERIAL, type Material } from './consultas'
import { FormularioMaterial } from './FormularioMaterial'

type Pestana = 'datos' | 'conversiones' | 'historial'

/** Ficha de un material (I4): datos, conversiones e historial; desde aquí, su kárdex. */
export function PantallaMaterial({ id }: { id: number }) {
  const material = useQuery(consultasCatalogo.material(id))
  return (
    <ConRegistro
      consulta={material}
      registro={material.data}
      volver={{ to: '/materiales' }}
      textoVolver="Volver a materiales"
    >
      {(m) => <FichaMaterial material={m} />}
    </ConRegistro>
  )
}

/** Alta de material (I4). */
export function PantallaAltaMaterial() {
  return <FormularioMaterial />
}

/** Editar un material (I4). */
export function PantallaEditarMaterial({ id }: { id: number }) {
  const material = useQuery(consultasCatalogo.material(id))
  return (
    <ConRegistro
      consulta={material}
      registro={material.data}
      volver={{ to: '/materiales' }}
      textoVolver="Volver a materiales"
    >
      {(m) => <FormularioMaterial key={m.id} material={m} />}
    </ConRegistro>
  )
}

function FichaMaterial({ material }: { material: Material }) {
  const sesion = useSesion()
  const navegar = useNavigate()
  const edita = puede(sesion, PERMISOS.catalogoEditar)
  const veKardex = puedeAlguno(
    sesion,
    PERMISOS.existenciasVer,
    PERMISOS.movimientoCapturar,
    PERMISOS.valeAutorizar,
    PERMISOS.documentoAutorizar,
  )
  const vePrecio = puedeAlguno(
    sesion,
    PERMISOS.precioVer,
    PERMISOS.costoVerTodo,
    PERMISOS.catalogoEditar,
  )
  // El historial guarda ids: se muestran con su nombre.
  const unidades = useQuery(consultasCatalogo.unidades)
  const categorias = useQuery(consultasCatalogo.categorias)
  const valorHistorial = (campo: string, texto: string) => {
    if (campo === 'precio_referencia') return formatearMoneda(Number(texto))
    if (campo === 'unidad_control_id')
      return unidades.data?.find((u) => u.id === Number(texto))?.clave
    if (campo === 'categoria_id')
      return categorias.data?.find((c) => c.id === Number(texto))?.nombre
    return undefined
  }
  const acciones: AccionMenu[] = veKardex
    ? [
        {
          texto: 'Ver kárdex',
          alElegir: () =>
            void navegar({
              to: '/kardex/$materialId',
              params: { materialId: String(material.id) },
            }),
        },
      ]
    : []

  return (
    <Ficha<Pestana>
      titulo={material.nombre}
      nombre={`${material.clave} · ${material.nombre}`}
      etiqueta="Ficha del material"
      estado={<EstadoActivo activo={material.activo} />}
      descripcion={
        <>
          <span className="font-mono">{material.clave}</span> · se lleva en {material.unidadControl}
        </>
      }
      accion={
        edita && (
          <EnlaceBoton to="/materiales/$id/editar" params={{ id: String(material.id) }}>
            <Pencil aria-hidden className="size-4" /> Editar
          </EnlaceBoton>
        )
      }
      acciones={acciones}
      pestanas={[
        { valor: 'datos', texto: 'Datos' },
        { valor: 'conversiones', texto: 'Conversiones' },
        { valor: 'historial', texto: 'Historial' },
      ]}
    >
      {(pestana) => (
        <PanelPestana>
          {pestana === 'datos' && (
            <ListaDatos
              datos={[
                { etiqueta: 'Clave', valor: <span className="font-mono">{material.clave}</span> },
                { etiqueta: 'Unidad de control', valor: material.unidadControl },
                { etiqueta: 'Nombre', valor: material.nombre, ancho: true },
                { etiqueta: 'Categoría', valor: material.categoria },
                ...(vePrecio
                  ? [
                      {
                        etiqueta: 'Precio de referencia (sin IVA)',
                        valor:
                          material.precioReferencia == null
                            ? null
                            : formatearMoneda(material.precioReferencia),
                      },
                    ]
                  : []),
              ]}
            />
          )}
          {pestana === 'conversiones' && <Conversiones material={material} edita={edita} />}
          {pestana === 'historial' && (
            <Historial
              entidad="materiales"
              id={material.id}
              etiquetas={ETIQUETAS_MATERIAL}
              valor={valorHistorial}
            />
          )}
        </PanelPestana>
      )}
    </Ficha>
  )
}
