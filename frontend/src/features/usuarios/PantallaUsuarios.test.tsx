import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { components } from '@/api/esquema'
import type { Sesion } from '@/sesion/sesion'
import { PantallaUsuarios } from './PantallaUsuarios'

type Usuario = components['schemas']['UsuarioDto']

const admin: Usuario = {
  id: 1,
  usuario: 'admin',
  nombre: 'Administración',
  activo: true,
  roles: [{ clave: 'admin', nombre: 'Administración' }],
  segundoFactor: false,
  version: 0,
}
const almacenista: Usuario = {
  id: 2,
  usuario: 'almacen.uno',
  nombre: 'Almacenista Uno',
  activo: true,
  roles: [{ clave: 'almacenista', nombre: 'Almacenista' }],
  segundoFactor: false,
  version: 3,
}

const respuesta = (estado: number, cuerpo?: unknown) =>
  estado < 300
    ? { data: cuerpo, response: new Response(null, { status: estado }) }
    : { error: cuerpo, response: new Response(null, { status: estado }) }

const { api } = vi.hoisted(() => ({
  api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
}))
vi.mock('@/api/cliente', () => ({ api }))

vi.mock('@/sesion/sesion', async (original) => {
  const real = await original<typeof import('@/sesion/sesion')>()
  return { ...real, useSesion: () => ({ usuarioId: 1 }) as Sesion }
})

function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <PantallaUsuarios />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  api.GET.mockImplementation(async (ruta: string) =>
    respuesta(200, ruta === '/api/v1/usuarios' ? [admin, almacenista] : []),
  )
})

test('la propia cuenta no tiene botones de baja', async () => {
  pintar()
  const fila = (await screen.findByRole('cell', { name: 'admin' })).closest('tr')!
  expect(within(fila).getByText('Tu cuenta')).toBeInTheDocument()
  expect(within(fila).queryByRole('button', { name: /Desactivar|Borrar/ })).toBeNull()
})

test('desactivar manda la versión en If-Match', async () => {
  api.PATCH.mockResolvedValue(respuesta(200, { ...almacenista, activo: false, version: 4 }))
  pintar()

  await userEvent.click(await screen.findByRole('button', { name: 'Desactivar a almacen.uno' }))

  expect(api.PATCH).toHaveBeenCalledWith('/api/v1/usuarios/{id}', {
    params: { path: { id: 2 }, header: { 'If-Match': '3' } },
    body: { activo: false },
  })
})

test('borrar pide confirmación y explica si el usuario ya tiene historia', async () => {
  api.DELETE.mockResolvedValue(respuesta(409, { codigo: 'USUARIO_CON_HISTORIA' }))
  pintar()

  await userEvent.click(await screen.findByRole('button', { name: 'Borrar a almacen.uno' }))
  expect(api.DELETE).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))

  expect(api.DELETE).toHaveBeenCalledWith('/api/v1/usuarios/{id}', {
    params: { path: { id: 2 } },
  })
  expect(await screen.findByText(/ya tiene historia en el sistema/)).toBeInTheDocument()
})
