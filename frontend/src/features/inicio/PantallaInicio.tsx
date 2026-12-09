import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { mensajeDe } from '@/api/errores'
import { destino, pantallasPara } from '@/components/menu'
import { leerRecientes } from '@/components/navegacion/recientes'
import { Aviso } from '@/components/ui/aviso'
import { EnlaceBoton } from '@/components/ui/enlace-boton'
import { Tarjeta } from '@/components/ui/tarjeta'
import { PieVersion } from '@/features/sesion/PieVersion'
import { useSesion } from '@/sesion/sesion'
import { consultaPendientes, repartir, type PendienteVisible } from './pendientes'

/**
 * Inicio por rol (I6): lo que le toca hoy a la persona («Mis pendientes», cada uno lleva a su
 * búsqueda ya filtrada), lo que puede dar de alta y las últimas pantallas que abrió. Todo sale de
 * sus permisos: el almacenista ve qué surtir, aplicar y recibir; coordinación, qué autorizar.
 */
export function PantallaInicio() {
  const sesion = useSesion()
  // Al volver al Inicio se cuentan otra vez: lo autorizado hace un momento ya no debe salir.
  const pendientes = useQuery({ ...consultaPendientes, refetchOnMount: 'always' })
  const [recientes] = useState(() => (sesion ? leerRecientes(sesion.usuarioId) : []))
  const altas = useMemo(
    () => (sesion ? pantallasPara(sesion).filter((u) => u.pantalla.nuevo) : []),
    [sesion],
  )
  if (!sesion) return null
  const { porHacer, alDia } = repartir(pendientes.data ?? [])

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold">Hola, {sesion.nombre.split(' ')[0]}</h1>
        <p className="text-tenue">
          {sesion.roles.map((r) => r.nombre).join(', ')} · {sesion.empresa}
        </p>
      </header>

      <section aria-labelledby="mis-pendientes" className="flex flex-col gap-3">
        <h2 id="mis-pendientes" className="text-lg font-medium">
          Mis pendientes
        </h2>
        {pendientes.isPending && (
          <p role="status" className="text-sm text-tenue">
            Revisando tus pendientes…
          </p>
        )}
        {pendientes.isError && <Aviso>{mensajeDe(pendientes.error)}</Aviso>}
        {pendientes.isSuccess &&
          (porHacer.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {porHacer.map((p) => (
                <li key={p.clave}>
                  <TarjetaPendiente pendiente={p} />
                </li>
              ))}
            </ul>
          ) : (
            <Tarjeta className="p-4">
              <p className="text-sm">
                {alDia.length > 0
                  ? 'Estás al día: no hay nada esperándote.'
                  : 'Tu rol no tiene bandejas de trabajo. Usa el menú o Ctrl+K para ir a lo que buscas.'}
              </p>
            </Tarjeta>
          ))}
        {pendientes.isSuccess && porHacer.length > 0 && alDia.length > 0 && (
          <p className="text-sm text-tenue">
            Al día en: {alDia.map((p) => p.texto.toLowerCase()).join(', ')}.
          </p>
        )}
      </section>

      {altas.length > 0 && (
        <section aria-labelledby="nuevo" className="flex flex-col gap-3">
          <h2 id="nuevo" className="text-lg font-medium">
            Nuevo…
          </h2>
          <ul className="flex flex-wrap gap-2">
            {altas.map(({ modulo, pantalla }) => (
              <li key={`${modulo.id}|${pantalla.to}|${JSON.stringify(pantalla.params ?? {})}`}>
                <EnlaceBoton variante="secundario" {...destino(pantalla)}>
                  <Plus aria-hidden className="size-4" /> {pantalla.texto}
                </EnlaceBoton>
              </li>
            ))}
          </ul>
        </section>
      )}

      {recientes.length > 0 && (
        <section aria-labelledby="recientes" className="flex flex-col gap-3">
          <h2 id="recientes" className="text-lg font-medium">
            Recientes
          </h2>
          <ul className="flex flex-col divide-y divide-borde rounded-lg border border-borde bg-white">
            {recientes.map((r) => (
              <li key={r.href}>
                <EnlaceReciente href={r.href}>
                  <span className="font-medium">{r.texto}</span>
                  <span className="text-sm text-tenue">{r.contexto}</span>
                </EnlaceReciente>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-sm text-tenue">
        Atajos: <kbd className="font-mono">Ctrl K</kbd> busca cualquier pantalla,{' '}
        <kbd className="font-mono">N</kbd> da de alta y <kbd className="font-mono">?</kbd> muestra
        todos.
      </p>
      <PieVersion />
    </div>
  )
}

function TarjetaPendiente({ pendiente: p }: { pendiente: PendienteVisible }) {
  return (
    <Link
      {...p.destino}
      className="flex min-h-20 items-center gap-4 rounded-lg border border-borde bg-white p-4 shadow-sm hover:border-marca focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca"
    >
      <span className="min-w-12 text-center text-3xl font-semibold text-marca tabular-nums">
        {p.cifra}
      </span>
      <span className="flex flex-col">
        <span className="font-medium">{p.texto}</span>
        <span className="text-sm text-tenue">{p.ayuda}</span>
      </span>
    </Link>
  )
}

/**
 * Una pantalla reciente: se guardó su dirección completa (con filtros), así que se navega con ella
 * tal cual. Con Ctrl o el botón de en medio se abre en otra pestaña, como cualquier enlace.
 */
function EnlaceReciente({ href, children }: { href: string; children: ReactNode }) {
  const navegar = useNavigate()
  const ir = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    void navegar({ href })
  }
  return (
    <a
      href={href}
      onClick={ir}
      className="flex min-h-12 flex-col justify-center px-4 py-2 hover:bg-fondo focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-marca"
    >
      {children}
    </a>
  )
}
