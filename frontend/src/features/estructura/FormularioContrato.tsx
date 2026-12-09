import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '@/api/cliente'
import { ErrorApi, exigir, mensajeDe } from '@/api/errores'
import { PaginaFormulario } from '@/components/catalogo/Formulario'
import { useNombreFicha } from '@/components/navegacion/ficha'
import { Campo } from '@/components/ui/campo'
import { Seleccion } from '@/components/ui/seleccion'
import { aTexto, id, numero, texto, type Valores } from '@/lib/valores'
import { consultas, siCoincide, type Contrato } from './consultas'

const ESTADOS = [
  { valor: 'activo', texto: 'Activo' },
  { valor: 'terminado', texto: 'Terminado' },
  { valor: 'cancelado', texto: 'Cancelado' },
]

const vacio: Valores = {
  clienteId: '',
  frenteId: '',
  codigo: '',
  numeroObra: '',
  descripcion: '',
  inicio: '',
  fin: '',
  monto: '',
  estado: 'activo',
}

const desdeContrato = (c: Contrato): Valores => ({
  clienteId: String(c.clienteId),
  frenteId: aTexto(c.frenteId),
  codigo: c.codigo,
  numeroObra: aTexto(c.numeroObra),
  descripcion: aTexto(c.descripcion),
  inicio: aTexto(c.inicio),
  fin: aTexto(c.fin),
  monto: aTexto(c.monto),
  estado: c.estado,
})

/**
 * Alta (sin `contrato`) o edición de un contrato (I4), cada una en su pantalla. El frente se elige
 * entre los del cliente; el código se acepta con "/" y se guarda con "-". Al guardar lleva a la
 * ficha, donde se agregan lotes, residentes y precios.
 */
