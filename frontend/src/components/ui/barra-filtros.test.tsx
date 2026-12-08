import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { BarraFiltros } from './barra-filtros'
import { Campo } from './campo'
import { Seleccion } from './seleccion'

function Busqueda() {
  const [estado, setEstado] = useState('')
  const [folio, setFolio] = useState('')
  return (
    <BarraFiltros
      etiqueta="Filtros de requisiciones"
      activos={[estado, folio].filter(Boolean).length}
      alLimpiar={() => {
        setEstado('')
        setFolio('')
      }}
      resultado="124 requisiciones"
    >
      <Seleccion
        etiqueta="Estado"
        vacio="Todos"
        opciones={[{ valor: 'borrador', texto: 'Borrador' }]}
        value={estado}
        onChange={(e) => setEstado(e.target.value)}
      />
      <Campo etiqueta="Folio" value={folio} onChange={(e) => setFolio(e.target.value)} />
    </BarraFiltros>
  )
}

describe('BarraFiltros', () => {
  it('es una zona de búsqueda con nombre y su resultado', () => {
    render(<Busqueda />)
    expect(screen.getByRole('search', { name: 'Filtros de requisiciones' })).toBeInTheDocument()
    expect(screen.getByText('124 requisiciones')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Quitar filtros/ })).not.toBeInTheDocument()
  })

  it('«Quitar filtros» limpia y regresa el foco al primer filtro', async () => {
    const user = userEvent.setup()
    render(<Busqueda />)
    await user.selectOptions(screen.getByLabelText('Estado'), 'borrador')
    await user.type(screen.getByLabelText('Folio'), 'REQ')
    const quitar = screen.getByRole('button', { name: 'Quitar filtros (2)' })

    // Del último filtro se llega al botón con Tab y se usa con Enter.
    await user.tab()
    expect(quitar).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('Estado')).toHaveValue('')
    expect(screen.getByLabelText('Folio')).toHaveValue('')
    expect(screen.getByLabelText('Estado')).toHaveFocus()
  })
})
