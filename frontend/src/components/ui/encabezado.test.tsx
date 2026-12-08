import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { montarConRutas } from '@/pruebas/conRutas'
import { Boton } from './boton'
import { EncabezadoPagina } from './encabezado'

describe('EncabezadoPagina', () => {
  it('dibuja migas, título, la acción principal y «Más acciones»', async () => {
    const elegidas: string[] = []
    montarConRutas(() => (
      <EncabezadoPagina
        migas={[
          { texto: 'Compras' },
          { texto: 'Requisiciones', to: '/requisiciones' },
          { texto: 'REQ-1' },
        ]}
        titulo="Requisición REQ-1"
        descripcion="60-H6-UNO · COR"
        accion={<Boton>Autorizar</Boton>}
        acciones={[{ texto: 'Rechazar', peligro: true, alElegir: () => elegidas.push('r') }]}
      />
    ))
    const migas = await screen.findByRole('navigation', { name: 'Migas' })
    expect(migas).toHaveTextContent('Compras')
    expect(screen.getByRole('link', { name: 'Requisiciones' })).toHaveAttribute(
      'href',
      '/requisiciones',
    )
    expect(screen.getByText('REQ-1')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { level: 1, name: 'Requisición REQ-1' })).toBeInTheDocument()

    // En el orden del tabulador: la miga, «Más acciones» y luego la principal.
    const user = userEvent.setup()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Requisiciones' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: /Más acciones/ })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Autorizar' })).toHaveFocus()
  })

  it('sin acciones secundarias no hay «Más acciones»', async () => {
    montarConRutas(() => <EncabezadoPagina titulo="Reportes" accion={<Boton>Nuevo</Boton>} />)
    expect(await screen.findByRole('button', { name: 'Nuevo' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Más acciones/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Migas' })).not.toBeInTheDocument()
  })

  it('mientras corre una acción, «Más acciones» no se abre', async () => {
    montarConRutas(() => (
      <EncabezadoPagina titulo="X" acciones={[{ texto: 'Cerrar', alElegir: () => {} }]} ocupado />
    ))
    expect(await screen.findByRole('button', { name: /Más acciones/ })).toBeDisabled()
  })
})
