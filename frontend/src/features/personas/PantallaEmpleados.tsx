import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { mensajeDe } from '@/api/errores'
import { useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo, Insignia } from '@/components/ui/insignia'
import { Tarjeta } from '@/components/ui/tarjeta'
import { formatearNumero } from '@/lib/formato'
import { consultasPersonas, type FiltrosEmpleados } from './consultas'

/**
 * Buscar empleados (I4): solo filtros y tabla. Personas del SUA, del destajo y del almacén; son
 * datos personales y solo los ve administración. Dar de alta y corregir son otras pantallas; el
 * nombre lleva a la ficha.
 */
export function PantallaEmpleados({ filtros }: { filtros: FiltrosEmpleados }) {
  const filtrar = useFiltrosEnUrl<FiltrosEmpleados>()
  const [texto, escribir] = useTextoEnUrl(filtros.q, (q) => filtrar({ q }))
  const personas = useQuery(consultasPersonas.buscar(filtros))
  const activos = (filtros.q ? 1 : 0) + (filtros.revisar ? 1 : 0)
  const total = personas.data?.length ?? 0

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Empleados"
        descripcion="Los del SUA, del destajo y del almacén. Las que entraron desde un apodo quedan «para revisar» hasta completar su nombre."
        accion={
          <EnlaceBoton to="/personas/alta">
            <UserPlus aria-hidden className="size-4" /> Dar de alta
          </EnlaceBoton>
        }
      />
      <BarraFiltros
        columnas="md:grid-cols-[2fr_auto]"
        activos={activos}
        alLimpiar={() => filtrar({ q: undefined, revisar: undefined })}
        resultado={
          personas.data &&
          `${formatearNumero(total)} ${total === 1 ? 'persona' : 'personas'}${total === 200 ? ' (las primeras 200: afina la búsqueda)' : ''}`
        }
      >
        <Campo
          etiqueta="Buscar"
          type="search"
          placeholder="Nombre, NSS o CURP"
          value={texto}
          onChange={(e) => escribir(e.target.value)}
        />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={filtros.revisar === true}
            onChange={(e) => filtrar({ revisar: e.target.checked || undefined })}
          />
          Solo para revisar
        </label>
      </BarraFiltros>
      <Tarjeta className="p-0">
        {personas.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(personas.error)}</Aviso>
          </div>
        )}
        <Tabla
          filas={personas.data}
          clave={(p) => p.id}
          vacio={activos > 0 ? 'Nadie coincide con la búsqueda.' : 'Todavía no hay empleados.'}
          columnas={[
            {
              titulo: 'Nombre',
              celda: (p) => (
                <span className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/personas/$id"
                    params={{ id: String(p.id) }}
                    className="font-medium text-marca underline-offset-2 hover:underline"
                  >
                    {p.nombre}
                  </Link>
                  {p.revisar && <Insignia>Revisar</Insignia>}
                </span>
              ),
            },
            { titulo: 'NSS', celda: (p) => <span className="font-mono">{p.nss ?? '—'}</span> },
            { titulo: 'CURP', celda: (p) => <span className="font-mono">{p.curp ?? '—'}</span> },
            { titulo: 'Estado', celda: (p) => <EstadoActivo activo={p.activa} /> },
          ]}
        />
      </Tarjeta>
    </div>
  )
}
