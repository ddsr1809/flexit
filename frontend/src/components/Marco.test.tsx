import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useLocation,
} from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Pendiente } from '@/features/inicio/pendientes'
import { consultaSesion, type Sesion } from '@/sesion/sesion'
import { Marco } from './Marco'
import { leerRecientes } from './navegacion/recientes'
import { useNombreFicha } from './navegacion/ficha'

const ALMACENISTA = ['movimiento:capturar', 'existencias:ver', 'estructura:ver-todo']
const ADMIN = [
  'sistema:administrar',
  'incidente:atender',
  'usuarios:administrar',
  'personas:administrar',
  'existencias:ver',
  'costo:ver-todo',
  'presupuesto:editar',
  'catalogo:editar',
  'estructura:ver-todo',
]
const COORDINACION = [
  'requisicion:crear',
  'documento:autorizar',
  'vale:autorizar',
  'costo:ver-todo',
  'presupuesto:editar',
]

/** Muestra en qué dirección quedó, en lugar de la pantalla real. */
function Donde() {
  const { pathname, searchStr } = useLocation()
  return <h1>Pantalla {pathname + searchStr}</h1>
}

function Requisicion() {
  useNombreFicha('REQ-2027-000042')
  return <h1>La requisición</h1>
}

function montar(permisos: string[], direccion = '/', pendientes: Pendiente[] = []) {
  const sesion: Sesion = {
    usuarioId: 1,
    usuario: 'ana',
    nombre: 'Ana López',
    empresaId: 1,
    empresa: 'RM Alemán',
    roles: [{ clave: 'x', nombre: 'Prueba' }] as Sesion['roles'],
    permisos,
  }
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  cliente.setQueryData(consultaSesion.queryKey, sesion)
  cliente.setQueryData(['pendientes'], pendientes)
  const raiz = createRootRoute()
  const marco = createRoute({ getParentRoute: () => raiz, id: 'marco', component: Marco })
  const requisicion = createRoute({
    getParentRoute: () => marco,
    path: '/requisiciones/$id',
    component: Requisicion,
  })
  const resto = createRoute({ getParentRoute: () => marco, path: '$', component: Donde })
  const inicio = createRoute({ getParentRoute: () => marco, path: '/', component: Donde })
  const router = createRouter({
    routeTree: raiz.addChildren([marco.addChildren([inicio, requisicion, resto])]),
    history: createMemoryHistory({ initialEntries: [direccion] }),
  })
  const usuario = userEvent.setup()
  const vista = render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { usuario, router, vista }
}

const columna = () => screen.getByRole('navigation', { name: 'Módulos' })
const migas = () => screen.getByRole('navigation', { name: 'Migas' })

beforeEach(() => localStorage.clear())

