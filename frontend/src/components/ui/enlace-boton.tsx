import { Link, type LinkProps } from '@tanstack/react-router'
import type { VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { cn } from '@/lib/clases'
import { variantes } from './variantes-boton'

/**
 * Un enlace que se ve como botón: la acción principal que lleva a otra pantalla («Dar de alta»,
 * «Editar»). Es enlace y no botón porque cambia de dirección: se abre en otra pestaña y «Atrás»
 * regresa.
 */
export function EnlaceBoton({
  variante,
  className,
  children,
  ...destino
}: Pick<LinkProps, 'to' | 'params' | 'search'> &
  VariantProps<typeof variantes> & { className?: string; children: ReactNode }) {
  return (
    <Link {...(destino as LinkProps)} className={cn(variantes({ variante }), className)}>
      {children}
    </Link>
  )
}
