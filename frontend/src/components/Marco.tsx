import { useQuery } from '@tanstack/react-query'
import { Outlet, useLocation, useNavigate } from '@tanstack/react-router'
import { ChevronsRight, Menu, Search } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react'
import { Boton } from '@/components/ui/boton'
import { Migas, type Miga } from '@/components/ui/migas'
import { consultaPendientes, totalPendientes } from '@/features/inicio/pendientes'
import { DialogoSegundoFactor } from '@/features/sesion/SegundoFactorPropio'
import { CajonReportarProblema } from '@/features/soporte/ReportarProblema'
import { useCerrarSesion, useSesion } from '@/sesion/sesion'
import { destino, modulosPara, pantallasPara, ubicar } from './menu'
import { altaDeLaSeccion, atajoDe, campoDeBusqueda } from './navegacion/atajos'
import type { Opcion } from './navegacion/buscar'
import { ColumnaModulos } from './navegacion/Columna'
import { guardarModulo, leerModulo, useEstadoNavegacion } from './navegacion/estado'
import { ContextoFicha } from './navegacion/ficha'
import type { AccionCuenta } from './navegacion/MiCuenta'
import { PanelModulo } from './navegacion/Panel'
import { guardarReciente } from './navegacion/recientes'

// El cajón del menú y Ctrl+K llevan los diálogos de Radix: se descargan la primera vez que se
// abren, así el JS inicial no crece. Una vez abiertos se quedan montados para que, al cerrarse,
// el foco regrese a donde estaba.
const Cajon = lazy(() => import('@/components/ui/cajon').then((m) => ({ default: m.Cajon })))
const BuscarTodo = lazy(() =>
  import('./navegacion/BuscarTodo').then((m) => ({ default: m.BuscarTodo })),
)
const DialogoAtajos = lazy(() =>
  import('./navegacion/Atajos').then((m) => ({ default: m.DialogoAtajos })),
)

type Dialogo = 'problema' | 'segundo-factor' | 'atajos'

/** El título de la pestaña del navegador: la pantalla (o el folio) y el sistema. */
const TITULO = 'Sistema para constructora'

/**
 * Marco de toda pantalla con sesión (I3): columna de módulos y panel del módulo abierto (en
 * pantallas angostas, un cajón), barra con las migas y Ctrl+K, y el contenido. En I6: los
 * atajos N, / y ?, el aviso de pendientes en Inicio, las pantallas recientes y el título de la
 * pestaña con la pantalla en que se está.
 */
