import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { normalizar } from '@/components/navegacion/buscar'
import { useAvisoDeLlegada, useFiltrosEnUrl, useTextoEnUrl } from '@/components/catalogo/navegacion'
import {
  AltaSencilla,
  EditarSencilla,
  FichaSencilla,
  TablaSencilla,
  type DefinicionSencilla,
  type Registro,
} from '@/components/catalogo/Sencillo'
import { Aviso } from '@/components/ui/aviso'
import { BarraFiltros } from '@/components/ui/barra-filtros'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { Pestanas } from '@/components/ui/pestanas'
import { useSesion } from '@/sesion/sesion'
import { CATALOGOS_DE_OBRA, NOMBRE_CATALOGO } from './catalogosDeObra'
import { TIPOS_CATALOGO, type TipoCatalogo } from './tiposCatalogo'

/** Dibuja con la definición del catálogo (cada una con su tipo de registro). */
function conDefinicion(
  tipo: TipoCatalogo,
  dibujar: <F extends Registro>(def: DefinicionSencilla<F>) => ReactNode,
): ReactNode {
  switch (tipo) {
    case 'clientes':
      return dibujar(CATALOGOS_DE_OBRA.clientes)
    case 'frentes':
      return dibujar(CATALOGOS_DE_OBRA.frentes)
    case 'prototipos':
      return dibujar(CATALOGOS_DE_OBRA.prototipos)
    case 'unidades':
      return dibujar(CATALOGOS_DE_OBRA.unidades)
    case 'categorias':
      return dibujar(CATALOGOS_DE_OBRA.categorias)
  }
}

/** Si el registro tiene todas las palabras buscadas en alguno de sus textos. */
function coincide(registro: object, busqueda: string | undefined) {
  if (!busqueda) return true
  const textos = normalizar(
    Object.values(registro)
      .filter((v) => typeof v === 'string')
      .join(' '),
  )
  return normalizar(busqueda)
    .split(/\s+/)
    .every((palabra) => textos.includes(palabra))
}

export interface FiltrosCatalogos {
  vista?: TipoCatalogo
  q?: string
}

/**
 * Catálogos de obra (I4): quién paga, dónde se construye, qué prototipos hay y cómo se mide el
 * material, uno por pestaña (`?vista=`). Aquí solo se busca; cada registro tiene su ficha y el
 * alta es otra pantalla.
 */
export function PantallaCatalogos({ filtros }: { filtros: FiltrosCatalogos }) {
  const sesion = useSesion()
  const aviso = useAvisoDeLlegada()
  const filtrar = useFiltrosEnUrl<FiltrosCatalogos>()
  const [texto, escribir] = useTextoEnUrl(filtros.q, (q) => filtrar({ q }))
  const vista = filtros.vista ?? 'clientes'

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      {conDefinicion(vista, (def) => (
        <EncabezadoPagina
          titulo="Catálogos de obra"
          descripcion={def.descripcion}
          accion={
            def.puedeEditar(sesion) && (
              <EnlaceBoton {...def.rutas.alta}>
                <Plus aria-hidden className="size-4" /> {def.textoAlta}
              </EnlaceBoton>
            )
          }
        />
      ))}
      {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      <Pestanas
        etiqueta="Catálogos de obra"
        pestanas={TIPOS_CATALOGO.map((t) => ({ valor: t, texto: NOMBRE_CATALOGO[t] }))}
        valor={vista}
        alCambiar={(v) => filtrar({ vista: v === 'clientes' ? undefined : v, q: undefined })}
      >
        <div className="flex flex-col gap-4">
          <div className="max-w-md">
            <BarraFiltros
              activos={filtros.q ? 1 : 0}
              alLimpiar={() => filtrar({ q: undefined })}
              columnas="grid-cols-1"
            >
              <Campo
                etiqueta="Buscar"
                type="search"
                value={texto}
                onChange={(e) => escribir(e.target.value)}
              />
            </BarraFiltros>
          </div>
          {conDefinicion(vista, (def) => (
            <Lista key={vista} def={def} q={filtros.q} />
          ))}
        </div>
      </Pestanas>
    </div>
  )
}

function Lista<F extends Registro>({ def, q }: { def: DefinicionSencilla<F>; q?: string }) {
  const lista = def.useLista()
  return (
    <TablaSencilla
      def={def}
      filas={lista.data?.filter((f) => coincide(f, q))}
      error={lista.error}
      cargando={lista.isPending}
      vacio={q ? 'Nada coincide con la búsqueda.' : 'Todavía no hay registros.'}
    />
  )
}

/** Alta en un catálogo de obra (`/catalogos/clientes/alta`). */
export function PantallaAltaCatalogo({ tipo }: { tipo: TipoCatalogo }) {
  return conDefinicion(tipo, (def) => <AltaSencilla key={tipo} def={def} />)
}

/** Ficha de un registro de un catálogo de obra. */
export function PantallaFichaCatalogo({ tipo, id }: { tipo: TipoCatalogo; id: number }) {
  return conDefinicion(tipo, (def) => <FichaSencilla key={`${tipo}-${id}`} def={def} id={id} />)
}

/** Editar un registro de un catálogo de obra. */
export function PantallaEditarCatalogo({ tipo, id }: { tipo: TipoCatalogo; id: number }) {
  return conDefinicion(tipo, (def) => <EditarSencilla key={`${tipo}-${id}`} def={def} id={id} />)
}
