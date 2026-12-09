import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { montarConRutas } from '@/pruebas/conRutas'
import type { Sesion } from '@/sesion/sesion'
import type { DetalleApertura } from './consultas'
import { PantallaApertura } from './PantallaApertura'

const base: DetalleApertura = {
  apertura: {
    id: 7,
    folio: 'APE-2026-000007',
    estado: 'abierta',
    almacenId: 1,
    almacen: 'COR · Almacén Corceles',
    conteoId: 9,
    conteoFolio: 'CON-2026-000009',
    fecha: '2026-12-01',
    abrio: 'Administración',
    version: 1,
  },
  resumen: {
    materiales: 3,
    contados: 1,
    sinContar: 2,
    conExistencia: 1,
    sinCosto: 0,
    prestamosListos: 0,
    prestamosPendientes: 0,
    prestamosDescartados: 0,
    conFotoExcel: true,
    importe: 2100,
  },
  lineas: [
    {
      materialId: 1,
      clave: 'CEM',
      material: 'Cemento gris 50 kg',
      unidad: 'SAC',
      contado: 10,
      prestado: 0,
      cantidad: 10,
      faltaCosto: false,
    },
    {
      materialId: 2,
      clave: 'ROD',
      material: 'Rodillo',
      unidad: 'PZA',
      prestado: 0,
      cantidad: 0,
      faltaCosto: false,
    },
  ],
  prestamos: [],
  faltaParaFirmar: ['Faltan 2 materiales por contar'],
  huella: 'h-1',
}

let detalle = base
let permisos: string[] = []

const { api } = vi.hoisted(() => ({
  api: { GET: vi.fn(), POST: vi.fn(), PUT: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
}))
vi.mock('@/api/cliente', () => ({ api }))

vi.mock('@/sesion/sesion', async (original) => {
  const real = await original<typeof import('@/sesion/sesion')>()
  return { ...real, useSesion: () => ({ usuarioId: 1, permisos }) as unknown as Sesion }
})

vi.mock('./consultas', async (original) => {
  const real = await original<typeof import('./consultas')>()
  return {
    ...real,
    consultasInventario: {
      ...real.consultasInventario,
      apertura: (id: number) => ({ queryKey: ['apertura', id], queryFn: async () => detalle }),
    },
  }
})

beforeEach(() => {
  vi.clearAllMocks()
  detalle = base
  permisos = []
})

describe('apertura en pasos', () => {
  it('contando: abre en el paso Conteo y la acción principal lleva al conteo', async () => {
    permisos = ['movimiento:capturar']
    montarConRutas(() => <PantallaApertura id={7} />)

    expect(await screen.findByRole('tab', { name: /Conteo \(1 de 3\)/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    const capturar = screen.getByRole('link', { name: 'Capturar el conteo' })
    expect(capturar).toHaveAttribute('href', '/conteos/9')
    // En el paso Conteo se ven primero los que faltan, sin costos.
    expect(screen.getByRole('cell', { name: 'Rodillo' })).toBeInTheDocument()
    expect(screen.queryByRole('cell', { name: 'Cemento gris 50 kg' })).not.toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Costo sin IVA' })).not.toBeInTheDocument()
  })

  it('en firma: abre en Firmas y «Firmar y aplicar» confirma antes de mandar la huella', async () => {
    const user = userEvent.setup()
    permisos = ['sistema:administrar']
    detalle = {
      ...base,
      apertura: { ...base.apertura, estado: 'en_firma', firmaCoordinacion: 'Coordinación' },
      resumen: { ...base.resumen, contados: 3, sinContar: 0 },
      faltaParaFirmar: [],
      firmaComo: 'administracion',
    }
    api.POST.mockResolvedValue({
      data: { ...detalle, apertura: { ...detalle.apertura, estado: 'aplicada' } },
      response: new Response(null, { status: 200 }),
    })
    montarConRutas(() => <PantallaApertura id={7} />)

    expect(await screen.findByRole('tab', { name: /Firmas \(1 de 2\)/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await user.click(screen.getByRole('button', { name: 'Firmar y aplicar' }))
    const dialogo = await screen.findByRole('alertdialog', { name: 'Firmar como administración' })
    expect(dialogo).toHaveTextContent('Con tu firma se aplica')
    expect(api.POST).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Firmar y aplicar' }))
    expect(api.POST).toHaveBeenCalledWith('/api/v1/aperturas/{id}/firmar', {
      params: { path: { id: 7 } },
      body: { huella: 'h-1' },
    })
    expect(await screen.findByText('Aplicada')).toBeInTheDocument()
  })

  it('cancelar la apertura pide el motivo y va al final del menú', async () => {
    const user = userEvent.setup()
    permisos = ['sistema:administrar']
    montarConRutas(() => <PantallaApertura id={7} />)

    await user.click(await screen.findByRole('button', { name: /Más acciones/ }))
    const opciones = screen.getAllByRole('menuitem').map((m) => m.textContent)
    expect(opciones.at(-1)).toBe('Cancelar apertura')
    expect(opciones).toContain('Agregar un préstamo que no estaba')
    await user.click(screen.getByRole('menuitem', { name: 'Cancelar apertura' }))
    expect(await screen.findByLabelText('¿Por qué se cancela?')).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Cancelar la apertura' })).toBeDisabled()
  })
})
