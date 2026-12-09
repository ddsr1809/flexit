import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MenuAcciones, type AccionMenu } from './menu-acciones'

const acciones = (registro: string[]): AccionMenu[] => [
  { texto: 'Cancelar', peligro: true, alElegir: () => registro.push('cancelar') },
  { texto: 'Corregir', alElegir: () => registro.push('corregir') },
  { texto: 'Imprimir', deshabilitada: true, alElegir: () => registro.push('imprimir') },
  { texto: 'Apartar', alElegir: () => registro.push('apartar') },
]

describe('MenuAcciones', () => {
  it('se abre con Enter, se recorre con flechas y Esc regresa el foco al botón', async () => {
    const user = userEvent.setup()
    render(<MenuAcciones acciones={acciones([])} />)
    await user.tab()
    const boton = screen.getByRole('button', { name: /Más acciones/ })
    expect(boton).toHaveFocus()
    expect(boton).toHaveAttribute('aria-haspopup', 'menu')

    await user.keyboard('{Enter}')
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Corregir' })).toHaveFocus()
    // Imprimir está apagada: la flecha la salta.
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Apartar' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(boton).toHaveFocus()
  })

  it('deja las peligrosas al final, después de un separador', async () => {
    const user = userEvent.setup()
    render(<MenuAcciones acciones={acciones([])} />)
    await user.click(screen.getByRole('button', { name: /Más acciones/ }))
    const textos = screen.getAllByRole('menuitem').map((m) => m.textContent)
    expect(textos).toEqual(['Corregir', 'Imprimir', 'Apartar', 'Cancelar'])
    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('elige con Enter y no hace nada con una apagada', async () => {
    const user = userEvent.setup()
    const registro: string[] = []
    render(<MenuAcciones acciones={acciones(registro)} />)
    await user.tab()
    await user.keyboard('{Enter}')
    await user.keyboard('{End}{Enter}')
    // Corre cuando el menú ya se cerró y el foco regresó al botón.
    await waitFor(() => expect(registro).toEqual(['cancelar']))
    expect(screen.getByRole('button', { name: /Más acciones/ })).toHaveFocus()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Más acciones/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Imprimir' }))
    expect(registro).toEqual(['cancelar'])
  })

  it('sin acciones no dibuja nada y apagado no se abre', async () => {
    const { container, rerender } = render(<MenuAcciones acciones={[]} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<MenuAcciones acciones={acciones([])} deshabilitado />)
    expect(screen.getByRole('button', { name: /Más acciones/ })).toBeDisabled()
  })
})
