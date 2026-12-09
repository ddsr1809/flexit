import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { montarConRutas } from '@/pruebas/conRutas'
import type { Sesion } from '@/sesion/sesion'
import type { Usuario } from './consultas'
import { PantallaUsuario } from './PantallaUsuario'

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
  correo: 'almacen@ejemplo.mx',
  activo: true,
  roles: [{ clave: 'almacenista', nombre: 'Almacenista' }],
  segundoFactor: true,
  version: 3,
}

const respuesta = (estado: number, cuerpo?: unknown) =>
  estado < 300
    ? { data: cuerpo, response: new Response(null, { status: estado }) }
    : { error: cuerpo, response: new Response(null, { status: estado }) }

const { api } = vi.hoisted(() => ({
  api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), PUT: vi.fn(), DELETE: vi.fn() },
}))
vi.mock('@/api/cliente', () => ({ api }))

vi.mock('@/sesion/sesion', async (original) => {
  const real = await original<typeof import('@/sesion/sesion')>()
  return { ...real, useSesion: () => ({ usuarioId: 1, permisos: [] }) as unknown as Sesion }
})

beforeEach(() => {
  vi.clearAllMocks()
  api.GET.mockImplementation(async (ruta: string) =>
    respuesta(200, ruta === '/api/v1/usuarios' ? [admin, almacenista] : []),
  )
})

const masAcciones = () => screen.findByRole('button', { name: /Más acciones/ })

test('la ficha muestra sus datos, con «Editar» como acción principal', async () => {
  montarConRutas(() => <PantallaUsuario id={2} />)

  expect(await screen.findByRole('heading', { name: 'Almacenista Uno' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Editar' })).toHaveAttribute('href', '/usuarios/2/editar')
  const datos = screen.getByRole('tabpanel')
  expect(within(datos).getByText('almacen@ejemplo.mx')).toBeVisible()
  expect(within(datos).getByText('Almacenista')).toBeVisible()
})

test('la propia cuenta no tiene baja ni restablecer', async () => {
  montarConRutas(() => <PantallaUsuario id={1} />)

  expect(await screen.findByRole('heading', { name: 'Administración' })).toBeVisible()
  expect(screen.getByText('Tu cuenta')).toBeVisible()
  expect(screen.queryByRole('button', { name: /Más acciones/ })).toBeNull()
})

test('desactivar se confirma y manda la versión en If-Match', async () => {
  api.PATCH.mockResolvedValue(respuesta(200, { ...almacenista, activo: false, version: 4 }))
  const usuario = userEvent.setup()
  montarConRutas(() => <PantallaUsuario id={2} />)

  await usuario.click(await masAcciones())
  await usuario.click(await screen.findByRole('menuitem', { name: 'Desactivar' }))
  const dialogo = await screen.findByRole('alertdialog')
  expect(api.PATCH).not.toHaveBeenCalled()
  await usuario.click(within(dialogo).getByRole('button', { name: 'Desactivar' }))

  expect(api.PATCH).toHaveBeenCalledWith('/api/v1/usuarios/{id}', {
    params: { path: { id: 2 }, header: { 'If-Match': '3' } },
    body: { activo: false },
  })
})

test('borrar a quien ya tiene historia explica por qué no se puede', async () => {
  api.DELETE.mockResolvedValue(respuesta(409, { codigo: 'USUARIO_CON_HISTORIA' }))
  const usuario = userEvent.setup()
  montarConRutas(() => <PantallaUsuario id={2} />)

  await usuario.click(await masAcciones())
  await usuario.click(await screen.findByRole('menuitem', { name: 'Borrar' }))
  const dialogo = await screen.findByRole('alertdialog')
  await usuario.click(within(dialogo).getByRole('button', { name: 'Borrar' }))

  expect(api.DELETE).toHaveBeenCalledWith('/api/v1/usuarios/{id}', {
    params: { path: { id: 2 } },
  })
  expect(await within(dialogo).findByText(/ya tiene historia en el sistema/)).toBeVisible()
})

test('restablecer el segundo factor solo aparece si lo tiene', async () => {
  api.DELETE.mockResolvedValue(respuesta(204))
  const usuario = userEvent.setup()
  montarConRutas(() => <PantallaUsuario id={2} />)

  await usuario.click(await masAcciones())
  await usuario.click(await screen.findByRole('menuitem', { name: 'Restablecer segundo factor' }))
  const dialogo = await screen.findByRole('alertdialog')
  await usuario.click(within(dialogo).getByRole('button', { name: 'Restablecer' }))

  expect(api.DELETE).toHaveBeenCalledWith('/api/v1/usuarios/{id}/segundo-factor', {
    params: { path: { id: 2 } },
  })
})

test('un usuario que no existe regresa a la búsqueda', async () => {
  montarConRutas(() => <PantallaUsuario id={99} />)
  expect(await screen.findByText('Ese usuario ya no existe.')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Volver a usuarios' })).toHaveAttribute(
    'href',
    '/usuarios',
  )
})
