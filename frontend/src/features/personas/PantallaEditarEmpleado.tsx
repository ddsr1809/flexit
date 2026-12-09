import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { ErrorApi, exigir, mensajeDe } from '@/api/errores'
import { ConRegistro } from '@/components/catalogo/Ficha'
import { PaginaFormulario } from '@/components/catalogo/Formulario'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { siCoincide } from '@/features/estructura/consultas'
import { aTexto, texto } from '@/lib/valores'
import { CamposEmpleado, type DatosEmpleado } from './CamposEmpleado'
import { consultasPersonas, type Persona } from './consultas'

/** Corregir nombre, NSS, CURP o nota de un empleado (I4). Desactivar va en su ficha. */
export function PantallaEditarEmpleado({ id }: { id: number }) {
  const persona = useQuery(consultasPersonas.persona(id))
  return (
    <ConRegistro
      consulta={persona}
      registro={persona.data}
      volver={{ to: '/personas' }}
      textoVolver="Volver a empleados"
    >
      {(p) => <Editar key={p.id} persona={p} />}
    </ConRegistro>
  )
}

function Editar({ persona }: { persona: Persona }) {
  useNombreFicha(persona.nombre)
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const [datos, setDatos] = useState<DatosEmpleado>({
    nombre: persona.nombre,
    nss: aTexto(persona.nss),
    curp: aTexto(persona.curp),
    nota: aTexto(persona.nota),
    revisar: persona.revisar,
  })
  const ficha = { to: '/personas/$id', params: { id: String(persona.id) } } as const

  const guardar = useMutation({
    mutationFn: async () =>
      exigir(
        await api.PATCH('/api/v1/personas/{id}', {
          params: { path: { id: persona.id }, header: siCoincide(persona.version) },
          body: {
            nombre: datos.nombre.trim(),
            nss: texto(datos.nss),
            curp: texto(datos.curp),
            nota: texto(datos.nota),
            revisar: datos.revisar,
            activa: persona.activa,
          },
        }),
      ),
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ['personas'] })
      void cliente.invalidateQueries({ queryKey: ['historial', 'personas', persona.id] })
      void navegar({ ...ficha, state: { aviso: 'Cambios guardados.' } })
    },
    onError: (error) => {
      // Alguien más la cambió: se recarga para que el siguiente intento lleve su versión.
      if (error instanceof ErrorApi && error.codigo === 'VERSION_DESACTUALIZADA') {
        void cliente.invalidateQueries({ queryKey: consultasPersonas.persona(persona.id).queryKey })
      }
    },
  })
  const errores = guardar.error instanceof ErrorApi ? guardar.error.campos : {}

  return (
    <PaginaFormulario
      titulo={`Editar a ${persona.nombre}`}
      etiqueta="Editar empleado"
      alEnviar={() => guardar.mutate()}
      ocupado={guardar.isPending}
      error={guardar.isError ? mensajeDe(guardar.error) : undefined}
      textoGuardar="Guardar cambios"
      cancelar={ficha}
    >
      <CamposEmpleado datos={datos} errores={errores} alCambiar={setDatos} />
    </PaginaFormulario>
  )
}
