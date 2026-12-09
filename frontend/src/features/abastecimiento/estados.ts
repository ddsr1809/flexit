/**
 * Estados de requisiciones y pedidos. Viven aparte de las consultas para que las rutas (que van en
 * el JS inicial) validen los filtros de la dirección sin cargar las consultas.
 */
export const ESTADOS_REQUISICION: Record<string, string> = {
  borrador: 'Borrador',
  pendiente: 'Por autorizar',
  autorizada: 'Autorizada',
  cerrada: 'Cerrada',
  cancelada: 'Cancelada',
}

export const ESTADOS_PEDIDO: Record<string, string> = {
  borrador: 'Borrador',
  enviado: 'Enviado',
  recibido: 'Recibido',
  cerrado: 'Cerrado',
  cancelado: 'Cancelado',
}
