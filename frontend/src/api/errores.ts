/**
 * Errores de la API. El backend responde Problem Details (RFC 9457) con un `codigo` estable; aquí,
 * y solo aquí, se decide qué ve la persona.
 */
export interface ProblemaApi {
  codigo?: string
  detail?: string
  status?: number
  campos?: Record<string, string>
}

const MENSAJES: Record<string, string> = {
  CREDENCIALES_INVALIDAS: 'Usuario o contraseña incorrectos.',
  CUENTA_BLOQUEADA:
    'La cuenta quedó bloqueada por varios intentos fallidos. Intenta de nuevo en 15 minutos.',
  CUENTA_INACTIVA: 'Esta cuenta está desactivada. Pide a administración que la reactive.',
  SIN_PERMISO: 'No tienes permiso para esta operación.',
  USUARIO_DUPLICADO: 'Ya existe un usuario con ese nombre.',
  ROL_DESCONOCIDO: 'Uno de los roles elegidos no existe.',
  CONTRASENA_CORTA: 'La contraseña debe tener al menos 10 caracteres.',
  // Baja de usuarios (ADR-016). USUARIO_PROPIO muestra el detalle del servidor: dice si fue
  // desactivar, borrar o quitarse el permiso de administrar usuarios (I4).
  USUARIO_CON_HISTORIA:
    'Ese usuario ya tiene historia en el sistema (documentos, firmas, cambios o contratos asignados) y no se puede borrar. Desactívalo.',
  USUARIO_NO_ENCONTRADO: 'Ese usuario ya no existe. Se recargó la lista.',
  // Segundo factor (H7)
  CODIGO_INVALIDO: 'El código no es válido o ya se usó. Escribe el que muestra ahora la app.',
  SEGUNDO_FACTOR_VENCIDO: 'Pasaron más de 5 minutos. Vuelve a escribir tu usuario y contraseña.',
  SEGUNDO_FACTOR_ACTIVO: 'Ya tienes el segundo factor activo: escribe el código de la app.',
  SEGUNDO_FACTOR_PROPIO: 'Tu propio segundo factor lo restablece otra persona de administración.',
  SIN_SEGUNDO_FACTOR: 'Ese usuario no tiene segundo factor dado de alta.',
  SIN_SEGUNDO_FACTOR_PROPIO: 'No tienes el segundo factor activo.',
  SEGUNDO_FACTOR_OBLIGATORIO:
    'Para tu rol el segundo factor es obligatorio: no se puede desactivar.',
  VALIDACION: 'Revisa los campos marcados.',
  VERSION_DESACTUALIZADA:
    'Alguien más guardó un cambio en este registro. Se recargó: revisa y vuelve a guardar.',
  FALTA_VERSION: 'No se pudo confirmar qué versión estabas editando. Recarga la pantalla.',
  DUPLICADO: 'Ya existe un registro con esos datos.',
  DATOS_INCONSISTENTES: 'Los datos no son consistentes con otros registros.',
  CUERPO_INVALIDO: 'La información enviada no tiene el formato esperado.',
  ARCHIVO_NO_XLSX: 'Sube un libro de Excel (.xlsx). Si está en .xls, ábrelo y guárdalo como .xlsx.',
  ARCHIVO_GRANDE: 'El archivo pasa de 20 MB.',
  ARCHIVO_VACIO: 'El archivo está vacío.',
  FALTA_MOTIVO: 'Escribe por qué se descarta.',
  FALTA_VALOR: 'Escribe el valor.',
  FALTA_DESTINO: 'Elige el registro.',
  CARGA_CERRADA: 'La carga ya se confirmó o se revirtió: ya no se puede cambiar.',
  // PERSONA_DUPLICADA muestra el detalle del servidor: nombra a quien ya tiene ese NSS o CURP.
  HISTORIAL_NO_DISPONIBLE: 'Este registro no tiene historial.',
  // Inventario (H4). Los códigos que no están aquí muestran el detalle del servidor, que ya
  // nombra el material, el renglón o el folio.
  AUTORIZA_QUIEN_CAPTURO:
    'Quien captura un documento no lo autoriza. Pide que lo autorice otra persona.',
  PERIODO_CERRADO: 'Ese mes ya está cerrado: usa una fecha del mes en curso.',
  ALMACEN_EN_CONTEO:
    'El almacén tiene un conteo físico abierto. Ciérralo o cancélalo para aplicar.',
  MOVIMIENTO_NO_ENCONTRADO: 'No existe el documento o no lo puedes ver.',
  FECHA_FUTURA: 'La fecha no puede ser posterior a hoy.',
  CIERRA_QUIEN_ABRIO:
    'Quien abrió el conteo no lo cierra. Pide que lo cierre otra persona de administración.',
  ARCHIVO_TIPO: 'Solo se aceptan fotos (JPEG, PNG, WebP) y PDF.',
  ARCHIVO_GRANDE_10: 'La foto pasa de 10 MB.',
  // Cierre de mes e incidentes (H9). Los de la revisión del cierre muestran el detalle del
  // servidor, que ya dice cuántos documentos y de qué mes.
  MES_ABIERTO: 'Ese mes todavía no se cierra: no tiene acta.',
  INCIDENTE_NO_ENCONTRADO: 'No existe el incidente o no lo puedes ver.',
  INCIDENTE_CERRADO: 'El incidente ya está cerrado. Si sigue pasando, reábrelo.',
  INCIDENTE_ABIERTO: 'El incidente ya está abierto.',
  FALTA_TEXTO: 'Escribe el texto.',
  ERROR_INTERNO:
    'Ocurrió un error inesperado. Si se repite, usa «Reportar un problema»: lleva el identificador de la petición.',
}

export class ErrorApi extends Error {
  readonly codigo: string
  readonly estado: number
  readonly campos: Record<string, string>

  constructor(estado: number, problema: ProblemaApi | undefined) {
    const codigo = problema?.codigo ?? (estado === 403 ? 'SIN_PERMISO' : 'ERROR_INTERNO')
    super(MENSAJES[codigo] ?? problema?.detail ?? MENSAJES.ERROR_INTERNO)
    this.name = 'ErrorApi'
    this.codigo = codigo
    this.estado = estado
    this.campos = problema?.campos ?? {}
  }
}

export function mensajeDe(error: unknown): string {
  if (error instanceof ErrorApi) return error.message
  return 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.'
}

/** Convierte la respuesta de openapi-fetch en el dato o en un `ErrorApi`. */
export function exigir<T>(resultado: { data?: T; error?: unknown; response: Response }): T {
  if (resultado.response.ok && resultado.data !== undefined) return resultado.data
  if (resultado.response.ok) return undefined as T
  throw new ErrorApi(resultado.response.status, resultado.error as ProblemaApi | undefined)
}
