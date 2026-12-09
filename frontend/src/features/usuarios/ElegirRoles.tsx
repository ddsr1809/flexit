import { useQuery } from '@tanstack/react-query'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { DESCRIPCION_PERMISO } from '@/sesion/sesion'
import { consultasUsuarios } from './consultas'

/** Las casillas de roles, cada una con lo que permite (al pasar el cursor). */
export function ElegirRoles({
  registro,
  error,
}: {
  registro: UseFormRegisterReturn
  error?: string
}) {
  const roles = useQuery(consultasUsuarios.roles)
  return (
    <fieldset className="md:col-span-2">
      <legend className="text-sm font-medium">Roles</legend>
      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
        {roles.data?.map((rol) => (
          <label
            key={rol.clave}
            className="flex min-h-11 items-center gap-2 text-sm"
            title={rol.permisos.map((p) => DESCRIPCION_PERMISO[p] ?? p).join(' · ')}
          >
            <input type="checkbox" value={rol.clave} className="size-4" {...registro} />
            {rol.nombre}
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-sm text-peligro">{error}</p>}
    </fieldset>
  )
}
