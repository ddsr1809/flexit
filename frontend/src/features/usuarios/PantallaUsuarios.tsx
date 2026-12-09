import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { mensajeDe } from '@/api/errores'
import { useAvisoDeLlegada, useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo, Insignia } from '@/components/ui/insignia'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { useSesion } from '@/sesion/sesion'
import { coincide, consultasUsuarios, type FiltrosUsuarios } from './consultas'

const ESTADOS = [
  { valor: 'activos', texto: 'Activos' },
  { valor: 'inactivos', texto: 'Inactivos' },
]

/**
 * Buscar usuarios (I4): solo filtros y tabla. El alta es otra pantalla; desactivar, borrar y
 * restablecer el segundo factor van en la ficha de cada usuario.
 */
export function PantallaUsuarios({ filtros }: { filtros: FiltrosUsuarios }) {
  const sesion = useSesion()
  const filtrar = useFiltrosEnUrl<FiltrosUsuarios>()
  const [texto, escribir] = useTextoEnUrl(filtros.q, (q) => filtrar({ q }))
  const aviso = useAvisoDeLlegada()
  const usuarios = useQuery(consultasUsuarios.todos)
  const filas = usuarios.data?.filter(
    (u) =>
      coincide(u, filtros.q) &&
      (filtros.estado === undefined || u.activo === (filtros.estado === 'activos')),
  )
  const activos = (filtros.q ? 1 : 0) + (filtros.estado ? 1 : 0)

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Quién entra al sistema y con qué rol."
        accion={
          <EnlaceBoton to="/usuarios/alta">
            <UserPlus aria-hidden className="size-4" /> Dar de alta
          </EnlaceBoton>
        }
      />
      {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      <BarraFiltros
        columnas="md:grid-cols-[2fr_1fr]"
        activos={activos}
        alLimpiar={() => filtrar({ q: undefined, estado: undefined })}
        resultado={filas && `${filas.length} ${filas.length === 1 ? 'usuario' : 'usuarios'}`}
      >
        <Campo
          etiqueta="Buscar"
          type="search"
          placeholder="Usuario, nombre o correo"
          value={texto}
          onChange={(e) => escribir(e.target.value)}
        />
        <Seleccion
          etiqueta="Estado"
          vacio="Todos"
          opciones={ESTADOS}
          value={filtros.estado ?? ''}
          onChange={(e) =>
            filtrar({ estado: (e.target.value || undefined) as FiltrosUsuarios['estado'] })
          }
        />
      </BarraFiltros>
      <Tarjeta className="p-0">
        {usuarios.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(usuarios.error)}</Aviso>
          </div>
        )}
        <Tabla
          filas={filas}
          clave={(u) => u.id}
          vacio="Ningún usuario coincide con la búsqueda."
          columnas={[
            {
              titulo: 'Usuario',
              celda: (u) => (
                <span className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/usuarios/$id"
                    params={{ id: String(u.id) }}
                    className="font-mono font-medium text-marca underline-offset-2 hover:underline"
                  >
                    {u.usuario}
                  </Link>
                  {sesion?.usuarioId === u.id && <Insignia tono="apagado">Tu cuenta</Insignia>}
                </span>
              ),
            },
            { titulo: 'Nombre', celda: (u) => u.nombre },
            { titulo: 'Roles', celda: (u) => u.roles.map((r) => r.nombre).join(', ') },
            {
              titulo: 'Segundo factor',
              celda: (u) => (u.segundoFactor ? 'Activo' : <span className="text-tenue">No</span>),
            },
            { titulo: 'Estado', celda: (u) => <EstadoActivo activo={u.activo} /> },
          ]}
        />
      </Tarjeta>
    </div>
  )
}
