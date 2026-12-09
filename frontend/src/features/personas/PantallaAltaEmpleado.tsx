import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { ErrorApi, exigir, mensajeDe } from '@/api/errores'
import { PaginaFormulario } from '@/components/catalogo/Formulario'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { useDiferido } from '@/lib/diferido'
import { texto } from '@/lib/valores'
import { CamposEmpleado, type DatosEmpleado } from './CamposEmpleado'
import { consultasPersonas } from './consultas'

const VACIO: DatosEmpleado = { nombre: '', nss: '', curp: '', nota: '', revisar: false }

/**
 * Alta de un empleado (I4). Antes solo entraban por la migración. Al escribir el nombre se
 * muestran los parecidos, para no dar de alta dos veces a la misma persona; NSS y CURP no se
 * repiten (si ya están, el servidor dice quién los tiene).
 */
export function PantallaAltaEmpleado() {
  useNombreFicha('Nuevo empleado')
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const [datos, setDatos] = useState(VACIO)
  const nombre = useDiferido(datos.nombre.trim(), 300)
  const parecidos = useQuery({
    ...consultasPersonas.buscar({ q: nombre }),
    enabled: nombre.length >= 3,
  })

  const alta = useMutation({
    mutationFn: async () =>
      exigir(
        await api.POST('/api/v1/personas', {
          body: {
            nombre: datos.nombre.trim(),
            nss: texto(datos.nss),
            curp: texto(datos.curp),
            nota: texto(datos.nota),
            revisar: datos.revisar,
          },
        }),
      ),
    onSuccess: (persona) => {
      void cliente.invalidateQueries({ queryKey: ['personas'] })
      void navegar({
        to: '/personas/$id',
        params: { id: String(persona.id) },
        state: { aviso: `Se dio de alta a ${persona.nombre}.` },
      })
    },
  })
  const errores = alta.error instanceof ErrorApi ? alta.error.campos : {}
  const vistos = nombre.length >= 3 ? (parecidos.data ?? []).slice(0, 5) : []

  return (
    <PaginaFormulario
      titulo="Alta de empleado"
      descripcion="Nombre completo como en el IMSS. NSS y CURP pueden esperar si no los tienes a la mano."
      etiqueta="Alta de empleado"
      alEnviar={() => alta.mutate()}
      ocupado={alta.isPending}
      error={alta.isError ? mensajeDe(alta.error) : undefined}
      textoGuardar="Dar de alta"
      cancelar={{ to: '/personas' }}
    >
      <CamposEmpleado datos={datos} errores={errores} alCambiar={setDatos} />
      {vistos.length > 0 && (
        <div role="note" aria-label="Parecidos" className="text-sm md:col-span-2">
          <p className="text-tenue">¿Ya está? Con un nombre parecido:</p>
          <ul className="mt-1 flex flex-col gap-0.5">
            {vistos.map((p) => (
              <li key={p.id}>
                <Link
                  to="/personas/$id"
                  params={{ id: String(p.id) }}
                  className="text-marca underline-offset-2 hover:underline"
                >
                  {p.nombre}
                </Link>
                {p.nss ? <span className="text-tenue"> · NSS {p.nss}</span> : null}
                {!p.activa && <span className="text-tenue"> · inactiva</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </PaginaFormulario>
  )
}
