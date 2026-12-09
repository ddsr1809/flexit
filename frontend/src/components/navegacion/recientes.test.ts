import { agregarReciente, guardarReciente, leerRecientes, MAXIMO_RECIENTES } from './recientes'

const r = (href: string, texto = href) => ({ href, texto, contexto: 'Almacén' })

beforeEach(() => localStorage.clear())

describe('pantallas recientes (I6)', () => {
  it('la última va primero; la misma ruta con otros filtros se reemplaza', () => {
    let lista = agregarReciente([], r('/movimientos?estado=borrador'))
    lista = agregarReciente(lista, r('/conteos'))
    lista = agregarReciente(lista, r('/movimientos?estado=autorizado'))
    expect(lista.map((x) => x.href)).toEqual(['/movimientos?estado=autorizado', '/conteos'])
  })

  it('guarda a lo más seis, por usuario', () => {
    for (let i = 1; i <= 8; i++) guardarReciente(7, r(`/requisiciones/${i}`))
    expect(leerRecientes(7)).toHaveLength(MAXIMO_RECIENTES)
    expect(leerRecientes(7)[0]?.href).toBe('/requisiciones/8')
    expect(leerRecientes(8)).toEqual([])
  })

  it('lo guardado a mano o roto se ignora', () => {
    localStorage.setItem('flexit.recientes.7', '{no es json')
    expect(leerRecientes(7)).toEqual([])
    localStorage.setItem(
      'flexit.recientes.7',
      JSON.stringify([{ href: 'https://otro.sitio', texto: 'x', contexto: '' }, r('/conteos')]),
    )
    expect(leerRecientes(7).map((x) => x.href)).toEqual(['/conteos'])
  })
})
