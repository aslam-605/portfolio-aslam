import { Link } from 'react-router-dom'

import { Container } from '../../components/ui/Container'

export function NotFoundScreen() {
  return (
    <Container className="flex min-h-[70svh] flex-col items-start justify-center">
      <p className="font-mono text-xs tracking-[0.2em] text-electric uppercase">
        404
      </p>
      <h1 className="mt-5 text-5xl font-medium tracking-[-0.05em] text-paper">
        Page not found.
      </h1>
      <Link
        to="/"
        className="mt-8 border-b border-silver/40 pb-1 text-sm text-silver transition-colors hover:border-electric hover:text-paper"
      >
        Return home
      </Link>
    </Container>
  )
}
