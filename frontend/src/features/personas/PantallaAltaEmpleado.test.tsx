import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { montarConRutas } from '@/pruebas/conRutas'
import type { Persona } from './consultas'
import { PantallaAltaEmpleado } from './PantallaAltaEmpleado'

const respuesta = (estado: number, cuerpo?: unknown) =>
  estado < 300
    ? { data: cuerpo, response: new Response(null, { status: estado }) }
    : { error: cuerpo, response: new Response(null, { status: estado }) }

const { api } = vi.hoisted(() => ({ api: { GET: vi.fn(), POST: vi.fn() } }))
vi.mock('@/api/cliente', () => ({ api }))

const juan: Persona = {
  id: 7,
  nombre: 'Juan Pérez López',
  nss: '12345678901',
  revisar: false,
  activa: true,
  importada: true,
  version: 0,
}

beforeEach(() => {
  vi.clearAllMocks()
  api.GET.mockResolvedValue(respuesta(200, []))
})

test('manda el alta sin espacios de más y sin los campos vacíos', async () => {
  api.POST.mockResolvedValue(respuesta(201, { ...juan, id: 8, nombre: 'Pedro Ruiz' }))
  const usuario = userEvent.setup()
  montarConRutas(() => <PantallaAltaEmpleado />)

  await usuario.type(await screen.findByLabelText('Nombre completo'), '  Pedro Ruiz ')
  await usuario.type(screen.getByLabelText('CURP'), 'ruip800101hdfrpn09')
  await usuario.click(screen.getByRole('button', { name: 'Dar de alta' }))

  expect(api.POST).toHaveBeenCalledWith('/api/v1/personas', {
    body: {
      nombre: 'Pedro Ruiz',
      nss: undefined,
      curp: 'ruip800101hdfrpn09',
      nota: undefined,
      revisar: false,
    },
  })
})

test('los errores del servidor van junto a su campo y el duplicado dice quién lo tiene', async () => {
  api.POST.mockResolvedValueOnce(
    respuesta(400, { codigo: 'VALIDACION', campos: { nss: '11 dígitos' } }),
  )
  const usuario = userEvent.setup()
  montarConRutas(() => <PantallaAltaEmpleado />)

  await usuario.type(await screen.findByLabelText('Nombre completo'), 'Pedro Ruiz')
  await usuario.type(screen.getByLabelText('NSS (11 dígitos)'), '123')
  await usuario.click(screen.getByRole('button', { name: 'Dar de alta' }))
  expect(await screen.findByText('11 dígitos')).toBeVisible()
  expect(screen.getByLabelText('NSS (11 dígitos)')).toHaveAttribute('aria-invalid', 'true')

  api.POST.mockResolvedValueOnce(
    respuesta(409, {
      codigo: 'PERSONA_DUPLICADA',
      detail: 'Juan Pérez López ya tiene ese NSS',
    }),
  )
  await usuario.click(screen.getByRole('button', { name: 'Dar de alta' }))
  expect(await screen.findByText('Juan Pérez López ya tiene ese NSS')).toBeVisible()
})

test('al escribir el nombre muestra los parecidos para no repetirlo', async () => {
  api.GET.mockResolvedValue(respuesta(200, [juan]))
  const usuario = userEvent.setup()
  montarConRutas(() => <PantallaAltaEmpleado />)

  await usuario.type(await screen.findByLabelText('Nombre completo'), 'juan perez')

  const parecidos = await screen.findByRole('note', { name: 'Parecidos' })
  expect(parecidos).toHaveTextContent('Juan Pérez López · NSS 12345678901')
  expect(api.GET).toHaveBeenCalledWith('/api/v1/personas', {
    params: { query: { q: 'juan perez', soloRevisar: false } },
  })
})
