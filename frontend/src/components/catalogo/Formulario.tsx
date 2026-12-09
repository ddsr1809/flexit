import type { FormEvent, ReactNode } from 'react'
import { Aviso } from '@/components/ui/aviso'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { EncabezadoPagina } from '@/components/ui/encabezado'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { PieAcciones } from '@/components/ui/pie-acciones'
import { Seleccion, type Opcion } from '@/components/ui/seleccion'
import { Tarjeta } from '@/components/ui/tarjeta'
import type { Valores } from '@/lib/valores'
import type { Destino } from './navegacion'

/**
 * Pantalla de alta o de edición de un catálogo (I4): título, el formulario en una tarjeta y al pie
 * la barra fija con «Cancelar» (regresa sin guardar) y la acción principal. Solo hace eso: la
 * búsqueda y la ficha son otras pantallas.
 */
export function PaginaFormulario({
  titulo,
  descripcion,
  etiqueta,
  alEnviar,
  ocupado,
  error,
  textoGuardar,
  cancelar,
  resumen,
  children,
}: {
  titulo: ReactNode
  descripcion?: ReactNode
  /** Nombre del formulario para lectores de pantalla («Alta de empleado»). */
  etiqueta: string
  alEnviar: () => void
  ocupado?: boolean
  /** El error del servidor; los de cada campo van junto al campo. */
  error?: ReactNode
  /** «Dar de alta», «Guardar cambios». */
  textoGuardar: string
  /** A dónde regresa «Cancelar»: la búsqueda (alta) o la ficha (edición). */
  cancelar: Destino
  resumen?: ReactNode
  children: ReactNode
}) {
  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!ocupado) alEnviar()
  }
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <EncabezadoPagina titulo={titulo} descripcion={descripcion} />
      <form aria-label={etiqueta} noValidate onSubmit={enviar} className="flex flex-col gap-6">
        <Tarjeta>
          <div className="grid gap-4 md:grid-cols-2">{children}</div>
        </Tarjeta>
        {error && <Aviso>{error}</Aviso>}
        <PieAcciones resumen={resumen}>
          <EnlaceBoton variante="secundario" {...cancelar}>
            Cancelar
          </EnlaceBoton>
          <Boton type="submit" disabled={ocupado}>
            {ocupado ? 'Guardando…' : textoGuardar}
          </Boton>
        </PieAcciones>
      </form>
    </div>
  )
}

/** Una casilla con su texto, del alto de un campo para alinearse en la rejilla. */
export function Casilla({
  etiqueta,
  checked,
  disabled,
  alCambiar,
  ayuda,
}: {
  etiqueta: string
  checked: boolean
  disabled?: boolean
  alCambiar: (valor: boolean) => void
  ayuda?: string
}) {
  return (
    <div className="flex flex-col gap-1 self-end">
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4"
          checked={checked}
          disabled={disabled}
          onChange={(e) => alCambiar(e.target.checked)}
        />
        {etiqueta}
      </label>
      {ayuda && <p className="text-sm text-tenue">{ayuda}</p>}
    </div>
  )
}

export interface CampoFormulario {
  nombre: string
  etiqueta: string
  tipo?: 'texto' | 'numero' | 'fecha' | 'seleccion' | 'casilla'
  opciones?: Opcion[]
  /** Texto de la opción vacía en una selección. */
  vacio?: string
  ayuda?: string
  /** Solo se muestra al editar (por ejemplo, "Activo"). */
  soloEdicion?: boolean
  /** No se puede cambiar después del alta. */
  soloAlta?: boolean
  /** Ocupa el renglón completo. */
  ancho?: boolean
}

/**
 * Los campos de un catálogo sencillo (clientes, frentes, proveedores…) a partir de su definición,
 * con el error del servidor junto a cada uno.
 */
export function CamposFormulario({
  campos,
  valores,
  errores,
  editando,
  alCambiar,
}: {
  campos: CampoFormulario[]
  valores: Valores
  errores: Record<string, string>
  editando: boolean
  alCambiar: (nombre: string, valor: string | boolean) => void
}) {
  return (
    <>
      {campos
        .filter((campo) => editando || !campo.soloEdicion)
        .map((campo) => {
          const valor = valores[campo.nombre]
          const bloqueado = editando && Boolean(campo.soloAlta)
          const clase = campo.ancho ? 'md:col-span-2' : undefined
          if (campo.tipo === 'casilla') {
            return (
              <Casilla
                key={campo.nombre}
                etiqueta={campo.etiqueta}
                checked={valor === true}
                disabled={bloqueado}
                alCambiar={(v) => alCambiar(campo.nombre, v)}
              />
            )
          }
          if (campo.tipo === 'seleccion') {
            return (
              <div key={campo.nombre} className={clase}>
                <Seleccion
                  etiqueta={campo.etiqueta}
                  opciones={campo.opciones ?? []}
                  vacio={campo.vacio}
                  value={typeof valor === 'string' ? valor : ''}
                  disabled={bloqueado}
                  error={errores[campo.nombre]}
                  onChange={(e) => alCambiar(campo.nombre, e.target.value)}
                />
              </div>
            )
          }
          return (
            <div key={campo.nombre} className={clase}>
              <Campo
                etiqueta={campo.etiqueta}
                type={campo.tipo === 'fecha' ? 'date' : 'text'}
                inputMode={campo.tipo === 'numero' ? 'decimal' : undefined}
                value={typeof valor === 'string' ? valor : ''}
                disabled={bloqueado}
                ayuda={campo.ayuda}
                error={errores[campo.nombre]}
                onChange={(e) => alCambiar(campo.nombre, e.target.value)}
              />
            </div>
          )
        })}
    </>
  )
}