export function FormularioContrato({ contrato }: { contrato?: Contrato }) {
  useNombreFicha(contrato ? contrato.codigo : 'Nuevo contrato')
  const navegar = useNavigate()
  const cliente = useQueryClient()
  const clientes = useQuery(consultas.clientes)
  const frentes = useQuery(consultas.frentes)
  const [valores, setValores] = useState<Valores>(contrato ? desdeContrato(contrato) : vacio)
  const cambiar = (nombre: string, valor: string) =>
    setValores((anteriores) => ({
      ...anteriores,
      [nombre]: valor,
      ...(nombre === 'clienteId' ? { frenteId: '' } : {}),
    }))

  const guardar = useMutation({
    mutationFn: async () => {
      const monto = numero(valores.monto)
      const body = {
        clienteId: id(valores.clienteId) ?? 0,
        frenteId: id(valores.frenteId),
        codigo: texto(valores.codigo) ?? '',
        numeroObra: texto(valores.numeroObra),
        descripcion: texto(valores.descripcion),
        inicio: texto(valores.inicio),
        fin: texto(valores.fin),
        monto: monto === undefined || Number.isNaN(monto) ? undefined : monto,
        estado: texto(valores.estado),
      }
      return contrato
        ? exigir(
            await api.PATCH('/api/v1/contratos/{id}', {
              params: { path: { id: contrato.id }, header: siCoincide(contrato.version) },
              body,
            }),
          )
        : exigir(await api.POST('/api/v1/contratos', { body }))
    },
    onSuccess: (guardado) => {
      void cliente.invalidateQueries({ queryKey: ['contratos'] })
      void cliente.invalidateQueries({ queryKey: ['historial', 'contratos', guardado.id] })
      void navegar({
        to: '/contratos/$contratoId',
        params: { contratoId: String(guardado.id) },
        search: contrato ? {} : { pestana: 'lotes' },
        state: {
          aviso: contrato
            ? 'Cambios guardados.'
            : `Contrato ${guardado.codigo} dado de alta. Agrega sus lotes, residentes y precios.`,
        },
      })
    },
    onError: (error) => {
      if (error instanceof ErrorApi && error.codigo === 'VERSION_DESACTUALIZADA') {
        void cliente.invalidateQueries({ queryKey: ['contratos'] })
      }
    },
  })

  const errores = guardar.error instanceof ErrorApi ? guardar.error.campos : {}
  const montoInvalido = Number.isNaN(numero(valores.monto))
  const clienteElegido = id(valores.clienteId)
  const frentesDelCliente = (frentes.data ?? []).filter((f) => f.clienteId === clienteElegido)
  const conUnidades = (contrato?.unidades ?? 0) > 0

  return (
    <PaginaFormulario
      titulo={contrato ? `Editar ${contrato.codigo}` : 'Nuevo contrato'}
      descripcion="Cada contrato es un centro de costo. Después del alta se agregan sus lotes, residentes y precios."
      etiqueta={contrato ? 'Editar contrato' : 'Nuevo contrato'}
      alEnviar={() => {
        if (!montoInvalido) guardar.mutate()
      }}
      ocupado={guardar.isPending}
      error={guardar.isError ? mensajeDe(guardar.error) : undefined}
      textoGuardar={contrato ? 'Guardar cambios' : 'Dar de alta'}
      cancelar={
        contrato
          ? { to: '/contratos/$contratoId', params: { contratoId: String(contrato.id) } }
          : { to: '/contratos' }
      }
      resumen={
        conUnidades && 'El contrato ya tiene lotes: el cliente y el frente ya no se cambian.'
      }
    >
      <Seleccion
        etiqueta="Cliente"
        vacio="Elige el cliente"
        opciones={(clientes.data ?? [])
          .filter((c) => c.activo)
          .map((c) => ({ valor: c.id, texto: c.nombre }))}
        value={String(valores.clienteId)}
        disabled={conUnidades}
        error={errores.clienteId}
        onChange={(e) => cambiar('clienteId', e.target.value)}
      />
      <Seleccion
        etiqueta="Frente"
        vacio={clienteElegido ? 'Sin frente (obra pública)' : 'Primero elige el cliente'}
        opciones={frentesDelCliente.map((f) => ({ valor: f.id, texto: f.nombre }))}
        value={String(valores.frenteId)}
        disabled={conUnidades || !clienteElegido}
        error={errores.frenteId}
        onChange={(e) => cambiar('frenteId', e.target.value)}
      />
      <Campo
        etiqueta="Código del contrato"
        autoCapitalize="characters"
        placeholder="60-KZ7-MF6-C002-2026"
        value={String(valores.codigo)}
        error={errores.codigo}
        onChange={(e) => cambiar('codigo', e.target.value)}
      />
      <Campo
        etiqueta="No. de obra (IMSS)"
        autoCapitalize="characters"
        placeholder="C1269209"
        value={String(valores.numeroObra)}
        error={errores.numeroObra}
        onChange={(e) => cambiar('numeroObra', e.target.value)}
      />
      <Campo
        etiqueta="Inicio"
        type="date"
        value={String(valores.inicio)}
        error={errores.inicio}
        onChange={(e) => cambiar('inicio', e.target.value)}
      />
      <Campo
        etiqueta="Fin"
        type="date"
        value={String(valores.fin)}
        error={errores.fin}
        onChange={(e) => cambiar('fin', e.target.value)}
      />
      <Campo
        etiqueta="Monto (opcional)"
        inputMode="decimal"
        value={String(valores.monto)}
        error={montoInvalido ? 'Escribe solo el número, como 4882033.11' : errores.monto}
        onChange={(e) => cambiar('monto', e.target.value)}
      />
      {contrato ? (
        <Seleccion
          etiqueta="Estado"
          opciones={ESTADOS}
          value={String(valores.estado)}
          onChange={(e) => cambiar('estado', e.target.value)}
        />
      ) : (
        <div />
      )}
      <div className="md:col-span-2">
        <Campo
          etiqueta="Descripción (opcional)"
          value={String(valores.descripcion)}
          error={errores.descripcion}
          onChange={(e) => cambiar('descripcion', e.target.value)}
        />
      </div>
    </PaginaFormulario>
  )
}
