import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ComponentProps } from 'react'
import { Boton } from './boton'
import { DialogoConfirmar } from './dialogo-confirmar'

type Props = Partial<ComponentProps<typeof DialogoConfirmar>>

/** Un botón que abre el diálogo, como en una pantalla. */
function Pantalla({ alConfirmar, ...props }: Props) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <Boton onClick={() => setAbierto(true)}>Cancelar requisición</Boton>
      <DialogoConfirmar
        abierto={abierto}
        alCerrar={() => setAbierto(false)}
        titulo="Cancelar la requisición"
        confirmar="Sí, cancelar"
        {...props}
        alConfirmar={(m) => {
          alConfirmar?.(m)
          setAbierto(false)
        }}
      />
    </>
  )
}

describe('DialogoConfirmar', () => {
  it('sin motivo pone el foco en «No», Esc lo cierra y el foco regresa', async () => {
    const user = userEvent.setup()
    render(<Pantalla descripcion="No se puede deshacer." />)
    const abrir = screen.getByRole('button', { name: 'Cancelar requisición' })
    await user.click(abrir)

    const dialogo = screen.getByRole('alertdialog', { name: 'Cancelar la requisición' })
    expect(dialogo).toHaveAccessibleDescription('No se puede deshacer.')
    expect(screen.getByRole('button', { name: 'No' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(abrir).toHaveFocus()
  })

  it('con motivo obligatorio enfoca el campo y no confirma sin texto', async () => {
    const user = userEvent.setup()
    const confirmados: string[] = []
    render(
      <Pantalla
        motivo={{ etiqueta: '¿Por qué se cancela?', obligatorio: true }}
        alConfirmar={(m) => confirmados.push(m)}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Cancelar requisición' }))
    const campo = screen.getByLabelText('¿Por qué se cancela?')
    expect(campo).toHaveFocus()
    const si = screen.getByRole('button', { name: 'Sí, cancelar' })
    expect(si).toBeDisabled()

    await user.type(campo, '  Se pidió doble  ')
    expect(si).toBeEnabled()
    await user.click(si)
    expect(confirmados).toEqual(['Se pidió doble'])
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('al volver a abrir empieza sin motivo', async () => {
    const user = userEvent.setup()
    render(<Pantalla motivo={{ etiqueta: 'Nota' }} />)
    const abrir = screen.getByRole('button', { name: 'Cancelar requisición' })
    await user.click(abrir)
    await user.type(screen.getByLabelText('Nota'), 'algo')
    await user.keyboard('{Escape}')
    await user.click(abrir)
    expect(screen.getByLabelText('Nota')).toHaveValue('')
    // Opcional: confirma sin texto.
    expect(screen.getByRole('button', { name: 'Sí, cancelar' })).toBeEnabled()
  })

  it('el foco no sale del diálogo con Tab', async () => {
    const user = userEvent.setup()
    render(<Pantalla motivo={{ etiqueta: 'Nota' }} />)
    await user.click(screen.getByRole('button', { name: 'Cancelar requisición' }))
    const dialogo = screen.getByRole('alertdialog')
    for (let n = 0; n < 4; n++) {
      await user.tab()
      expect(dialogo).toContainElement(document.activeElement as HTMLElement)
    }
  })

  it('mientras corre no se cierra y muestra el error', async () => {
    const user = userEvent.setup()
    const cerrados: number[] = []
    render(
      <DialogoConfirmar
        abierto
        alCerrar={() => cerrados.push(1)}
        titulo="Cancelar la requisición"
        confirmar="Sí, cancelar"
        alConfirmar={() => {}}
        ocupado
        error="La requisición cambió"
      />,
    )
    await user.keyboard('{Escape}')
    expect(cerrados).toEqual([])
    expect(screen.getByRole('button', { name: 'No' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sí, cancelar' })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('La requisición cambió')
  })
})
