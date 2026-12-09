import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { mensajeDe } from '@/api/errores'
import { useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import { Tabla } from '@/components/Tabla'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { EstadoActivo } from '@/components/ui/insignia'
import { Seleccion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import { formatearMoneda, formatearNumero } from '@/lib/formato'
import { PERMISOS, puede, puedeAlguno, useSesion } from '@/sesion/sesion'
import {
  consultasCatalogo,
  TAMANO_PAGINA,
  type FiltrosBusquedaMateriales,
  type Material,
} from './consultas'

/**
 * Buscar materiales (I4): por clave o por palabras del nombre (sin importar acentos), con
 * categoría y página en la dirección. El nombre lleva a la ficha (datos, conversiones, kárdex); el
 * alta es otra pantalla.
 */
export function PantallaMateriales({ filtros }: { filtros: FiltrosBusquedaMateriales }) {
  const sesion = useSesion()
  const edita = puede(sesion, PERMISOS.catalogoEditar)
  const vePrecio = puedeAlguno(
    sesion,
    PERMISOS.precioVer,
    PERMISOS.costoVerTodo,
    PERMISOS.catalogoEditar,
  )
  const filtrar = useFiltrosEnUrl<FiltrosBusquedaMateriales>()
  // Cambiar un filtro regresa a la primera página.
  const [texto, escribir] = useTextoEnUrl(filtros.q, (q) => filtrar({ q, pagina: undefined }))
  const pagina = (filtros.pagina ?? 1) - 1

  const categorias = useQuery(consultasCatalogo.categorias)
  const materiales = useQuery(
    consultasCatalogo.materiales({
      q: filtros.q,
      categoriaId: filtros.categoria,
      soloActivos: !filtros.todos,
      pagina,
    }),
  )
  const total = materiales.data?.total ?? 0
  const paginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA))
  const activos = (filtros.q ? 1 : 0) + (filtros.categoria ? 1 : 0) + (filtros.todos ? 1 : 0)
  const irAPagina = (n: number) => filtrar({ pagina: n > 0 ? n + 1 : undefined })

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <EncabezadoPagina
        titulo="Materiales"
        descripcion="Cada material con su unidad de control: en ella se lleva la existencia y el costo."
        accion={
          edita && (
            <EnlaceBoton to="/materiales/alta">
              <Plus aria-hidden className="size-4" /> Alta de material
            </EnlaceBoton>
          )
        }
      />

      <BarraFiltros
        columnas="md:grid-cols-[2fr_1fr_auto]"
        activos={activos}
        alLimpiar={() =>
          filtrar({ q: undefined, categoria: undefined, todos: undefined, pagina: undefined })
        }
        resultado={
          materiales.data && `${formatearNumero(total)} ${total === 1 ? 'material' : 'materiales'}`
        }
      >
        <Campo
          etiqueta="Buscar"
          type="search"
          placeholder="Clave o palabras del nombre: cemento gris"
          value={texto}
          onChange={(e) => escribir(e.target.value)}
        />
        <Seleccion
          etiqueta="Categoría"
          vacio="Todas"
          opciones={(categorias.data ?? []).map((c) => ({ valor: c.id, texto: c.nombre }))}
          value={filtros.categoria ? String(filtros.categoria) : ''}
          onChange={(e) =>
            filtrar({
              categoria: e.target.value ? Number(e.target.value) : undefined,
              pagina: undefined,
            })
          }
        />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={!filtros.todos}
            onChange={(e) => filtrar({ todos: !e.target.checked || undefined, pagina: undefined })}
          />
          Solo activos
        </label>
      </BarraFiltros>

      <Tarjeta className="p-0">
        {materiales.isError && (
          <div className="p-4">
            <Aviso>{mensajeDe(materiales.error)}</Aviso>
          </div>
        )}
        <Tabla
          filas={materiales.data?.elementos}
          clave={(m) => m.id}
          vacio={
            filtros.q
              ? `Ningún material coincide con "${filtros.q}".`
              : 'Todavía no hay materiales.'
          }
          columnas={[
            { titulo: 'Clave', celda: (m) => <span className="font-mono">{m.clave}</span> },
            {
              titulo: 'Nombre',
              celda: (m) => (
                <Link
                  to="/materiales/$id"
                  params={{ id: String(m.id) }}
                  className="font-medium text-marca underline-offset-2 hover:underline"
                >
                  {m.nombre}
                </Link>
              ),
            },
            { titulo: 'Categoría', celda: (m) => m.categoria ?? '—' },
            { titulo: 'Unidad', celda: (m) => m.unidadControl },
            ...(vePrecio
              ? [
                  {
                    titulo: 'Precio ref. (sin IVA)',
                    celda: (m: Material) =>
                      m.precioReferencia == null ? '—' : formatearMoneda(m.precioReferencia),
                    clase: 'text-right whitespace-nowrap',
                  },
                ]
              : []),
            { titulo: 'Estado', celda: (m) => <EstadoActivo activo={m.activo} /> },
          ]}
        />
        <div className="flex items-center justify-end gap-2 border-t border-borde px-4 py-2 text-sm text-tenue">
          <Boton
            variante="fantasma"
            aria-label="Página anterior"
            disabled={pagina === 0}
            onClick={() => irAPagina(pagina - 1)}
          >
            <ChevronLeft className="size-4" />
          </Boton>
          <span>
            Página {pagina + 1} de {paginas}
          </span>
          <Boton
            variante="fantasma"
            aria-label="Página siguiente"
            disabled={pagina + 1 >= paginas}
            onClick={() => irAPagina(pagina + 1)}
          >
            <ChevronRight className="size-4" />
          </Boton>
        </div>
      </Tarjeta>
    </div>
  )
}
