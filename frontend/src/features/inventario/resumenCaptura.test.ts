import { resumenCaptura, type RenglonResumen } from './resumenCaptura'

const renglon = (parcial: Partial<RenglonResumen>): RenglonResumen => ({
  elegido: true,
  cantidad: '',
  precio: '',
  descuento: '',
  ...parcial,
})

describe('resumen de la barra fija de la captura', () => {
  it('cuenta solo los renglones con material', () => {
    expect(
      resumenCaptura('salida', [renglon({ materialId: 1, cantidad: '3' }), renglon({})], false),
    ).toBe('1 renglón')
  })

  it('en una recepción suma cantidad por precio menos el descuento', () => {
    const texto = resumenCaptura(
      'entrada',
      [
        renglon({ materialId: 1, cantidad: '10', precio: '210', descuento: '100' }),
        renglon({ materialId: 2, cantidad: '2,5', precio: '40' }),
        renglon({ materialId: 3, cantidad: '1' }),
      ],
      false,
    )
    expect(texto).toBe(`3 renglones · importe sin IVA ${formatear(2100)}`)
  })

  it('desde un vale cuenta solo lo elegido', () => {
    expect(
      resumenCaptura(
        'devolucion',
        [
          renglon({ lineaOrigenId: 1, cantidad: '2' }),
          renglon({ lineaOrigenId: 2, elegido: false }),
        ],
        true,
      ),
    ).toBe('1 renglón')
  })
})

const formatear = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)
