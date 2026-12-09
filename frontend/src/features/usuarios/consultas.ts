import { queryOptions } from '@tanstack/react-query'
import { api } from '@/api/cliente'
import { exigir } from '@/api/errores'
import type { components } from '@/api/esquema'
import { normalizar } from '@/components/navegacion/buscar'

export type Usuario = components['schemas']['UsuarioDto']

/** Filtros de la búsqueda de usuarios, en la dirección. */
export interface FiltrosUsuarios {
  q?: string
  estado?: 'activos' | 'inactivos'
}

export const consultasUsuarios = {
  /** Todos los usuarios de la empresa (son pocos): la búsqueda y la ficha salen de aquí. */
  todos: queryOptions({
    queryKey: ['usuarios'],
    queryFn: async () => exigir(await api.GET('/api/v1/usuarios')),
  }),
  roles: queryOptions({
    queryKey: ['roles'],
    queryFn: async () => exigir(await api.GET('/api/v1/usuarios/roles')),
    staleTime: Infinity,
  }),
}

/** Cómo se llaman las columnas del usuario en su historial. */
export const ETIQUETAS_USUARIO: Record<string, string> = {
  usuario: 'Usuario',
  nombre: 'Nombre',
  correo: 'Correo',
  activo: 'Activo',
  rol: 'Rol',
  contrasena_cambiada: 'Contraseña cambiada',
}

/** Si el usuario tiene todas las palabras buscadas (sin importar acentos) en su usuario, nombre o correo. */
export function coincide(usuario: Usuario, busqueda: string | undefined) {
  if (!busqueda) return true
  const donde = normalizar(`${usuario.usuario} ${usuario.nombre} ${usuario.correo ?? ''}`)
  return normalizar(busqueda)
    .split(/\s+/)
    .every((palabra) => donde.includes(palabra))
}
