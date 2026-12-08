import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Boton } from './boton'
import { Campo } from './campo'
import { PieAcciones } from './pie-acciones'

describe('PieAcciones', () => {
  it('agrupa los botones con nombre y quedan después de los campos al tabular', async () => {
    const user = userEvent.setup()
    render(
      <form>
        <Campo etiqueta="Cantidad" />
        <PieAcciones etiqueta="Guardar la requisición" resumen="2 renglones">
          <Boton variante="secundario">Guardar borrador</Boton>
          <Boton type="submit">Guardar y enviar</Boton>
        </PieAcciones>
      </form>,
    )
    const grupo = screen.getByRole('group', { name: 'Guardar la requisición' })
    expect(grupo).toHaveTextContent('2 renglones')

    await user.tab()
    expect(screen.getByLabelText('Cantidad')).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Guardar borrador' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Guardar y enviar' })).toHaveFocus()
  })
})
