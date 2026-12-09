import { Search } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useRegresoDeFoco } from '@/components/ui/foco'
import { cn } from '@/lib/clases'
import { filtrar, type Opcion } from './buscar'

/**
 * Ctrl+K (⌘K en Mac): busca pantallas y acciones con el teclado. Solo ofrece lo que la persona
 * puede abrir, porque las opciones salen del mismo árbol que el menú. Flechas para moverse, Enter
 * para ir, Esc para cerrar.
 */
export function BuscarTodo({
  abierto,
  alCerrar,
  opciones,
  textoInicial = '',
}: {
  abierto: boolean
  alCerrar: () => void
  opciones: Opcion[]
  /** Con qué texto abre: la tecla N lo abre con «nuevo». */
  textoInicial?: string
}) {
  const foco = useRegresoDeFoco()
  // Lo elegido corre cuando el diálogo ya se cerró y regresó el foco: si abre otro diálogo (reportar
  // un problema), ese sabe a dónde regresarlo.
  const pendiente = useRef<Opcion | null>(null)
  return (
    <Dialog.Root open={abierto} onOpenChange={(abrir) => !abrir && alCerrar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={foco.alAbrir}
          onCloseAutoFocus={(e) => {
            foco.alCerrar(e)
            const opcion = pendiente.current
            pendiente.current = null
            opcion?.alElegir()
          }}
          className="fixed top-[10vh] left-1/2 z-40 flex max-h-[75vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-col rounded-lg bg-white text-texto shadow-xl outline-none"
        >
          <Dialog.Title className="sr-only">Buscar pantallas y acciones</Dialog.Title>
          <Contenido
            opciones={opciones}
            textoInicial={textoInicial}
            alElegir={(o) => {
              pendiente.current = o
              alCerrar()
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Aparte del diálogo para que el texto y la selección empiecen de cero cada vez que se abre. */
function Contenido({
  opciones,
  textoInicial,
  alElegir: elegir,
}: {
  opciones: Opcion[]
  textoInicial: string
  alElegir: (o: Opcion) => void
}) {
  const [texto, setTexto] = useState(textoInicial)
  const [indice, setIndice] = useState(0)
  const lista = useRef<HTMLUListElement>(null)
  const base = useId()
  const encontradas = useMemo(() => filtrar(opciones, texto), [opciones, texto])
  const elegido = Math.min(indice, encontradas.length - 1)

  const mover = (n: number) => {
    if (encontradas.length === 0) return
    const siguiente = (elegido + n + encontradas.length) % encontradas.length
    setIndice(siguiente)
    lista.current?.children[siguiente]?.scrollIntoView({ block: 'nearest' })
  }

  const alTeclear = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') mover(1)
    else if (e.key === 'ArrowUp') mover(-1)
    else if (e.key === 'Enter' && encontradas[elegido]) elegir(encontradas[elegido])
    else return
    e.preventDefault()
  }

  return (
    <>
      <div className="flex items-center gap-2 border-b border-borde px-4">
        <Search aria-hidden className="size-4 text-tenue" />
        <input
          autoFocus
          role="combobox"
          aria-label="Buscar pantallas y acciones"
          aria-expanded="true"
          aria-controls={`${base}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={encontradas[elegido] ? `${base}-${elegido}` : undefined}
          placeholder="Busca una pantalla o una acción («nueva requisición», «kárdex»)"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setIndice(0)
          }}
          onKeyDown={alTeclear}
          className="min-h-12 flex-1 bg-transparent text-base outline-none placeholder:text-tenue"
        />
      </div>
      {encontradas.length === 0 ? (
        <p role="status" className="px-4 py-6 text-center text-sm text-tenue">
          Nada con «{texto}». Busca por el nombre de la pantalla o del módulo.
        </p>
      ) : (
        <ul
          ref={lista}
          id={`${base}-lista`}
          role="listbox"
          aria-label="Resultados"
          className="overflow-y-auto p-2"
        >
          {encontradas.map((o, n) => (
            <li
              key={o.id}
              id={`${base}-${n}`}
              role="option"
              aria-selected={n === elegido}
              onMouseMove={() => n !== elegido && setIndice(n)}
              onClick={() => elegir(o)}
              className={cn(
                'flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-md px-3 text-sm',
                n === elegido && 'bg-marca/10',
              )}
            >
              <span className={cn(n === elegido && 'font-medium text-marca')}>{o.texto}</span>
              <span className="text-xs text-tenue">{o.contexto}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-borde px-4 py-2 text-xs text-tenue">
        ↑ ↓ para moverte · Enter para ir · Esc para cerrar
      </p>
    </>
  )
}
