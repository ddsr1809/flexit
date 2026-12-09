import { Historial } from '@/components/catalogo/Historial'
import { formatearFechaHora } from '@/lib/formato'

/** Cómo se llaman en pantalla las columnas que comparten los documentos. */
const ETIQUETAS: Record<string, string> = {
  estado: 'Estado',
  folio: 'Folio',
  fecha: 'Fecha',
  fecha_requerida: 'Se necesita el',
  fecha_entrega: 'Entrega',
  urgente: 'Urgente',
  folio_factura: 'Folio de la factura',
  nota_rechazo: 'Nota de rechazo',
  motivo: 'Motivo',
  motivo_cierre: 'Motivo de cierre',
  motivo_cancelacion: 'Motivo de cancelación',
  observaciones: 'Observaciones',
  enviado_en: 'Enviado el',
  autorizado_en: 'Autorizado el',
  autorizada_en: 'Autorizada el',
  aplicado_en: 'Aplicado el',
  cerrado_en: 'Cerrado el',
  cerrada_en: 'Cerrada el',
  cancelado_en: 'Cancelado el',
  firma_coordinacion_en: 'Firma de coordinación',
  firma_administracion_en: 'Firma de administración',
  version_reglas: 'Versión de las reglas',
  validada: 'Validada el',
  confirmada: 'Confirmada el',
  revertida: 'Revertida el',
}

const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/
const FECHA_HORA = /^\d{4}-\d{2}-\d{2}T/

/** «2026-12-09» → «09/12/2026»; una fecha con hora, en hora del centro de México. */
function valorDeFecha(texto: string): string | undefined {
  const dia = FECHA.exec(texto)
  if (dia) return `${dia[3]}/${dia[2]}/${dia[1]}`
  if (FECHA_HORA.test(texto)) {
    const fecha = new Date(texto)
    return Number.isNaN(fecha.getTime()) ? undefined : formatearFechaHora(fecha)
  }
  return undefined
}

/**
 * Pestaña «Historial» de un documento (I5): cada cambio de estado del encabezado (enviar,
 * autorizar, aplicar, cancelar…) con quién y cuándo. Sale de la bitácora como el de los catálogos;
 * el backend quita lo que quien consulta no debe ver y las llaves internas.
 */
export function HistorialDocumento({
  entidad,
  id,
  valores = {},
  etiquetas = {},
}: {
  /** Como en la API: requisiciones, pedidos, movimientos, conteos, aperturas, cargas. */
  entidad: string
  id: number
  /** Nombre de cada valor de una columna: `{ estado: { pendiente: 'Por autorizar' } }`. */
  valores?: Record<string, Record<string, string>>
  etiquetas?: Record<string, string>
}) {
  return (
    <Historial
      entidad={entidad}
      id={id}
      etiquetas={{ ...ETIQUETAS, ...etiquetas }}
      valor={(campo, texto) => valores[campo]?.[texto] ?? valorDeFecha(texto)}
    />
  )
}
