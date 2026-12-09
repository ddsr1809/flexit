import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { api } from '@/api/cliente'
import { ErrorApi, exigir, mensajeDe } from '@/api/errores'
import { ConRegistro } from '@/components/catalogo/Ficha'
import { PaginaFormulario } from '@/components/catalogo/Formulario'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Campo } from '@/components/ui/campo'
import { siCoincide } from '@/features/estructura/consultas'
import { useSesion } from '@/sesion/sesion'
import { consultasUsuarios, type Usuario } from './consultas'
import { ElegirRoles } from './ElegirRoles'

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre').max(120),
  correo: z.union([z.literal(''), z.email('Correo inválido')]),
  roles: z.array(z.string()).min(1, 'Elige al menos un rol'),
})

type Datos = z.infer<typeof esquema>

/**
 * Corregir nombre, correo y roles de un usuario (I4). El usuario con el que entra no cambia. Si
 * cambian los roles se cierran sus sesiones, para que entre con los permisos nuevos.
 */
export function PantallaEditarUsuario({ id }: { id: number }) {
  const usuarios = useQuery(consultasUsuarios.todos)
  return (
    <ConRegistro
      consulta={usuarios}
      registro={usuarios.data?.find((u) => u.id === id)}
      volver={{ to: '/usuarios' }}
      textoVolver="Volver a usuarios"
      noEncontrado="Ese usuario ya no existe."
    >
      {(u) => <Editar key={u.id} usuario={u} />}
    </ConRegistro>
  )
}

function Editar({ usuario }: { usuario: Usuario }) {
  useNombreFicha(usuario.usuario)
  const sesion = useSesion()
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const ficha = { to: '/usuarios/$id', params: { id: String(usuario.id) } } as const
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Datos>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: usuario.nombre,
      correo: usuario.correo ?? '',
      roles: usuario.roles.map((r) => r.clave),
    },
  })

  const guardar = useMutation({
    mutationFn: async (datos: Datos) =>
      exigir(
        await api.PUT('/api/v1/usuarios/{id}', {
          params: { path: { id: usuario.id }, header: siCoincide(usuario.version) },
          body: { ...datos, correo: datos.correo || undefined },
        }),
      ),
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ['usuarios'] })
      void cliente.invalidateQueries({ queryKey: ['historial', 'usuarios', usuario.id] })
      void navegar({ ...ficha, state: { aviso: 'Cambios guardados.' } })
    },
    onError: (error) => {
      if (!(error instanceof ErrorApi)) return
      if (error.codigo === 'VERSION_DESACTUALIZADA') {
        void cliente.invalidateQueries({ queryKey: ['usuarios'] })
      }
      for (const [campo, mensaje] of Object.entries(error.campos)) {
        setError(campo as keyof Datos, { message: mensaje })
      }
    },
  })

  return (
    <PaginaFormulario
      titulo={`Editar a ${usuario.usuario}`}
      descripcion={
        sesion?.usuarioId === usuario.id
          ? 'Es tu cuenta: no puedes quitarte el permiso de administrar usuarios.'
          : 'Si cambias sus roles, se cierran sus sesiones y entra con los permisos nuevos.'
      }
      etiqueta="Editar usuario"
      alEnviar={handleSubmit((datos) => guardar.mutate(datos))}
      ocupado={guardar.isPending}
      error={guardar.isError ? mensajeDe(guardar.error) : undefined}
      textoGuardar="Guardar cambios"
      cancelar={ficha}
    >
      <Campo etiqueta="Nombre completo" error={errors.nombre?.message} {...register('nombre')} />
      <Campo
        etiqueta="Correo (opcional)"
        type="email"
        error={errors.correo?.message}
        {...register('correo')}
      />
      <ElegirRoles registro={register('roles')} error={errors.roles?.message} />
    </PaginaFormulario>
  )
}
