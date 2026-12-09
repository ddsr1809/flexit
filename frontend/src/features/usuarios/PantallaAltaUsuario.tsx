import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { api } from '@/api/cliente'
import { ErrorApi, exigir, mensajeDe } from '@/api/errores'
import { PaginaFormulario } from '@/components/catalogo/Formulario'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Campo } from '@/components/ui/campo'
import { ElegirRoles } from './ElegirRoles'

const esquema = z.object({
  usuario: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9._-]{3,60}$/, 'De 3 a 60 letras, números, punto o guion'),
  nombre: z.string().trim().min(1, 'Escribe el nombre').max(120),
  correo: z.union([z.literal(''), z.email('Correo inválido')]),
  contrasena: z.string().min(10, 'Al menos 10 caracteres'),
  roles: z.array(z.string()).min(1, 'Elige al menos un rol'),
})

type Datos = z.infer<typeof esquema>

/** Alta de usuario (I4): con qué entra, su nombre, una contraseña inicial y sus roles. */
export function PantallaAltaUsuario() {
  useNombreFicha('Nuevo usuario')
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Datos>({
    resolver: zodResolver(esquema),
    defaultValues: { usuario: '', nombre: '', correo: '', contrasena: '', roles: [] },
  })

  const crear = useMutation({
    mutationFn: async (datos: Datos) =>
      exigir(
        await api.POST('/api/v1/usuarios', {
          body: { ...datos, correo: datos.correo || undefined },
        }),
      ),
    onSuccess: (usuario) => {
      void cliente.invalidateQueries({ queryKey: ['usuarios'] })
      void navegar({
        to: '/usuarios/$id',
        params: { id: String(usuario.id) },
        state: { aviso: `Se dio de alta a ${usuario.usuario}. Ya puede entrar con su contraseña.` },
      })
    },
    onError: (error) => {
      if (error instanceof ErrorApi) {
        for (const [campo, mensaje] of Object.entries(error.campos)) {
          setError(campo as keyof Datos, { message: mensaje })
        }
      }
    },
  })

  return (
    <PaginaFormulario
      titulo="Alta de usuario"
      descripcion="El usuario es con lo que entra; no se cambia después."
      etiqueta="Alta de usuario"
      alEnviar={handleSubmit((datos) => crear.mutate(datos))}
      ocupado={crear.isPending}
      error={crear.isError ? mensajeDe(crear.error) : undefined}
      textoGuardar="Dar de alta"
      cancelar={{ to: '/usuarios' }}
    >
      <Campo
        etiqueta="Usuario"
        autoCapitalize="none"
        autoComplete="off"
        error={errors.usuario?.message}
        {...register('usuario')}
      />
      <Campo etiqueta="Nombre completo" error={errors.nombre?.message} {...register('nombre')} />
      <Campo
        etiqueta="Correo (opcional)"
        type="email"
        error={errors.correo?.message}
        {...register('correo')}
      />
      <Campo
        etiqueta="Contraseña inicial"
        type="password"
        autoComplete="new-password"
        error={errors.contrasena?.message}
        {...register('contrasena')}
      />
      <ElegirRoles registro={register('roles')} error={errors.roles?.message} />
    </PaginaFormulario>
  )
}
