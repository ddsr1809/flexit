import { createContext, useContext, useEffect } from 'react'

/**
 * Las migas salen del árbol del menú, que no sabe el folio del registro abierto. La ficha se lo
 * dice al marco con `useNombreFicha('REQ-2027-000042')` y la miga «Requisición» cambia por el
 * folio. Fuera del marco (pruebas, muestrario) no hace nada.
 */
export const ContextoFicha = createContext<(nombre: string | null) => void>(() => {})

export function useNombreFicha(nombre: string | null | undefined) {
  const poner = useContext(ContextoFicha)
  useEffect(() => {
    if (!nombre) return
    poner(nombre)
    return () => poner(null)
  }, [nombre, poner])
}
