import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Ban, Check, Send } from 'lucide-react'
import { usePestanaEnUrl } from '@/components/catalogo/navegacion'
import { montarConRutas } from '@/pruebas/conRutas'
import { repartirAcciones, type OpcionDocumento } from './acciones'
import { Documento } from './Documento'

const opciones = (cambios: Partial<Record<string, boolean>> = {}): OpcionDocumento[] => [
  { texto: 'Cancelar', icono: Ban, peligro: true, puede: cambios.cancelar ?? true },
  { texto: 'Enviar a autorizar', icono: Send, puede: cambios.enviar ?? false },
  { texto: 'Autorizar', icono: Check, puede: cambios.autorizar ?? true },
  { texto: 'Corregir', soloMenu: true, puede: cambios.corregir ?? true },
]

describe('acciones de un documento', () => {
  it('la principal es la primera que se puede y no es peligrosa ni solo de menú', () => {
    const { principal, resto } = repartirAcciones(opciones())
    expect(principal?.texto).toBe('Autorizar')
    expect(resto.map((o) => o.texto)).toEqual(['Cancelar', 'Corregir'])
  })

  it('sin una que se pueda, no hay principal', () => {
    const { principal, resto } = repartirAcciones(opciones({ autorizar: false }))
    expect(principal).toBeUndefined()
    expect(resto.map((o) => o.texto)).toEqual(['Cancelar', 'Corregir'])
  })
})

function Prueba({ lista, alElegir }: { lista: OpcionDocumento[]; alElegir?: () => void }) {
  const [pestana, setPestana] = usePestanaEnUrl(['renglones', 'historial'] as const)
  return (
    <Documento
      tipo="Vale de salida"
      folio="SAL-2026-000042"
      opciones={lista.map((o) => ({ ...o, alElegir: o.alElegir ?? alElegir }))}
      imprimible
      etiqueta="Vale SAL-2026-000042"
      pestanas={[
        { valor: 'renglones', texto: 'Renglones (2)' },
        { valor: 'historial', texto: 'Historial' },
      ]}
      pestana={pestana}
      alCambiar={setPestana}
    >
      {pestana === 'renglones' ? <p>Los renglones</p> : <p>Los cambios</p>}
    </Documento>
  )
}

describe('Documento', () => {
  it('muestra el folio, una sola acción principal y lo demás en «Más acciones»', async () => {
    const user = userEvent.setup()
    const elegida = vi.fn()
    montarConRutas(() => <Prueba lista={opciones()} alElegir={elegida} />)

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Vale de salida SAL-2026-000042',
    )
    // Fuera del menú solo quedan la principal y «Más acciones».
    expect(screen.getAllByRole('button').map((b) => b.textContent?.trim())).toEqual([
      'Más acciones',
      'Autorizar',
    ])
    await user.click(screen.getByRole('button', { name: /Más acciones/ }))
    // Lo que no se puede no aparece; lo peligroso al final.
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual([
      'Corregir',
      'Imprimir',
      'Cancelar',
    ])
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Autorizar' }))
    expect(elegida).toHaveBeenCalledOnce()
  })

  it('«Imprimir» desde otra pestaña regresa a los renglones antes de imprimir', async () => {
    const user = userEvent.setup()
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {})
    montarConRutas(() => <Prueba lista={opciones()} />)

    await user.click(await screen.findByRole('tab', { name: 'Historial' }))
    expect(screen.getByText('Los cambios')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Más acciones/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Imprimir' }))

    expect(await screen.findByText('Los renglones')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Renglones (2)' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(imprimir).toHaveBeenCalledOnce()
    imprimir.mockRestore()
  })
})
