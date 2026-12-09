/**
 * Los catálogos de obra, en el orden de sus pestañas (`/catalogos?vista=…`). Aparte de sus
 * definiciones para que las rutas lo sepan sin cargar las pantallas.
 */
export const TIPOS_CATALOGO = [
  'clientes',
  'frentes',
  'prototipos',
  'unidades',
  'categorias',
] as const
export type TipoCatalogo = (typeof TIPOS_CATALOGO)[number]
