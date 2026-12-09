import { Casilla } from '@/components/catalogo/Formulario'
import { Campo } from '@/components/ui/campo'

export interface DatosEmpleado {
  nombre: string
  nss: string
  curp: string
  nota: string
  revisar: boolean
}

/** Los campos de un empleado, iguales en el alta y en la edición. */
export function CamposEmpleado({
  datos,
  errores,
  alCambiar,
}: {
  datos: DatosEmpleado
  errores: Record<string, string>
  alCambiar: (datos: DatosEmpleado) => void
}) {
  const poner = <K extends keyof DatosEmpleado>(campo: K, valor: DatosEmpleado[K]) =>
    alCambiar({ ...datos, [campo]: valor })
  return (
    <>
      <div className="md:col-span-2">
        <Campo
          etiqueta="Nombre completo"
          autoComplete="off"
          value={datos.nombre}
          error={errores.nombre}
          onChange={(e) => poner('nombre', e.target.value)}
        />
      </div>
      <Campo
        etiqueta="NSS (11 dígitos)"
        inputMode="numeric"
        autoComplete="off"
        value={datos.nss}
        error={errores.nss}
        onChange={(e) => poner('nss', e.target.value)}
      />
      <Campo
        etiqueta="CURP"
        autoCapitalize="characters"
        autoComplete="off"
        value={datos.curp}
        error={errores.curp}
        onChange={(e) => poner('curp', e.target.value)}
      />
      <div className="md:col-span-2">
        <Campo
          etiqueta="Nota (opcional)"
          value={datos.nota}
          error={errores.nota}
          onChange={(e) => poner('nota', e.target.value)}
        />
      </div>
      <Casilla
        etiqueta="Para revisar"
        ayuda="Por ejemplo, si solo sabes el apodo o puede estar repetida."
        checked={datos.revisar}
        alCambiar={(v) => poner('revisar', v)}
      />
    </>
  )
}
