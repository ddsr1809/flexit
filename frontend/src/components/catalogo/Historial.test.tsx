import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { CambioRegistro } from './consultas'
import { Historial } from './Historial'

const { api } = vi.hoisted(() => ({ api: { GET: vi.fn() } }))
vi.mock('@/api/cliente', () => ({ api }))

const respuesta = (cuerpo: unknown) => ({
  data: cuerpo,
  response: new Response(null, { status: 200 }),
})

function pintar(cambios: CambioRegistro[], props: Partial<Parameters<typeof Historial>[0]> = {}) {
  api.GET.mockResolvedValue(respuesta(cambios))
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <Historial entidad="usuarios" id={4} {...props} />
    </QueryClientProvider>,
  )
}

test('pide el historial del registro y lo muestra del más reciente al más viejo', async () => {
  pintar(
    [
      {
        fecha: '2026-12-08T20:15:00Z',
        operacion: 'UPDATE',
        tabla: 'usuario',
        usuario: 'Ana López',
        campos: [
          { campo: 'nombre', antes: 'Rosa', despues: 'Rosa Martínez' },
          { campo: 'activo', antes: 'true', despues: 'false' },
          { campo: 'correo', despues: 'rosa@ejemplo.mx' },
        ],
      },
      {
        fecha: '2026-12-01T16:00:00Z',
        operacion: 'INSERT',
        tabla: 'usuario',
        campos: [{ campo: 'usuario', despues: 'rosa' }],
      },
    ],
    { etiquetas: { nombre: 'Nombre', activo: 'Activo' } },
  )

  const lista = await screen.findByRole('list', { name: 'Historial' })
  expect(api.GET).toHaveBeenCalledWith('/api/v1/historial/{entidad}/{id}', {
    params: { path: { entidad: 'usuarios', id: 4 } },
  })
  const [cambio, alta] = Array.from(lista.children)
  expect(cambio).toHaveTextContent('Cambio · 08/12/2026')
  expect(cambio).toHaveTextContent('Ana López')
  expect(cambio).toHaveTextContent('Nombre: Rosa → Rosa Martínez')
  expect(cambio).toHaveTextContent('Activo: Sí → No')
  expect(cambio).toHaveTextContent('Correo: (vacío) → rosa@ejemplo.mx')
  expect(alta).toHaveTextContent('Alta · 01/12/2026')
  expect(alta).toHaveTextContent('Sistema')
  expect(alta).toHaveTextContent('Usuario: rosa')
})

test('lo de una tabla ligada se lee como algo que se agregó o se quitó', async () => {
  pintar(
    [
      {
        fecha: '2026-12-08T20:15:00Z',
        operacion: 'DELETE',
        tabla: 'usuario_rol',
        usuario: 'Ana López',
        campos: [{ campo: 'rol', antes: 'almacenista' }],
      },
    ],
    {
      ligadas: { usuario_rol: 'Rol' },
      valor: (campo, t) => (campo === 'rol' ? t.toUpperCase() : undefined),
    },
  )
  const lista = await screen.findByRole('list', { name: 'Historial' })
  expect(lista).toHaveTextContent('Se quitó: rol')
  expect(lista).toHaveTextContent('Rol: ALMACENISTA')
})

test('sin cambios lo dice', async () => {
  pintar([])
  expect(await screen.findByText(/No hay cambios registrados/)).toBeInTheDocument()
})
