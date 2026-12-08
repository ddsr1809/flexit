import { AlertDialog } from 'radix-ui'
import { useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { AreaTexto } from './area'
import { Aviso } from './aviso'
import { Boton } from './boton'
import { useRegresoDeFoco } from './foco'

/**
 * Confirmación de una acción que no se deshace (cancelar, rechazar, cerrar, revertir). Atrapa el
 * foco, Esc o «No» la cierran y al cerrar el foco regresa a donde estaba. Con `motivo` pide un
 * texto; si es obligatorio, el botón no se activa sin él. Se queda abierta mientras la acción
 * corre (`ocupado`) y muestra el error si falla; quien la usa la cierra al terminar bien.
 */
export function DialogoConfirmar({
  abierto,
  alCerrar,
  titulo,
  descripcion,
  confirmar,
  alConfirmar,
  motivo,
  peligro = true,
  ocupado,
  error,
}: {
  abierto: boolean
  alCerrar: () => void
  titulo: string
  descripcion?: ReactNode
  /** Texto del botón que confirma: «Cancelar la requisición», «Regresar a quien la pidió». */
  confirmar: string
  alConfirmar: (motivo: string) => void
  motivo?: { etiqueta: string; obligatorio?: boolean; ayuda?: string }
  /** El botón que confirma va en rojo. */
  peligro?: boolean
  ocupado?: boolean
  error?: ReactNode
}) {
  const campo = useRef<HTMLTextAreaElement>(null)
  const foco = useRegresoDeFoco()

  return (
    <AlertDialog.Root
      open={abierto}
      onOpenChange={(abrir) => {
        if (!abrir && !ocupado) alCerrar()
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <AlertDialog.Content
          // Sin descripción, el diálogo no apunta a una que no existe.
          {...(descripcion ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={(e) => {
            foco.alAbrir()
            // Con motivo, el foco va al campo; si no, Radix lo pone en «No».
            if (motivo) {
              e.preventDefault()
              campo.current?.focus()
            }
          }}
          onCloseAutoFocus={foco.alCerrar}
          className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 text-texto shadow-lg"
        >
          <Cuerpo
            campo={campo}
            titulo={titulo}
            descripcion={descripcion}
            confirmar={confirmar}
            alConfirmar={alConfirmar}
            motivo={motivo}
            peligro={peligro}
            ocupado={ocupado}
            error={error}
          />
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

/** Lo de adentro se monta al abrir: cada vez empieza sin motivo. */
function Cuerpo({
  campo,
  titulo,
  descripcion,
  confirmar,
  alConfirmar,
  motivo,
  peligro,
  ocupado,
  error,
}: {
  campo: RefObject<HTMLTextAreaElement | null>
  titulo: string
  descripcion?: ReactNode
  confirmar: string
  alConfirmar: (motivo: string) => void
  motivo?: { etiqueta: string; obligatorio?: boolean; ayuda?: string }
  peligro: boolean
  ocupado?: boolean
  error?: ReactNode
}) {
  const [texto, setTexto] = useState('')
  const falta = !!motivo?.obligatorio && !texto.trim()
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (falta || ocupado) return
    alConfirmar(texto.trim())
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <AlertDialog.Title className="text-lg font-semibold">{titulo}</AlertDialog.Title>
      {descripcion && (
        <AlertDialog.Description className="text-sm text-tenue">
          {descripcion}
        </AlertDialog.Description>
      )}
      {motivo && (
        <AreaTexto
          ref={campo}
          etiqueta={motivo.etiqueta}
          ayuda={motivo.ayuda ?? (motivo.obligatorio ? undefined : 'Opcional')}
          required={motivo.obligatorio}
          rows={3}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      )}
      {error && <Aviso>{error}</Aviso>}
      <div className="flex flex-wrap justify-end gap-2">
        <AlertDialog.Cancel asChild>
          <Boton variante="secundario" disabled={ocupado}>
            No
          </Boton>
        </AlertDialog.Cancel>
        <Boton
          type="submit"
          variante={peligro ? 'peligro' : 'principal'}
          disabled={falta || ocupado}
        >
          {confirmar}
        </Boton>
      </div>
    </form>
  )
}
