import { useQuery } from '@tanstack/react-query'
import { ShieldCheck, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { mensajeDe } from '@/api/errores'
import { Aviso } from '@/components/ui/aviso'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { consultaSegundoFactor, useDesactivarSegundoFactor } from '@/sesion/sesion'

/**
 * "Segundo factor" de quien está en sesión: muestra si lo tiene y, si su rol no lo obliga, lo
 * desactiva con un código vigente de la app. Está en todas las pantallas.
 */
export function SegundoFactorPropio({ className }: { className?: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <Boton variante="fantasma" className={className} onClick={() => setAbierto(true)}>
        <ShieldCheck className="size-4" /> Segundo factor
      </Boton>
      {abierto && <DialogoSegundoFactor alCerrar={() => setAbierto(false)} />}
    </>
  )
}

/** El diálogo solo, para abrirlo desde «Mi cuenta» o Ctrl+K. */
export function DialogoSegundoFactor({ alCerrar }: { alCerrar: () => void }) {
  const estado = useQuery(consultaSegundoFactor)
  const desactivar = useDesactivarSegundoFactor()
  const [codigo, setCodigo] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    desactivar.mutate(codigo.replace(/\s/g, ''), { onSuccess: () => setCodigo('') })
  }

  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-segundo-factor"
        className="w-full max-w-md rounded-lg bg-white p-6 text-texto shadow-lg"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="titulo-segundo-factor" className="text-lg font-semibold">
            Segundo factor
          </h2>
          <Boton variante="fantasma" aria-label="Cerrar" onClick={alCerrar}>
            <X className="size-4" />
          </Boton>
        </div>
        <div className="flex flex-col gap-4">
          {estado.isPending && <p className="text-sm text-tenue">Cargando…</p>}
          {estado.isError && <Aviso>{mensajeDe(estado.error)}</Aviso>}
          {estado.data && !estado.data.activoEnServidor && (
            <Aviso tipo="exito">
              El segundo factor está apagado temporalmente: se entra solo con contraseña.
            </Aviso>
          )}
          {desactivar.isSuccess && (
            <Aviso tipo="exito">
              Listo: tu segundo factor quedó desactivado. Puedes borrar la cuenta de la app del
              teléfono.
            </Aviso>
          )}
          {estado.data &&
            !desactivar.isSuccess &&
            (!estado.data.activo ? (
              <p className="text-sm">No tienes el segundo factor activo.</p>
            ) : estado.data.obligatorio ? (
              <p className="text-sm">
                Tienes el segundo factor activo. Para tu rol es obligatorio, así que no se puede
                desactivar. Si perdiste el teléfono, otra persona de administración lo restablece.
              </p>
            ) : (
              <form onSubmit={enviar} className="flex flex-col gap-4">
                <p className="text-sm">
                  Tienes el segundo factor activo. Para desactivarlo escribe el código que muestra
                  ahora la app del teléfono.
                </p>
                <Campo
                  etiqueta="Código de 6 dígitos"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={7}
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                />
                {desactivar.isError && <Aviso>{mensajeDe(desactivar.error)}</Aviso>}
                <div className="flex gap-2">
                  <Boton type="submit" disabled={desactivar.isPending}>
                    Desactivar
                  </Boton>
                  <Boton variante="secundario" onClick={alCerrar}>
                    Cancelar
                  </Boton>
                </div>
              </form>
            ))}
          {(!estado.data?.activo || estado.data.obligatorio || desactivar.isSuccess) && (
            <div>
              <Boton onClick={alCerrar}>Listo</Boton>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
