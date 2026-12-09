/**
 * Tipos de documento del almacén. Viven aparte de las consultas para que el menú (que va en el
 * JS inicial) los use sin cargar las consultas del inventario.
 */
export interface InfoTipo {
  nombre: string
  /** Para el botón de "Nuevo …" y el título de la captura. */
  nuevo: string
  descripcion: string
  capturable: boolean
}

export const TIPOS: Record<string, InfoTipo> = {
  entrada: {
    nombre: 'Recepción',
    nuevo: 'Recepción de compra',
    descripcion: 'Material que llega del proveedor, con el precio de la factura sin IVA.',
    capturable: true,
  },
  salida: {
    nombre: 'Vale',
    nuevo: 'Vale de salida',
    descripcion:
      'Material que sale a obra. Lleva contrato, lote, paquete y razón; lo autoriza el residente o coordinación.',
    capturable: true,
  },
  devolucion: {
    nombre: 'Devolución de obra',
    nuevo: 'Devolución de obra',
    descripcion: 'Material que regresa de un lote al almacén, al costo con que salió.',
    capturable: true,
  },
  devolucion_proveedor: {
    nombre: 'Devolución a proveedor',
    nuevo: 'Devolución a proveedor',
    descripcion: 'Material que se regresa al proveedor, al costo con que entró.',
    capturable: true,
  },
  traspaso: {
    nombre: 'Traspaso',
    nuevo: 'Traspaso entre almacenes',
    descripcion: 'Material que pasa a otro almacén. Lo autoriza coordinación.',
    capturable: true,
  },
  reasignacion: {
    nombre: 'Reasignación',
    nuevo: 'Reasignación de lote',
    descripcion: 'Pasa el costo de un lote a otro sin mover material. Lo autoriza coordinación.',
    capturable: true,
  },
  merma: {
    nombre: 'Merma',
    nuevo: 'Merma',
    descripcion: 'Material roto, vencido o perdido, con foto. Lo autoriza coordinación.',
    capturable: true,
  },
  ajuste_costo: {
    nombre: 'Ajuste de costo',
    nuevo: 'Ajuste de costo (factura)',
    descripcion:
      'Corrige el costo de una recepción aplicada. Lo que queda en almacén ajusta el promedio; lo que ya salió se carga a sus lotes.',
    capturable: true,
  },
  ajuste_entrada: {
    nombre: 'Sobrante de conteo',
    nuevo: '',
    descripcion: '',
    capturable: false,
  },
  ajuste_salida: {
    nombre: 'Faltante de conteo',
    nuevo: '',
    descripcion: '',
    capturable: false,
  },
  apertura: {
    nombre: 'Saldo de apertura',
    nuevo: '',
    descripcion: 'Lo contado y lo prestado al arrancar el almacén, al costo firmado.',
    capturable: false,
  },
}
