import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Boton } from './boton'
import { Cajon } from './cajon'
import { Campo } from './campo'

function Pantalla() {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <Boton onClick={() => setAbierto(true)}>Abrir</Boton>
      <Cajon abierto={abierto} alCerrar={() => setAbierto(false)} titulo="Reportar un problema">
        <Campo etiqueta="En pocas palabras" />
        <Boton>Enviar</Boton>
      </Cajon>
    </>
  )
}

describe('Cajon', () => {
  it('es un diálogo con nombre que atrapa el foco', async () => {
    const user = userEvent.setup()
    render(<Pantalla />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    const cajon = screen.getByRole('dialog', { name: 'Reportar un problema' })
    expect(cajon).toContainElement(document.activeElement as HTMLElement)
    for (let n = 0; n < 4; n++) {
      await user.tab()
      expect(cajon).toContainElement(document.activeElement as HTMLElement)
    }
  })

  it('Esc lo cierra y el foco regresa al botón que lo abrió', async () => {
    const user = userEvent.setup()
    render(<Pantalla />)
    const abrir = screen.getByRole('button', { name: 'Abrir' })
    await user.click(abrir)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(abrir).toHaveFocus()
  })

  it('el botón Cerrar lo cierra', async () => {
    const user = userEvent.setup()
    render(<Pantalla />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    await user.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
