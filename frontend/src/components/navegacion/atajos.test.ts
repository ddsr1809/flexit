import type { Sesion } from '@/sesion/sesion'
import { ubicar } from '../menu'
import { altaDeLaSeccion, atajoDe, campoDeBusqueda, esEditable, type Tecla } from './atajos'

const sesion = (permisos: string[]): Sesion => ({
  usuarioId: 1,
  usuario: 'ana',
  nombre: 'Ana',
  empresaId: 1,
  empresa: 'RM Alemán',
  roles: [],
  permisos,
})

const tecla = (key: string, otros: Partial<Tecla> = {}): Tecla => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  target: document.body,
  ...otros,
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('atajos de teclado (I6)', () => {
  it('N, / y ? son atajos; con Ctrl, Alt o ⌘ no', () => {
    expect(atajoDe(tecla('n'))).toBe('nuevo')
    expect(atajoDe(tecla('N'))).toBe('nuevo')
    expect(atajoDe(tecla('/'))).toBe('buscar')
    expect(atajoDe(tecla('?'))).toBe('ayuda')
    expect(atajoDe(tecla('n', { ctrlKey: true }))).toBeNull()
    expect(atajoDe(tecla('n', { altKey: true }))).toBeNull()
    expect(atajoDe(tecla('x'))).toBeNull()
  })

  it('mientras se escribe, las letras son letras', () => {
    document.body.innerHTML = `
      <input id="texto" type="search" />
      <input id="casilla" type="checkbox" />
      <textarea id="area"></textarea>
      <select id="lista"></select>`
    const el = (id: string) => document.getElementById(id)
    expect(esEditable(el('texto'))).toBe(true)
    expect(esEditable(el('area'))).toBe(true)
    expect(esEditable(el('lista'))).toBe(true)
    expect(esEditable(el('casilla'))).toBe(false)
    expect(atajoDe(tecla('n', { target: el('texto') }))).toBeNull()
    expect(atajoDe(tecla('n', { target: el('casilla') }))).toBe('nuevo')
  })

  it('con un diálogo o un menú abierto, sus teclas son suyas', () => {
    document.body.innerHTML = '<div role="dialog"></div>'
    expect(atajoDe(tecla('n'))).toBeNull()
    document.body.innerHTML = '<div role="menu"></div>'
    expect(atajoDe(tecla('/'))).toBeNull()
  })

  it('N lleva al alta de la sección, solo si la persona puede darla', () => {
    const coordinacion = sesion(['requisicion:crear', 'documento:autorizar'])
    expect(altaDeLaSeccion(ubicar(coordinacion, '/requisiciones'))?.to).toBe('/requisiciones/nueva')
    // En la ficha o en el alta misma, N no hace nada.
    expect(altaDeLaSeccion(ubicar(coordinacion, '/requisiciones/42'))).toBeNull()
    expect(altaDeLaSeccion(ubicar(coordinacion, '/requisiciones/nueva'))).toBeNull()
    // Compras arma pedidos desde la búsqueda; el almacén ve los pedidos pero no los arma.
    expect(altaDeLaSeccion(ubicar(sesion(['pedido:crear']), '/pedidos'))?.to).toBe(
      '/pedidos/faltantes',
    )
    expect(altaDeLaSeccion(ubicar(sesion(['movimiento:capturar']), '/pedidos'))).toBeNull()
    expect(altaDeLaSeccion(null)).toBeNull()
  })

  it('/ va al primer filtro de la búsqueda (no a una casilla)', () => {
    document.body.innerHTML = `
      <div role="search">
        <input type="checkbox" id="casilla" />
        <select id="estado"></select>
        <input id="folio" />
      </div>`
    expect(campoDeBusqueda(document)?.id).toBe('folio')
    document.body.innerHTML = '<input type="search" id="buscar" />'
    expect(campoDeBusqueda(document)?.id).toBe('buscar')
    document.body.innerHTML = '<input id="otro" />'
    expect(campoDeBusqueda(document)).toBeNull()
  })
})