describe('marco con módulos (I3)', () => {
  it('cada quien ve solo sus módulos; lo de hitos siguientes, apagado', async () => {
    montar(ALMACENISTA)
    const nav = await screen.findByRole('navigation', { name: 'Módulos' })
    const botones = within(nav)
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(botones).toEqual(['Obra', 'Almacén', 'Compras'])
    expect(within(nav).queryByText('Presupuestos')).toBeNull()
  })

  it('Presupuestos llega en H10 a H12: se ve apagado para quien editará presupuesto', async () => {
    montar(COORDINACION)
    const nav = await screen.findByRole('navigation', { name: 'Módulos' })
    const presupuestos = within(nav).getByTitle('Llega en H10–H12')
    expect(presupuestos).toHaveTextContent('Presupuestos')
    expect(presupuestos).toHaveAttribute('aria-disabled', 'true')
    expect(within(nav).queryByRole('button', { name: /Presupuestos/ })).toBeNull()
  })

  it('dos clics: el módulo abre su panel y la pantalla se abre con sus migas', async () => {
    const { usuario } = montar(ADMIN)
    await usuario.click(
      within(await screen.findByRole('navigation', { name: 'Módulos' })).getByRole('button', {
        name: 'Administración',
      }),
    )
    const panel = screen.getByRole('navigation', { name: 'Pantallas de Administración' })
    expect(within(panel).queryByRole('link', { name: 'Vale de salida' })).toBeNull()
    await usuario.click(within(panel).getByRole('link', { name: 'Alias' }))

    expect(await screen.findByRole('heading', { name: 'Pantalla /migracion/alias' })).toBeVisible()
    expect(
      within(migas())
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Administración', 'Migración', 'Alias'])
    expect(within(panel).getByRole('link', { name: 'Alias' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('al entrar directo a una pantalla se abre su módulo', async () => {
    montar(ALMACENISTA, '/conteos')
    const panel = await screen.findByRole('navigation', { name: 'Pantallas de Almacén' })
    expect(within(panel).getByRole('link', { name: 'Conteos' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(columna()).getByRole('button', { name: 'Almacén' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('las secciones se pliegan y el panel se pliega; se recuerda al volver', async () => {
    const { usuario, vista } = montar(ALMACENISTA, '/existencias')
    const panel = await screen.findByRole('navigation', { name: 'Pantallas de Almacén' })
    // «Nuevo documento» empieza plegada.
    const nuevo = within(panel).getByRole('button', { name: 'Nuevo documento' })
    expect(nuevo).toHaveAttribute('aria-expanded', 'false')
    expect(within(panel).queryByRole('link', { name: 'Vale de salida' })).toBeNull()
    await usuario.click(nuevo)
    expect(within(panel).getByRole('link', { name: 'Vale de salida' })).toBeVisible()

    await usuario.click(within(panel).getByRole('button', { name: 'Plegar panel' }))
    expect(screen.queryByRole('navigation', { name: 'Pantallas de Almacén' })).toBeNull()
    vista.unmount()

    const { usuario: otro } = montar(ALMACENISTA, '/existencias')
    await screen.findByRole('navigation', { name: 'Módulos' })
    expect(screen.queryByRole('navigation', { name: 'Pantallas de Almacén' })).toBeNull()
    await otro.click(screen.getByRole('button', { name: 'Desplegar panel de Almacén' }))
    const deNuevo = screen.getByRole('navigation', { name: 'Pantallas de Almacén' })
    expect(within(deNuevo).getByRole('link', { name: 'Vale de salida' })).toBeVisible()
  })

  it('la ficha pone su folio en las migas, que regresan a la búsqueda', async () => {
    montar(COORDINACION, '/requisiciones/42')
    await screen.findByRole('heading', { name: 'La requisición' })
    await waitFor(() => expect(migas()).toHaveTextContent('REQ-2027-000042'))
    expect(within(migas()).getByRole('link', { name: 'Buscar requisiciones' })).toHaveAttribute(
      'href',
      '/requisiciones',
    )
  })

  it('Ctrl+K busca pantallas sin acentos y solo las que puede abrir', async () => {
    const { usuario } = montar(ALMACENISTA)
    await screen.findByRole('navigation', { name: 'Módulos' })
    await usuario.keyboard('{Control>}k{/Control}')
    const buscar = await screen.findByRole('combobox', { name: 'Buscar pantallas y acciones' })
    expect(buscar).toHaveFocus()

    await usuario.type(buscar, 'cierre')
    expect(screen.queryByRole('option', { name: /Cierre de mes/ })).toBeNull()

    await usuario.clear(buscar)
    await usuario.type(buscar, 'karde')
    expect(screen.getByRole('option', { name: /Existencias/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await usuario.clear(buscar)
    await usuario.type(buscar, 'vale salida')
    await usuario.keyboard('{Enter}')
    expect(
      await screen.findByRole('heading', { name: 'Pantalla /movimientos/nuevo/salida' }),
    ).toBeVisible()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('Ctrl+K se mueve con flechas y lleva a la vista de un reporte', async () => {
    const { usuario } = montar(ADMIN)
    await screen.findByRole('navigation', { name: 'Módulos' })
    await usuario.click(screen.getByRole('button', { name: 'Buscar pantallas y acciones' }))
    await usuario.type(await screen.findByRole('combobox'), 'costo')
    const opciones = screen.getAllByRole('option')
    expect(opciones[0]).toHaveAttribute('aria-selected', 'true')
    await usuario.keyboard('{ArrowDown}')
    expect(opciones[1]).toHaveAttribute('aria-selected', 'true')
    await usuario.keyboard('{ArrowUp}{ArrowUp}')
    expect(opciones.at(-1)).toHaveAttribute('aria-selected', 'true')

    await usuario.clear(screen.getByRole('combobox'))
    await usuario.type(screen.getByRole('combobox'), 'avisos')
    await usuario.keyboard('{Enter}')
    expect(
      await screen.findByRole('heading', { name: 'Pantalla /reportes?vista=avisos' }),
    ).toBeVisible()
    expect(within(migas()).getByText('Avisos de presupuesto')).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('Mi cuenta lleva a Mis reportes y muestra quién está en sesión', async () => {
    const { usuario } = montar(ALMACENISTA)
    await screen.findByRole('button', { name: 'Mi cuenta' })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mi cuenta' })).toBeEnabled())
    await usuario.click(screen.getByRole('button', { name: 'Mi cuenta' }))
    expect(screen.getByText('Ana López')).toBeVisible()
    await usuario.click(screen.getByRole('menuitem', { name: 'Mis reportes' }))
    expect(await screen.findByRole('heading', { name: 'Pantalla /incidentes' })).toBeVisible()
    expect(
      within(migas())
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Mi cuenta', 'Mis reportes'])
  })
})

describe('atajos, pendientes y recientes (I6)', () => {
  it('Inicio avisa cuántos pendientes hay (solo los que sabe mostrar)', async () => {
    montar(ALMACENISTA, '/existencias', [
      { clave: 'documentos-por-aplicar', cuantos: 3, hayMas: false },
      { clave: 'conteos-abiertos', cuantos: 1, hayMas: false },
      { clave: 'algo-nuevo-del-backend', cuantos: 9, hayMas: false },
    ])
    expect(
      await within(await screen.findByRole('navigation', { name: 'Módulos' })).findByRole('link', {
        name: /^Inicio\s*, 4 pendientes$/,
      }),
    ).toHaveAttribute('href', '/')
  })

  it('N en una búsqueda lleva al alta de su sección', async () => {
    const { usuario, router } = montar(COORDINACION, '/requisiciones')
    await screen.findByRole('heading', { name: 'Pantalla /requisiciones' })
    await usuario.keyboard('n')
    await waitFor(() => expect(router.state.location.pathname).toBe('/requisiciones/nueva'))
  })

  it('N donde no hay alta abre Ctrl+K con lo que se puede dar de alta', async () => {
    const { usuario } = montar(ALMACENISTA, '/existencias')
    await screen.findByRole('heading', { name: 'Pantalla /existencias' })
    await usuario.keyboard('n')
    expect(await screen.findByRole('combobox')).toHaveValue('nuevo')
    expect(screen.getByRole('option', { name: /Vale de salida/ })).toBeVisible()
    expect(screen.queryByRole('option', { name: /Existencias/ })).toBeNull()
  })

  it('/ sin campo de búsqueda abre Ctrl+K; ? muestra los atajos y Esc los cierra', async () => {
    const { usuario } = montar(ALMACENISTA, '/existencias')
    await screen.findByRole('heading', { name: 'Pantalla /existencias' })
    await usuario.keyboard('/')
    expect(await screen.findByRole('combobox')).toHaveFocus()
    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('combobox')).toBeNull())

    await usuario.keyboard('?')
    const atajos = await screen.findByRole('dialog', { name: 'Atajos de teclado' })
    expect(within(atajos).getByText('Ir al campo de búsqueda de la pantalla')).toBeVisible()
    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('la pestaña lleva el nombre de la pantalla y la ficha queda en recientes con su folio', async () => {
    montar(COORDINACION, '/requisiciones/42')
    await screen.findByRole('heading', { name: 'La requisición' })
    await waitFor(() => expect(document.title).toBe('REQ-2027-000042 · Sistema para constructora'))
    expect(leerRecientes(1)[0]).toEqual({
      href: '/requisiciones/42',
      texto: 'REQ-2027-000042',
      contexto: 'Compras › Requisiciones › Buscar requisiciones',
    })
  })

  it('«Saltar al contenido» lleva el foco al contenido', async () => {
    const { usuario } = montar(ALMACENISTA, '/existencias')
    await screen.findByRole('heading', { name: 'Pantalla /existencias' })
    await usuario.click(screen.getByRole('link', { name: 'Saltar al contenido' }))
    expect(screen.getByRole('main')).toHaveFocus()
  })
})
