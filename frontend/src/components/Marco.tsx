import { Outlet, useLocation, useNavigate } from '@tanstack/react-router'
import { ChevronsRight, Menu, Search } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Boton } from '@/components/ui/boton'
import { Migas, type Miga } from '@/components/ui/migas'
import { DialogoSegundoFactor } from '@/features/sesion/SegundoFactorPropio'
import { CajonReportarProblema } from '@/features/soporte/ReportarProblema'
import { useCerrarSesion, useSesion } from '@/sesion/sesion'
import { destino, modulosPara, pantallasPara, ubicar } from './menu'
import type { Opcion } from './navegacion/buscar'
import { ColumnaModulos } from './navegacion/Columna'
import { guardarModulo, leerModulo, useEstadoNavegacion } from './navegacion/estado'
import { ContextoFicha } from './navegacion/ficha'
import type { AccionCuenta } from './navegacion/MiCuenta'
import { PanelModulo } from './navegacion/Panel'

// El cajón del menú y Ctrl+K llevan los diálogos de Radix: se descargan la primera vez que se
// abren, así el JS inicial no crece. Una vez abiertos se quedan montados para que, al cerrarse,
// el foco regrese a donde estaba.
const Cajon = lazy(() => import('@/components/ui/cajon').then((m) => ({ default: m.Cajon })))
const BuscarTodo = lazy(() =>
  import('./navegacion/BuscarTodo').then((m) => ({ default: m.BuscarTodo })),
)

type Dialogo = 'problema' | 'segundo-factor'

/**
 * Marco de toda pantalla con sesión (I3): columna de módulos y panel del módulo abierto (en
 * pantallas angostas, un cajón), barra con las migas y Ctrl+K, y el contenido.
 */
export function Marco() {
  const sesion = useSesion()
  const cerrar = useCerrarSesion()
  const navegar = useNavigate()
  const { pathname, search, href } = useLocation()
  const [nav, cambiarNav] = useEstadoNavegacion()
  const [cajon, setCajon] = useState(false)
  const [buscando, setBuscando] = useState(false)
  // Si ya se abrieron alguna vez (para montarlos solo entonces).
  const [usados, setUsados] = useState({ cajon: false, buscar: false })
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [ficha, setFicha] = useState<string | null>(null)

  const modulos = useMemo(() => (sesion ? modulosPara(sesion) : []), [sesion])
  const ubicacion = useMemo(
    () => (sesion ? ubicar(sesion, pathname, search as Record<string, unknown>) : null),
    [sesion, pathname, search],
  )
  const moduloActual = ubicacion && ubicacion.modulo.id !== 'cuenta' ? ubicacion.modulo.id : null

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

  // Ctrl+K o ⌘K, desde cualquier lugar (también con el foco en un campo).
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCajon(false)
        setUsados((u) => ({ ...u, buscar: true }))
        setBuscando(true)
      }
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
      // Cerrar sesión no va: se elegiría sin querer al buscar «cerrar mes».
    ]
  }, [sesion, navegar])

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
              onClick={() => {
                setUsados((u) => ({ ...u, buscar: true }))
                setBuscando(true)
              }}
              aria-label="Buscar pantallas y acciones"
              aria-keyshortcuts="Control+K Meta+K"
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-borde bg-fondo px-3 text-sm text-tenue hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca sm:min-w-56"
            >
              <Search aria-hidden className="size-4" />
              <span className="hidden sm:inline">Buscar…</span>
              <kbd className="ml-auto hidden rounded border border-borde bg-white px-1.5 font-mono text-xs sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>
          <main className="flex-1 p-4 md:p-8">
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
            />
          )}
        </Suspense>
        {dialogo === 'problema' && <CajonReportarProblema alCerrar={() => setDialogo(null)} />}
        {dialogo === 'segundo-factor' && <DialogoSegundoFactor alCerrar={() => setDialogo(null)} />}
      </div>
    </ContextoFicha.Provider>
  )
}
