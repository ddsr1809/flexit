/**
 * Estados de un documento del almacén. Viven aparte de las consultas para que las rutas (que van
 * en el JS inicial) validen los filtros de la dirección sin cargar las consultas.
 */
export const ESTADOS: Record<string, string> = {
  borrador: 'Borrador',
  pendiente: 'Por autorizar',
  autorizado: 'Autorizado',
  aplicado: 'Aplicado',
  cancelado: 'Cancelado',
}
