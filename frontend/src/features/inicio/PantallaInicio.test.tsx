import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { guardarReciente } from '@/components/navegacion/recientes'
import { consultaSesion, type Sesion } from '@/sesion/sesion'
import type { Pendiente } from './pendientes'
import { PantallaInicio } from './PantallaInicio'

const { api } = vi.hoisted(() => ({ api: { GET: vi.fn() } }))
vi.mock('@/api/cliente', () => ({ api }))

const ALMACENISTA = ['movimiento:capturar', 'existencias:ver', 'estructura:ver-todo']

function montar(permisos: string[], pendientes: Pendiente[]) {
  const sesion: Sesion = {
    usuarioId: 5,
    usuario: 'pepe',
    nombre: 'Pepe Ruiz',
    empresaId: 1,
    empresa: 'RM Alemán',
    roles: [{ clave: 'almacenista', nombre: 'Almacenista' }] as Sesion['roles'],
    permisos,
  }
  api.GET.mockImplementation(async (ruta: string) =>
    ruta === '/api/v1/pendientes'
      ? { data: pendientes, response: new Response(null, { status: 200 }) }
      : { data: { version: 'abcdef0123', entorno: 'pruebas' }, response: new Response() },
  )
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  cliente.setQueryData(consultaSesion.queryKey, sesion)
  const raiz = createRootRoute({ component: PantallaInicio })
  const router = createRouter({ routeTree: raiz, history: createMemoryHistory() })
  return render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

beforeEach(() => localStorage.clear())

describe('Inicio por rol (I6)', () => {
  it('el almacenista llega a su trabajo del día con un clic', async () => {
    montar(ALMACENISTA, [
      { clave: 'requisiciones-por-surtir', cuantos: 4, hayMas: false },
      { clave: 'pedidos-por-recibir', cuantos: 1, hayMas: false },
      { clave: 'conteos-abiertos', cuantos: 0, hayMas: false },
    ])
    const surtir = await screen.findByRole('link', { name: /4\s*Requisiciones por surtir/ })
    expect(surtir).toHaveAttribute('href', '/requisiciones?estado=autorizada')
    expect(screen.getByRole('link', { name: /1\s*Pedidos por recibir/ })).toHaveAttribute(
      'href',
      '/pedidos?estado=enviado',
    )
    expect(screen.getByText('Al día en: conteos abiertos.')).toBeVisible()
  })

  it('accesos «Nuevo…» según sus permisos', async () => {
    montar(ALMACENISTA, [])
    const nuevo = within(await screen.findByRole('region', { name: 'Nuevo…' }))
    expect(nuevo.getByRole('link', { name: 'Vale de salida' })).toHaveAttribute(
      'href',
      '/movimientos/nuevo/salida',
    )
    expect(nuevo.queryByRole('link', { name: 'Nueva requisición' })).toBeNull()
    expect(nuevo.queryByRole('link', { name: 'Alta de material' })).toBeNull()
  })

  it('sin nada pendiente dice que está al día; muestra las recientes', async () => {
    guardarReciente(5, {
      href: '/requisiciones/42',
      texto: 'REQ-2027-000042',
      contexto: 'Compras › Requisiciones',
    })
    montar(ALMACENISTA, [{ clave: 'documentos-por-aplicar', cuantos: 0, hayMas: false }])
    expect(await screen.findByText('Estás al día: no hay nada esperándote.')).toBeVisible()
    const recientes = within(screen.getByRole('region', { name: 'Recientes' }))
    expect(recientes.getByRole('link', { name: /REQ-2027-000042/ })).toHaveAttribute(
      'href',
      '/requisiciones/42',
    )
  })
})
