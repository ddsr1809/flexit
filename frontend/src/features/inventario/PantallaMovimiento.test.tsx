import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { montarConRutas } from '@/pruebas/conRutas'
import type { Movimiento } from './consultas'
import { PantallaMovimiento } from './PantallaMovimiento'

const vale: Movimiento = {
  id: 42,
  folio: 'SAL-2026-000042',
  tipo: 'salida',
  estado: 'pendiente',
  fecha: '2026-12-08',
  almacenId: 1,
  almacen: 'COR · Almacén Corceles',
  capturo: 'Almacenista',
  solicitante: 'Juan Pérez',
  creado: '2026-12-08T09:00:00-06:00',
  version: 1,
  lineas: [
    {
      id: 1,
      renglon: 1,
      materialId: 9,
      materialClave: 'CEM',
      material: 'Cemento gris 50 kg',
      cantidad: 6,
      cantidadCaptura: 6,
      unidadCaptura: 'SAC',
      unidadCapturaId: 3,
      unidadControl: 'SAC',
      contratoId: 3,
      contrato: '60-H6-UNO',
      unidadObra: 'M20-L29',
      paquete: '3 Losa',
      clasificacion: 'Programa',
    },
  ],
  acciones: { editar: false, enviar: false, autorizar: true, aplicar: false, cancelar: true },
}

const { api } = vi.hoisted(() => ({
  api: { GET: vi.fn(), POST: vi.fn(), PUT: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
}))
vi.mock('@/api/cliente', () => ({ api }))

vi.mock('./consultas', async (original) => {
  const real = await original<typeof import('./consultas')>()
  return {
    ...real,
    consultasInventario: {
      ...real.consultasInventario,
      movimiento: (id: number) => ({ queryKey: ['movimiento', id], queryFn: async () => vale }),
    },
  }
})

describe('documento del almacén por estado', () => {
  it('por autorizar: «Autorizar» arriba; rechazar y cancelar en el menú, al final', async () => {
    const user = userEvent.setup()
    montarConRutas(() => <PantallaMovimiento id={42} />)

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Vale SAL-2026-000042',
    )
    expect(screen.getByText('Por autorizar')).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent?.trim())).toEqual([
      'Más acciones',
      'Autorizar',
    ])
    await user.click(screen.getByRole('button', { name: /Más acciones/ }))
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual([
      'Imprimir',
      'Rechazar',
      'Cancelar',
    ])
  })

  it('rechazar pide qué corregir y lo manda como nota', async () => {
    const user = userEvent.setup()
    api.POST.mockResolvedValue({
      data: { ...vale, estado: 'borrador', notaRechazo: 'Falta el lote' },
      response: new Response(null, { status: 200 }),
    })
    montarConRutas(() => <PantallaMovimiento id={42} />)

    await user.click(await screen.findByRole('button', { name: /Más acciones/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Rechazar' }))
    expect(await screen.findByRole('alertdialog', { name: 'Rechazar el documento' })).toBeVisible()
    const regresar = screen.getByRole('button', { name: 'Regresar a quien capturó' })
    expect(regresar).toBeDisabled()

    await user.type(screen.getByLabelText('¿Qué hay que corregir?'), 'Falta el lote')
    await user.click(regresar)

    expect(api.POST).toHaveBeenCalledWith('/api/v1/movimientos/{id}/rechazar', {
      params: { path: { id: 42 } },
      body: { nota: 'Falta el lote' },
    })
    expect(await screen.findByText('Regresado para corregir: Falta el lote')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
