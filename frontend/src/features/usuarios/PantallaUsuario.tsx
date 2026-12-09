import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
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
import { useSesion } from '@/sesion/sesion'
import { consultasUsuarios, ETIQUETAS_USUARIO, type Usuario } from './consultas'

type Pestana = 'datos' | 'historial'
type Confirmar = 'desactivar' | 'borrar' | 'segundo-factor'

/**
 * Ficha de un usuario (I4): sus datos, roles e historial. «Editar» corrige nombre, correo y roles;
 * en «Más acciones», restablecer el segundo factor, desactivar o reactivar y borrar (solo si nunca
 * usó el sistema, ADR-016). Nadie se da de baja a sí mismo.
 */
export function PantallaUsuario({ id }: { id: number }) {
  const usuarios = useQuery(consultasUsuarios.todos)
  return (
    <ConRegistro
      consulta={usuarios}
      registro={usuarios.data?.find((u) => u.id === id)}
      volver={{ to: '/usuarios' }}
      textoVolver="Volver a usuarios"
      noEncontrado="Ese usuario ya no existe."
    >
      {(u) => <FichaUsuario usuario={u} />}
    </ConRegistro>
  )
}

function FichaUsuario({ usuario }: { usuario: Usuario }) {
  const sesion = useSesion()
  const cliente = useQueryClient()
  const navegar = useNavigate()
  const [confirmar, setConfirmar] = useState<Confirmar | null>(null)
  const propio = sesion?.usuarioId === usuario.id
  const recargar = () => {
    void cliente.invalidateQueries({ queryKey: ['usuarios'] })
    void cliente.invalidateQueries({ queryKey: ['historial', 'usuarios', usuario.id] })
  }

  const cambiarActivo = useMutation({
    mutationFn: async () =>
      exigir(
        await api.PATCH('/api/v1/usuarios/{id}', {
          params: { path: { id: usuario.id }, header: siCoincide(usuario.version) },
          body: { activo: !usuario.activo },
        }),
      ),
    onSuccess: () => setConfirmar(null),
    onSettled: recargar,
  })
  const borrar = useMutation({
    mutationFn: async () =>
      exigir(await api.DELETE('/api/v1/usuarios/{id}', { params: { path: { id: usuario.id } } })),
    onSuccess: () => {
      setConfirmar(null)
      void cliente.invalidateQueries({ queryKey: ['usuarios'] })
      void navegar({ to: '/usuarios', state: { aviso: `Se borró a ${usuario.usuario}.` } })
    },
  })
  const restablecer = useMutation({
    mutationFn: async () =>
      exigir(
        await api.DELETE('/api/v1/usuarios/{id}/segundo-factor', {
          params: { path: { id: usuario.id } },
        }),
      ),
    onSuccess: () => setConfirmar(null),
    onSettled: recargar,
  })

  const acciones: AccionMenu[] = propio
    ? []
    : [
        ...(usuario.segundoFactor
          ? [
              {
                texto: 'Restablecer segundo factor',
                ayuda: 'Si perdió el teléfono: en su siguiente entrada lo vuelve a dar de alta',
                alElegir: () => setConfirmar('segundo-factor'),
              },
            ]
          : []),
        usuario.activo
          ? {
              texto: 'Desactivar',
              peligro: true,
              ayuda: 'Cierra sus sesiones y ya no puede entrar; lo que hizo se conserva',
              alElegir: () => setConfirmar('desactivar'),
            }
          : { texto: 'Reactivar', alElegir: () => cambiarActivo.mutate() },
        {
          texto: 'Borrar',
          peligro: true,
          ayuda: 'Solo si nunca usó el sistema (un alta por error)',
          alElegir: () => setConfirmar('borrar'),
        },
      ]
  const ocupado = cambiarActivo.isPending || borrar.isPending || restablecer.isPending
  const error = cambiarActivo.error ?? borrar.error ?? restablecer.error

  return (
    <>
      <Ficha<Pestana>
        titulo={usuario.nombre}
        nombre={usuario.usuario}
        etiqueta="Ficha del usuario"
        estado={
          <>
            <EstadoActivo activo={usuario.activo} />
            {propio && <Insignia tono="apagado">Tu cuenta</Insignia>}
          </>
        }
        descripcion={<span className="font-mono">{usuario.usuario}</span>}
        accion={
          <EnlaceBoton to="/usuarios/$id/editar" params={{ id: String(usuario.id) }}>
            <Pencil aria-hidden className="size-4" /> Editar
          </EnlaceBoton>
        }
        acciones={acciones}
        ocupado={ocupado}
        pestanas={[
          { valor: 'datos', texto: 'Datos' },
          { valor: 'historial', texto: 'Historial' },
        ]}
      >
        {(pestana) => (
          <PanelPestana>
            {error && !confirmar && (
              <div className="mb-4">
                <Aviso>{mensajeDe(error)}</Aviso>
              </div>
            )}
            {restablecer.isSuccess && (
              <div className="mb-4">
                <Aviso tipo="exito">
                  Segundo factor restablecido: lo da de alta en su siguiente entrada.
                </Aviso>
              </div>
            )}
            {pestana === 'datos' ? (
              <ListaDatos
                datos={[
                  {
                    etiqueta: 'Usuario',
                    valor: <span className="font-mono">{usuario.usuario}</span>,
                  },
                  { etiqueta: 'Nombre', valor: usuario.nombre },
                  { etiqueta: 'Correo', valor: usuario.correo },
                  {
                    etiqueta: 'Segundo factor',
                    valor: usuario.segundoFactor ? 'Activo' : 'Sin dar de alta',
                  },
                  {
                    etiqueta: 'Roles',
                    valor: usuario.roles.map((r) => r.nombre).join(', '),
                    ancho: true,
                  },
                ]}
              />
            ) : (
              <Historial
                entidad="usuarios"
                id={usuario.id}
                etiquetas={ETIQUETAS_USUARIO}
                ligadas={{ usuario_rol: 'Rol' }}
              />
            )}
          </PanelPestana>
        )}
      </Ficha>
      <DialogoConfirmar
        abierto={confirmar === 'desactivar'}
        alCerrar={() => setConfirmar(null)}
        titulo={`¿Desactivar a ${usuario.usuario}?`}
        descripcion="Se cierran sus sesiones y ya no puede entrar. Todo lo que hizo lo sigue nombrando; se puede reactivar."
        confirmar="Desactivar"
        alConfirmar={() => cambiarActivo.mutate()}
        ocupado={cambiarActivo.isPending}
        error={cambiarActivo.isError ? mensajeDe(cambiarActivo.error) : undefined}
      />
      <DialogoConfirmar
        abierto={confirmar === 'borrar'}
        alCerrar={() => setConfirmar(null)}
        titulo={`¿Borrar a ${usuario.usuario}?`}
        descripcion="Solo procede si nunca usó el sistema (un alta por error). Si ya tiene historia, hay que desactivarlo."
        confirmar="Borrar"
        alConfirmar={() => borrar.mutate()}
        ocupado={borrar.isPending}
        error={borrar.isError ? mensajeDe(borrar.error) : undefined}
      />
      <DialogoConfirmar
        abierto={confirmar === 'segundo-factor'}
        alCerrar={() => setConfirmar(null)}
        titulo={`¿Restablecer el segundo factor de ${usuario.usuario}?`}
        descripcion="Para cuando perdió el teléfono. En su siguiente entrada lo vuelve a dar de alta con la app."
        confirmar="Restablecer"
        peligro={false}
        alConfirmar={() => restablecer.mutate()}
        ocupado={restablecer.isPending}
        error={restablecer.isError ? mensajeDe(restablecer.error) : undefined}
      />
    </>
  )
}
