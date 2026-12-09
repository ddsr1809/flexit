import { useMutation } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { mensajeDe } from '@/api/errores'
import { DialogoConfirmar } from '@/components/ui/dialogo-confirmar'

/** Lo que pregunta el diálogo antes de una acción que no se deshace. */
export interface Confirmacion {
  titulo: string
  descripcion?: ReactNode
  /** Texto del botón que confirma: «Cancelar el documento», «Regresar a quien capturó». */
  boton: string
  /** Con texto, pide el motivo con esa pregunta; es obligatorio salvo `motivoOpcional`. */
  motivo?: string
  motivoOpcional?: boolean
  /** El botón que confirma va en rojo (por omisión, sí). */
  peligro?: boolean
}

/**
 * Las acciones de un documento que piden confirmación (cancelar, rechazar, cerrar, firmar…): un
 * solo `DialogoConfirmar` para todas. `abrir(que)` lo abre; al confirmar corre `ejecutar` con el
 * motivo, el diálogo se queda abierto mientras corre y muestra el error si falla, y al terminar
 * bien se cierra y llama `alTerminar` con la respuesta.
 */
export function useConfirmar<K extends string, R>({
  confirmaciones,
  ejecutar,
  alTerminar,
}: {
  confirmaciones: Record<K, Confirmacion>
  ejecutar: (que: K, motivo: string) => Promise<R>
  alTerminar?: (resultado: R) => void
}) {
  const [abierta, setAbierta] = useState<K>()
  const mutacion = useMutation({
    mutationFn: ({ que, motivo }: { que: K; motivo: string }) => ejecutar(que, motivo),
    onSuccess: (resultado) => {
      setAbierta(undefined)
      alTerminar?.(resultado)
    },
  })
  const actual = abierta === undefined ? undefined : confirmaciones[abierta]

  const dialogo = (
    <DialogoConfirmar
      abierto={abierta !== undefined}
      alCerrar={() => {
        setAbierta(undefined)
        mutacion.reset()
      }}
      titulo={actual?.titulo ?? ''}
      descripcion={actual?.descripcion}
      confirmar={actual?.boton ?? ''}
      motivo={
        actual?.motivo
          ? { etiqueta: actual.motivo, obligatorio: !actual.motivoOpcional }
          : undefined
      }
      peligro={actual?.peligro ?? true}
      ocupado={mutacion.isPending}
      error={mutacion.error ? mensajeDe(mutacion.error) : undefined}
      alConfirmar={(motivo) => {
        if (abierta !== undefined) mutacion.mutate({ que: abierta, motivo })
      }}
    />
  )
  return { abrir: (que: K) => setAbierta(que), dialogo, ocupado: mutacion.isPending }
}
