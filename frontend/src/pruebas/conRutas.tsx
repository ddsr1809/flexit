import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'

/** Monta una pieza dentro de un enrutador en memoria, para las que llevan Link. */
export function montarConRutas(contenido: () => ReactNode) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const raiz = createRootRoute({ component: contenido })
  const router = createRouter({ routeTree: raiz, history: createMemoryHistory() })
  return render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}
