import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { montarConRutas } from '@/pruebas/conRutas'
import { ReportarProblema } from './ReportarProblema'

vi.mock('@/features/inventario/consultas', () => ({
  consultasInventario: { almacenes: { queryKey: ['almacenes'], queryFn: async () => [] } },
}))

describe('Reportar un problema', () => {
  it('abre en un cajón y al cancelar el foco regresa al botón', async () => {
    const user = userEvent.setup()
    montarConRutas(() => <ReportarProblema />)
    const boton = await screen.findByRole('button', { name: 'Reportar un problema' })
    await user.click(boton)

    const cajon = await screen.findByRole('dialog', { name: 'Reportar un problema' })
    expect(await screen.findByLabelText('En pocas palabras')).toBeInTheDocument()
    expect(cajon).toContainElement(document.activeElement as HTMLElement)

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(boton).toHaveFocus())
  })
})
