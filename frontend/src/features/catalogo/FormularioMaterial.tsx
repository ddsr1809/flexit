import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { ErrorApi, exigir, mensajeDe } from '@/api/errores'
import { Casilla, PaginaFormulario } from '@/components/catalogo/Formulario'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Campo } from '@/components/ui/campo'
import { Seleccion } from '@/components/ui/seleccion'
import { siCoincide } from '@/features/estructura/consultas'
import { aTexto, id, numero, texto } from '@/lib/valores'
import { consultasCatalogo, type Material } from './consultas'

/**
 * Alta (sin `material`) o edición de un material (I4). Al guardar lleva a su ficha; de ahí se
 * agregan sus conversiones.
 */
export function FormularioMaterial({ material }: { material?: Material }) {
  useNombreFicha(material ? `${material.clave} · ${material.nombre}` : 'Nuevo material')
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const unidades = useQuery(consultasCatalogo.unidades)
  const categorias = useQuery(consultasCatalogo.categorias)
  const [clave, setClave] = useState(material?.clave ?? '')
  const [nombre, setNombre] = useState(material?.nombre ?? '')
  const [categoria, setCategoria] = useState(aTexto(material?.categoriaId))
  const [unidad, setUnidad] = useState(aTexto(material?.unidadControlId))
  const [precio, setPrecio] = useState(aTexto(material?.precioReferencia))
  const [activo, setActivo] = useState(material?.activo ?? true)
  const precioNumero = numero(precio)

  const guardar = useMutation({
    mutationFn: async () => {
      const body = {
        clave: texto(clave),
        nombre: texto(nombre) ?? '',
        categoriaId: id(categoria),
        unidadControlId: id(unidad) ?? 0,
        precioReferencia: precioNumero,
        activo,
      }
      return material
        ? exigir(
            await api.PATCH('/api/v1/materiales/{id}', {
              params: { path: { id: material.id }, header: siCoincide(material.version) },
              body,
            }),
          )
        : exigir(await api.POST('/api/v1/materiales', { body }))
    },
    onSuccess: (guardado) => {
      void cliente.invalidateQueries({ queryKey: ['materiales'] })
      void cliente.invalidateQueries({ queryKey: ['historial', 'materiales', guardado.id] })
      void navegar({
        to: '/materiales/$id',
        params: { id: String(guardado.id) },
        state: {
          aviso: material
            ? 'Cambios guardados.'
            : `${guardado.clave} · ${guardado.nombre} dado de alta. Si se captura en otra unidad, agrega su conversión.`,
        },
      })
    },
    onError: (error) => {
      if (error instanceof ErrorApi && error.codigo === 'VERSION_DESACTUALIZADA') {
        void cliente.invalidateQueries({ queryKey: ['materiales'] })
      }
    },
  })
  const errores = guardar.error instanceof ErrorApi ? guardar.error.campos : {}

  return (
    <PaginaFormulario
      titulo={material ? `Editar ${material.clave}` : 'Alta de material'}
      descripcion="La unidad de control es en la que se lleva la existencia y el costo."
      etiqueta={material ? 'Editar material' : 'Alta de material'}
      alEnviar={() => {
        if (!Number.isNaN(precioNumero)) guardar.mutate()
      }}
      ocupado={guardar.isPending}
      error={guardar.isError ? mensajeDe(guardar.error) : undefined}
      textoGuardar={material ? 'Guardar cambios' : 'Dar de alta'}
      cancelar={
        material
          ? { to: '/materiales/$id', params: { id: String(material.id) } }
          : { to: '/materiales' }
      }
    >
      <Campo
        etiqueta="Clave"
        autoCapitalize="characters"
        ayuda={material ? undefined : 'Vacía: se asigna la siguiente (001, 002…)'}
        value={clave}
        error={errores.clave}
        onChange={(e) => setClave(e.target.value)}
      />
      <Seleccion
        etiqueta="Unidad de control"
        vacio="Elige la unidad"
        opciones={(unidades.data ?? [])
          .filter((u) => u.activa || u.id === material?.unidadControlId)
          .map((u) => ({ valor: u.id, texto: `${u.clave} · ${u.nombre}` }))}
        value={unidad}
        error={errores.unidadControlId}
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
      <Seleccion
        etiqueta="Categoría"
        vacio="Sin categoría"
        opciones={(categorias.data ?? [])
          .filter((c) => c.activa || c.id === material?.categoriaId)
          .map((c) => ({ valor: c.id, texto: c.nombre }))}
        value={categoria}
        onChange={(e) => setCategoria(e.target.value)}
      />
      <Campo
        etiqueta="Precio de referencia sin IVA (opcional)"
        inputMode="decimal"
        value={precio}
        error={
          Number.isNaN(precioNumero) ? 'Solo el número, como 210.50' : errores.precioReferencia
        }
        onChange={(e) => setPrecio(e.target.value)}
      />
      {material && <Casilla etiqueta="Activo" checked={activo} alCambiar={setActivo} />}
    </PaginaFormulario>
  )
}
