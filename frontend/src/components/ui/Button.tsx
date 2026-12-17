import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'

type ButtonProps = ComponentPropsWithoutRef<'a'> & {
  icon?: ReactNode
  variant?: 'primary' | 'secondary'
}

export function Button({ children, className = '', variant = 'primary', icon, ...props }: ButtonProps) {
  return (
    <a
      className={`group inline-flex min-h-12 items-center justify-between gap-8 rounded-full border px-5 text-xs font-semibold tracking-[0.12em] uppercase transition-all duration-300 ${
        variant === 'primary'
          ? 'border-paper bg-paper text-ink hover:bg-electric hover:border-electric'
          : 'border-line bg-transparent text-paper hover:border-silver/50'
      } ${className}`}
      {...props}
    >
      <span>{children}</span>
      <span className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
        {icon ?? <ArrowUpRight className="size-4" />}
      </span>
    </a>
  )
}
