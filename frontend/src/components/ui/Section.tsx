import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { Container } from './Container'

type SectionProps = ComponentPropsWithoutRef<'section'> & {
  eyebrow?: string
  heading?: ReactNode
  contained?: boolean
}

export function Section({ eyebrow, heading, contained = true, className = '', children, ...props }: SectionProps) {
  return (
    <section className={`relative border-t border-line py-24 sm:py-32 lg:py-40 ${className}`} {...props}>
      {contained ? (
        <Container>
          {(eyebrow || heading) && (
            <header className="mb-16 grid gap-6 sm:mb-20 lg:grid-cols-[0.32fr_1fr]">
              {eyebrow && <p className="font-mono text-[10px] tracking-[0.2em] text-electric uppercase">{eyebrow}</p>}
              {heading && <h2 className="font-display text-balance text-4xl font-medium leading-[1.02] tracking-[-0.055em] sm:text-6xl lg:text-7xl">{heading}</h2>}
            </header>
          )}
          {children}
        </Container>
      ) : children}
    </section>
  )
}
