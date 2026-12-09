import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { exigir, mensajeDe } from '@/api/errores'
import { ConRegistro, Ficha, PanelPestana } from '@/components/catalogo/Ficha'
import { Historial } from '@/components/catalogo/Historial'
import { ListaDatos } from '@/components/catalogo/ListaDatos'
import { Aviso } from '@/components/ui/aviso'
import { DialogoConfirmar } from '@/components/ui/dialogo-confirmar'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo, Insignia } from '@/components/ui/insignia'
import type { AccionMenu } from '@/components/ui/menu-acciones'
import { siCoincide } from '@/features/estructura/consultas'
import { consultasPersonas, ETIQUETAS_PERSONA, type Persona } from './consultas'

type Pestana = 'datos' | 'historial'

/** Ficha de un empleado (I4): sus datos y su historial. Editar y desactivar van arriba. */
export function PantallaEmpleado({ id }: { id: number }) {
  const persona = useQuery(consultasPersonas.persona(id))
  return (
    <ConRegistro
      consulta={persona}
      registro={persona.data}
      volver={{ to: '/personas' }}
      textoVolver="Volver a empleados"
    >
      {(p) => <FichaEmpleado persona={p} />}
    </ConRegistro>
  )
}

function FichaEmpleado({ persona }: { persona: Persona }) {
  const cliente = useQueryClient()
  const [desactivando, setDesactivando] = useState(false)
  const cambiar = useMutation({
    mutationFn: async (cambio: { revisar?: boolean; activa?: boolean }) =>
      exigir(
        await api.PATCH('/api/v1/personas/{id}', {
          params: { path: { id: persona.id }, header: siCoincide(persona.version) },
          body: {
            nombre: persona.nombre,
            nss: persona.nss,
            curp: persona.curp,
            nota: persona.nota,
            revisar: cambio.revisar ?? persona.revisar,
            activa: cambio.activa ?? persona.activa,
          },
        }),
      ),
    onSuccess: () => setDesactivando(false),
    // Con o sin éxito se recarga: si alguien más la cambió (412), se ve lo que guardó.
    onSettled: () => {
      void cliente.invalidateQueries({ queryKey: ['personas'] })
      void cliente.invalidateQueries({ queryKey: ['historial', 'personas', persona.id] })
    },
  })

  const acciones: AccionMenu[] = [
    persona.revisar
      ? { texto: 'Marcar como revisada', alElegir: () => cambiar.mutate({ revisar: false }) }
      : { texto: 'Marcar para revisar', alElegir: () => cambiar.mutate({ revisar: true }) },
    persona.activa
      ? {
          texto: 'Desactivar',
          peligro: true,
          ayuda: 'Ya no aparece para elegirla en el almacén; su historia se conserva',
          alElegir: () => {
            cambiar.reset()
            setDesactivando(true)
          },
        }
      : { texto: 'Reactivar', alElegir: () => cambiar.mutate({ activa: true }) },
  ]

  return (
    <>
      <Ficha<Pestana>
        titulo={persona.nombre}
        nombre={persona.nombre}
        etiqueta="Ficha del empleado"
        estado={
          <>
            <EstadoActivo activo={persona.activa} />
            {persona.revisar && <Insignia>Para revisar</Insignia>}
            {persona.importada && <Insignia tono="apagado">Vino de la migración</Insignia>}
          </>
        }
        accion={
          <EnlaceBoton to="/personas/$id/editar" params={{ id: String(persona.id) }}>
            <Pencil aria-hidden className="size-4" /> Editar
          </EnlaceBoton>
        }
        acciones={acciones}
        ocupado={cambiar.isPending}
        pestanas={[
          { valor: 'datos', texto: 'Datos' },
          { valor: 'historial', texto: 'Historial' },
        ]}
      >
        {(pestana) => (
          <PanelPestana>
            {cambiar.isError && !desactivando && (
              <div className="mb-4">
                <Aviso>{mensajeDe(cambiar.error)}</Aviso>
              </div>
            )}
            {pestana === 'datos' ? (
              <ListaDatos
                datos={[
                  { etiqueta: 'Nombre completo', valor: persona.nombre, ancho: true },
                  {
                    etiqueta: 'NSS',
                    valor: persona.nss && <span className="font-mono">{persona.nss}</span>,
                  },
                  {
                    etiqueta: 'CURP',
                    valor: persona.curp && <span className="font-mono">{persona.curp}</span>,
                  },
                  { etiqueta: 'Nota', valor: persona.nota, ancho: true },
                ]}
              />
            ) : (
              <Historial entidad="personas" id={persona.id} etiquetas={ETIQUETAS_PERSONA} />
            )}
          </PanelPestana>
        )}
      </Ficha>
      <DialogoConfirmar
        abierto={desactivando}
        alCerrar={() => setDesactivando(false)}
        titulo={`¿Desactivar a ${persona.nombre}?`}
        descripcion="Ya no aparecerá para elegirla como solicitante o responsable. Lo que ya tiene registrado se conserva y se puede reactivar."
        confirmar="Desactivar"
        alConfirmar={() => cambiar.mutate({ activa: false })}
        ocupado={cambiar.isPending}
        error={cambiar.isError ? mensajeDe(cambiar.error) : undefined}
      />
    </>
  )
}
