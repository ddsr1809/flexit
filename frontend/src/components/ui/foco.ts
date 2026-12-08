import { useRef } from 'react'

/**
 * Los diálogos y cajones se abren desde el estado de la pantalla, no desde un disparador de Radix,
 * así que Radix no sabe a dónde regresar el foco al cerrar. Esto guarda lo que tenía el foco al
 * abrir y lo regresa ahí al cerrar (si sigue en la página).
 */
export function useRegresoDeFoco() {
  const origen = useRef<HTMLElement | null>(null)
  return {
    alAbrir: () => {
      origen.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    },
    alCerrar: (evento: Event) => {
      evento.preventDefault()
      if (origen.current?.isConnected) origen.current.focus()
      origen.current = null
    },
  }
}
