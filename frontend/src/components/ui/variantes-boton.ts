import { cva } from 'class-variance-authority'

/** Estilos de botón: los usan Boton y EnlaceBoton (un enlace que se ve como botón). */
export const variantes = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:cursor-not-allowed disabled:opacity-60',
  {
    variants: {
      variante: {
        principal: 'bg-marca text-white hover:bg-marca-claro',
        secundario: 'border border-borde bg-white text-texto hover:bg-fondo',
        fantasma: 'text-tenue hover:bg-fondo hover:text-texto',
        peligro: 'bg-peligro text-white hover:bg-peligro/90 focus-visible:outline-peligro',
      },
    },
    defaultVariants: { variante: 'principal' },
  },
)
