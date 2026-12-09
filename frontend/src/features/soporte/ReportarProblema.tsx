import { LifeBuoy } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Boton } from '@/components/ui/boton'

// El cajón y el formulario se descargan la primera vez que se abre: el marco no carga Radix ni
// las consultas del inventario.
const CajonProblema = lazy(() =>
  import('./FormularioProblema').then((m) => ({ default: m.CajonProblema })),
)

/**
 * "Reportar un problema": está en todas las pantallas y abre un cajón sin dejar la pantalla. Lleva
 * sola la pantalla y, si una petición acaba de fallar, su identificador (X-Request-Id) para
 * encontrar el error en los logs.
 */
export function ReportarProblema({ className }: { className?: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <Boton variante="fantasma" className={className} onClick={() => setAbierto(true)}>
        <LifeBuoy aria-hidden className="size-4" /> Reportar un problema
      </Boton>
      {abierto && <CajonReportarProblema alCerrar={() => setAbierto(false)} />}
    </>
  )
}

/** El cajón solo, para abrirlo desde «Mi cuenta» o Ctrl+K. */
export function CajonReportarProblema({ alCerrar }: { alCerrar: () => void }) {
  return (
    <Suspense fallback={null}>
      <CajonProblema alCerrar={alCerrar} />
    </Suspense>
  )
}
