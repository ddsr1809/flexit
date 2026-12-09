import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api } from '@/api/cliente'
import { exigir, mensajeDe } from '@/api/errores'
import { Aviso } from '@/components/ui/aviso'
import { Boton } from '@/components/ui/boton'
import { Campo } from '@/components/ui/campo'
import { Seleccion } from '@/components/ui/seleccion'
import { formatearNumero } from '@/lib/formato'
import { id, numero } from '@/lib/valores'
import { consultasCatalogo, type Material } from './consultas'

/**
 * Pestaña «Conversiones» de la ficha de un material: en qué otras unidades se captura y cuánto
 * vale cada una en su unidad de control (1 caja = 4 piezas).
 */
export function Conversiones({ material, edita }: { material: Material; edita: boolean }) {
  const cliente = useQueryClient()
  const consulta = consultasCatalogo.conversiones(material.id)
  const conversiones = useQuery(consulta)
  const unidades = useQuery(consultasCatalogo.unidades)
  const [origen, setOrigen] = useState('')
  const [factor, setFactor] = useState('')
  const factorNumero = numero(factor)

  const crear = useMutation({
    mutationFn: async () =>
      exigir(
        await api.POST('/api/v1/conversiones', {
          body: {
            materialId: material.id,
            origenId: id(origen) ?? 0,
            destinoId: material.unidadControlId,
            factor: factorNumero ?? 0,
          },
        }),
      ),
    onSuccess: () => {
      setFactor('')
      void cliente.invalidateQueries({ queryKey: consulta.queryKey })
    },
  })

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (factorNumero !== undefined && !Number.isNaN(factorNumero)) crear.mutate()
  }

  const propias = (conversiones.data ?? []).filter((c) => c.materialId === material.id)
  const generales = (conversiones.data ?? []).filter((c) => c.materialId == null)

  return (
    <div>
      <p className="text-sm text-tenue">
        Para capturar en otra unidad y que el sistema lo pase a {material.unidadControl}.
      </p>
      <ul className="mt-3 flex flex-col gap-1 text-sm">
        {propias.map((c) => (
          <li key={c.id}>
            1 {c.origen} = {formatearNumero(c.factor)} {c.destino}
          </li>
        ))}
        {propias.length === 0 && <li className="text-tenue">Sin conversiones propias.</li>}
      </ul>
      {generales.length > 0 && (
        <p className="mt-2 text-xs text-tenue">
          Generales:{' '}
          {generales
            .map((c) => `1 ${c.origen} = ${formatearNumero(c.factor)} ${c.destino}`)
            .join(' · ')}
        </p>
      )}
      {edita && (
        <form
          aria-label="Agregar conversión"
          noValidate
          onSubmit={enviar}
          className="mt-4 grid gap-4 md:grid-cols-2"
        >
          <Seleccion
            etiqueta="1 …"
            vacio="Unidad"
            opciones={(unidades.data ?? [])
              .filter((u) => u.id !== material.unidadControlId && u.activa)
              .map((u) => ({ valor: u.id, texto: `${u.clave} · ${u.nombre}` }))}
            value={origen}
            onChange={(e) => setOrigen(e.target.value)}
          />
          <Campo
            etiqueta={`… equivale a (${material.unidadControl})`}
            inputMode="decimal"
            value={factor}
            error={Number.isNaN(factorNumero) ? 'Solo el número' : undefined}
            onChange={(e) => setFactor(e.target.value)}
          />
          <div className="flex flex-col gap-3 md:col-span-2">
            {crear.isError && <Aviso>{mensajeDe(crear.error)}</Aviso>}
            <Boton
              type="submit"
              variante="secundario"
              className="self-start"
              disabled={crear.isPending || !origen}
            >
              Agregar conversión
            </Boton>
          </div>
        </form>
      )}
    </div>
  )
}
