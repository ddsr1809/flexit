import type { VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/clases'
import { variantes } from './variantes-boton'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof variantes>

export function Boton({ className, variante, type = 'button', ...props }: Props) {
  return <button type={type} className={cn(variantes({ variante }), className)} {...props} />
}
