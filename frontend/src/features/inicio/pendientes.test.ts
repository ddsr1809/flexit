import { PENDIENTES, repartir, totalPendientes } from './pendientes'

describe('Mis pendientes (I6)', () => {
  it('se ordenan por urgencia, separan lo que está al día y avisan si hay más', () => {
    const { porHacer, alDia } = repartir([
      { clave: 'conteos-abiertos', cuantos: 0, hayMas: false },
      { clave: 'documentos-por-aplicar', cuantos: 200, hayMas: true },
      { clave: 'documentos-por-autorizar', cuantos: 2, hayMas: false },
      { clave: 'algo-que-no-conocemos', cuantos: 5, hayMas: false },
    ])
    expect(porHacer.map((p) => [p.clave, p.cifra])).toEqual([
      ['documentos-por-autorizar', '2'],
      ['documentos-por-aplicar', '200+'],
    ])
    expect(alDia.map((p) => p.clave)).toEqual(['conteos-abiertos'])
  })

  it('el total del aviso solo suma lo que se sabe mostrar', () => {
    expect(
      totalPendientes([
        { clave: 'pedidos-por-recibir', cuantos: 3, hayMas: false },
        { clave: 'algo-que-no-conocemos', cuantos: 5, hayMas: false },
      ]),
    ).toBe(3)
    expect(totalPendientes(undefined)).toBe(0)
  })

  it('cada pendiente lleva a su búsqueda con el filtro puesto', () => {
    expect(PENDIENTES['requisiciones-por-surtir']?.destino).toMatchObject({
      to: '/requisiciones',
      search: { estado: 'autorizada' },
    })
    expect(PENDIENTES['pedidos-por-recibir']?.destino).toMatchObject({
      to: '/pedidos',
      search: { estado: 'enviado' },
    })
    expect(PENDIENTES['prestamos-vencidos']?.destino).toMatchObject({
      to: '/prestamos',
      search: { vencidos: true },
    })
  })
})