export function Marco() {
  const sesion = useSesion()
  const cerrar = useCerrarSesion()
  const navegar = useNavigate()
  const { pathname, search, href } = useLocation()
  const [nav, cambiarNav] = useEstadoNavegacion()
  const [cajon, setCajon] = useState(false)
  const [buscando, setBuscando] = useState(false)
  // Con qué texto abre Ctrl+K: vacío, o «nuevo» si se abrió con la tecla N.
  const [textoBuscar, setTextoBuscar] = useState('')
  // Si ya se abrieron alguna vez (para montarlos solo entonces).
  const [usados, setUsados] = useState({ cajon: false, buscar: false, atajos: false })
  const [dialogo, setDialogoActual] = useState<Dialogo | null>(null)
  const setDialogo = useCallback((d: Dialogo | null) => {
    // Los atajos se quedan montados una vez abiertos: así, al cerrar, el foco regresa solo.
    if (d === 'atajos') setUsados((u) => ({ ...u, atajos: true }))
    setDialogoActual(d)
  }, [])
  const [ficha, setFicha] = useState<string | null>(null)

  const modulos = useMemo(() => (sesion ? modulosPara(sesion) : []), [sesion])
  const ubicacion = useMemo(
    () => (sesion ? ubicar(sesion, pathname, search as Record<string, unknown>) : null),
    [sesion, pathname, search],
  )
  const moduloActual = ubicacion && ubicacion.modulo.id !== 'cuenta' ? ubicacion.modulo.id : null
  const pendientes = useQuery({ ...consultaPendientes, enabled: !!sesion })

  // Al llegar a otra pantalla se abre su módulo y se cierra el cajón. Se ajusta al dibujar (no en
  // un efecto) para que el panel no parpadee con el módulo anterior.
  const [abierto, setAbierto] = useState(() => moduloActual ?? leerModulo())
  const [anterior, setAnterior] = useState(href)
  if (href !== anterior) {
    setAnterior(href)
    setCajon(false)
    if (moduloActual) setAbierto(moduloActual)
  }
  useEffect(() => {
    if (abierto) guardarModulo(abierto)
  }, [abierto])

  // La pantalla en que se está: el título de la pestaña (los lectores de pantalla lo anuncian) y
  // las recientes del Inicio. En una ficha, con su folio en cuanto la ficha lo da.
  const nombreActual = ubicacion
    ? ubicacion.enFicha && ficha
      ? ficha
      : (ubicacion.migas.at(-1)?.texto ?? ubicacion.pantalla.texto)
    : null
  const contextoActual = ubicacion
    ? ubicacion.migas
        .slice(0, -1)
        .map((m) => (m.ficha && ficha ? ficha : m.texto))
        .join(' › ')
    : ''
  useEffect(() => {
    document.title = nombreActual ? `${nombreActual} · ${TITULO}` : TITULO
  }, [nombreActual])
  useEffect(() => {
    if (!sesion || !nombreActual || ubicacion?.modulo.id === 'cuenta') return
    guardarReciente(sesion.usuarioId, { href, texto: nombreActual, contexto: contextoActual })
  }, [sesion, href, nombreActual, contextoActual, ubicacion?.modulo.id])

  const abrirBuscar = (texto = '') => {
    setCajon(false)
    setTextoBuscar(texto)
    setUsados((u) => ({ ...u, buscar: true }))
    setBuscando(true)
  }

  // N, / y ? (atajos.ts): solo sin escribir en un campo y sin diálogos abiertos.
  const alAtajo = useEffectEvent((e: KeyboardEvent) => {
    const atajo = atajoDe(e)
    if (!atajo) return
    e.preventDefault()
    if (atajo === 'ayuda') {
      setDialogo('atajos')
    } else if (atajo === 'buscar') {
      const campo = campoDeBusqueda(document.querySelector('main') ?? document)
      if (campo) campo.focus()
      else abrirBuscar()
    } else {
      const alta = altaDeLaSeccion(ubicacion)
      if (alta) void navegar(destino(alta) as Parameters<typeof navegar>[0])
      else abrirBuscar('nuevo')
    }
  })

  // Ctrl+K o ⌘K, desde cualquier lugar (también con el foco en un campo); los demás atajos, no.
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCajon(false)
        setTextoBuscar('')
        setUsados((u) => ({ ...u, buscar: true }))
        setBuscando(true)
        return
      }
      alAtajo(e)
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [])

  const salir = () => cerrar.mutate(undefined, { onSettled: () => navegar({ to: '/login' }) })

  const alCuenta = (accion: AccionCuenta) => {
    setCajon(false)
    if (accion === 'salir') salir()
    else if (accion === 'mis-reportes') void navegar({ to: '/incidentes' })
    else setDialogo(accion)
  }

  const opciones = useMemo<Opcion[]>(() => {
    if (!sesion) return []
    const ir = (p: Parameters<typeof destino>[0]) => () =>
      void navegar(destino(p) as Parameters<typeof navegar>[0])
    return [
      { id: 'inicio', texto: 'Inicio', contexto: '', alElegir: ir({ to: '/' }) },
      ...pantallasPara(sesion).map(({ modulo, seccion, pantalla: p }) => ({
        id: `${modulo.id}|${p.to}|${JSON.stringify(p.params ?? {})}|${JSON.stringify(p.search ?? {})}`,
        texto: p.texto,
        contexto: [modulo.texto, seccion?.texto].filter(Boolean).join(' › '),
        claves: p.claves,
        alElegir: ir(p),
      })),
      {
        id: 'problema',
        texto: 'Reportar un problema',
        contexto: 'Mi cuenta',
        claves: ['incidente', 'error', 'falla', 'ayuda'],
        alElegir: () => setDialogo('problema'),
      },
      {
        id: 'segundo-factor',
        texto: 'Segundo factor',
        contexto: 'Mi cuenta',
        claves: ['código', 'teléfono', 'seguridad'],
        alElegir: () => setDialogo('segundo-factor'),
      },
      {
        id: 'atajos',
        texto: 'Atajos de teclado',
        contexto: 'Mi cuenta',
        claves: ['teclas', 'teclado', 'ayuda'],
        alElegir: () => setDialogo('atajos'),
      },
      // Cerrar sesión no va: se elegiría sin querer al buscar «cerrar mes».
    ]
  }, [sesion, navegar, setDialogo])

  if (!sesion) return null

  const modulo = modulos.find((m) => m.id === abierto && !m.hito && m.id !== 'inicio') ?? null
  const panelVisible = !!modulo && !nav.plegado
  const migas: Miga[] = (ubicacion?.migas ?? []).map((m) => ({
    texto: m.ficha && ficha ? ficha : m.texto,
    ...destino(m),
  }))

  const elegirModulo = (id: string) => {
    setAbierto(id)
    if (nav.plegado) cambiarNav((e) => ({ ...e, plegado: false }))
  }

  const columna = (enCajon: boolean) => (
    <ColumnaModulos
      modulos={modulos}
      abierto={modulo?.id ?? null}
      actual={moduloActual}
      panelVisible={enCajon ? !!modulo : panelVisible}
      sesion={sesion}
      alElegir={elegirModulo}
      alInicio={() => setCajon(false)}
      alCuenta={alCuenta}
      pendientes={totalPendientes(pendientes.data)}
    />
  )

  const panel = (enCajon: boolean) =>
    modulo && (
      <PanelModulo
        modulo={modulo}
        ubicacion={ubicacion}
        seccionesPlegadas={(clave, deFabrica) => nav.secciones[clave] ?? deFabrica}
        alPlegarSeccion={(clave, plegada) =>
          cambiarNav((e) => ({ ...e, secciones: { ...e.secciones, [clave]: plegada } }))
        }
        alPlegar={enCajon ? undefined : () => cambiarNav((e) => ({ ...e, plegado: true }))}
        alNavegar={() => setCajon(false)}
      />
    )

  return (
    <ContextoFicha.Provider value={setFicha}>
      <div className="flex min-h-full">
        <a
          href="#contenido"
          onClick={(e) => {
            e.preventDefault()
            document.getElementById('contenido')?.focus()
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-medium focus:text-marca focus:shadow-lg"
        >
          Saltar al contenido
        </a>
        <div className="sticky top-0 hidden h-screen lg:flex">
          {columna(false)}
          {panelVisible && panel(false)}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="sticky top-0 z-10 flex min-h-14 items-center gap-2 border-b border-borde bg-white px-4 lg:px-8">
            <Boton
              variante="fantasma"
              className="px-3 lg:hidden"
              aria-label="Abrir menú"
              onClick={() => {
                setUsados((u) => ({ ...u, cajon: true }))
                setCajon(true)
              }}
            >
              <Menu aria-hidden className="size-5" />
            </Boton>
            {modulo && nav.plegado && (
              <Boton
                variante="fantasma"
                className="hidden px-2 lg:inline-flex"
                aria-label={`Desplegar panel de ${modulo.texto}`}
                title="Desplegar panel"
                onClick={() => cambiarNav((e) => ({ ...e, plegado: false }))}
              >
                <ChevronsRight aria-hidden className="size-4" />
              </Boton>
            )}
            <div className="min-w-0 flex-1">{migas.length > 0 && <Migas migas={migas} />}</div>
            <button
              type="button"
              onClick={() => abrirBuscar()}
              aria-label="Buscar pantallas y acciones"
              aria-keyshortcuts="Control+K Meta+K"
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-borde bg-fondo px-3 pointer-coarse:min-h-12 text-sm text-tenue hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca sm:min-w-56"
            >
              <Search aria-hidden className="size-4" />
              <span className="hidden sm:inline">Buscar…</span>
              <kbd className="ml-auto hidden rounded border border-borde bg-white px-1.5 font-mono text-xs sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>
          <main id="contenido" tabIndex={-1} className="flex-1 p-4 outline-none md:p-8">
            <Outlet />
          </main>
        </div>

        <Suspense fallback={null}>
          {usados.cajon && (
            <Cajon
              abierto={cajon}
              alCerrar={() => setCajon(false)}
              lado="izquierda"
              titulo="Menú"
              ancho="max-w-[22rem]"
              cuerpo="flex p-0"
            >
              {columna(true)}
              {panel(true)}
            </Cajon>
          )}
          {usados.buscar && (
            <BuscarTodo
              abierto={buscando}
              alCerrar={() => setBuscando(false)}
              opciones={opciones}
              textoInicial={textoBuscar}
            />
          )}
          {usados.atajos && (
            <DialogoAtajos abierto={dialogo === 'atajos'} alCerrar={() => setDialogo(null)} />
          )}
        </Suspense>
        {dialogo === 'problema' && <CajonReportarProblema alCerrar={() => setDialogo(null)} />}
        {dialogo === 'segundo-factor' && <DialogoSegundoFactor alCerrar={() => setDialogo(null)} />}
      </div>
    </ContextoFicha.Provider>
  )
}
