import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { SegundoFactorPropio } from './SegundoFactorPropio'

const { POST, GET } = vi.hoisted(() => ({ POST: vi.fn(), GET: vi.fn() }))
vi.mock('@/api/cliente', () => ({ api: { POST, GET }, cerrarSesionEnServidor: vi.fn() }))

function conConsultas(hijo: ReactNode) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={cliente}>{hijo}</QueryClientProvider>
}

const estado = (activo: boolean, obligatorio: boolean, activoEnServidor = true) => ({
  data: { activo, obligatorio, activoEnServidor },
  response: new Response(),
})

beforeEach(() => {
  POST.mockReset()
  GET.mockReset()
})

describe('segundo factor propio', () => {
  it('lo desactiva con el código de la app si el rol no lo obliga', async () => {
    GET.mockResolvedValueOnce(estado(true, false)).mockResolvedValue(estado(false, false))
    POST.mockResolvedValue({ response: new Response(null, { status: 204 }) })
    render(conConsultas(<SegundoFactorPropio />))
    await userEvent.click(screen.getByRole('button', { name: 'Segundo factor' }))
    await userEvent.type(await screen.findByLabelText('Código de 6 dígitos'), '123 456')
    await userEvent.click(screen.getByRole('button', { name: 'Desactivar' }))
    expect(await screen.findByText(/quedó desactivado/)).toBeInTheDocument()
    expect(POST).toHaveBeenCalledWith('/api/v1/auth/segundo-factor/desactivar', {
      body: { codigo: '123456' },
    })
  })

  it('no ofrece desactivarlo cuando el rol lo obliga', async () => {
    GET.mockResolvedValue(estado(true, true))
    render(conConsultas(<SegundoFactorPropio />))
    await userEvent.click(screen.getByRole('button', { name: 'Segundo factor' }))
    expect(await screen.findByText(/es obligatorio/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument()
  })

  it('avisa cuando está apagado en el servidor', async () => {
    GET.mockResolvedValue(estado(false, false, false))
    render(conConsultas(<SegundoFactorPropio />))
    await userEvent.click(screen.getByRole('button', { name: 'Segundo factor' }))
    expect(await screen.findByText(/apagado temporalmente/)).toBeInTheDocument()
    expect(screen.getByText('No tienes el segundo factor activo.')).toBeInTheDocument()
  })
})
