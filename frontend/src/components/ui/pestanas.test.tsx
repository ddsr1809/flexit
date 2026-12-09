import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Pestanas, type Pestana } from './pestanas'

type Vista = 'datos' | 'historial' | 'documentos'
const PESTANAS: Pestana<Vista>[] = [
  { valor: 'datos', texto: 'Datos' },
  { valor: 'historial', texto: 'Historial' },
  { valor: 'documentos', texto: 'Documentos' },
]

function Ficha({ alCambiar }: { alCambiar: (v: Vista) => void }) {
  const [vista, setVista] = useState<Vista>('datos')
  return (
    <Pestanas
      etiqueta="Ficha"
      pestanas={PESTANAS}
      valor={vista}
      alCambiar={(v) => {
        alCambiar(v)
        setVista(v)
      }}
    >
      <p>Panel {vista}</p>
    </Pestanas>
  )
}

describe('Pestanas', () => {
  it('dibuja la lista con su nombre y solo el panel abierto', () => {
    render(<Ficha alCambiar={() => {}} />)
    expect(screen.getByRole('tablist', { name: 'Ficha' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Datos' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel datos')
  })

  it('las flechas mueven el foco y Enter cambia de pestaña', async () => {
    const user = userEvent.setup()
    const cambios: Vista[] = []
    render(<Ficha alCambiar={(v) => cambios.push(v)} />)
    await user.tab()
    expect(screen.getByRole('tab', { name: 'Datos' })).toHaveFocus()

    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Historial' })).toHaveFocus()
    expect(cambios).toEqual([]) // moverse no cambia: cada pestaña consulta al servidor

    await user.keyboard('{Enter}')
    expect(cambios).toEqual(['historial'])
    expect(screen.getByRole('tab', { name: 'Historial' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel historial')

    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Documentos' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'Datos' })).toHaveFocus()
  })

  it('con Tab se sale de la lista al panel', async () => {
    const user = userEvent.setup()
    render(<Ficha alCambiar={() => {}} />)
    await user.tab()
    await user.tab()
    expect(screen.getByRole('tabpanel')).toHaveFocus()
  })
})
