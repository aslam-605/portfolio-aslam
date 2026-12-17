import { Reveal } from '../../components/motion/Reveal'
import { Container } from '../../components/ui/Container'

export function FoundationScreen() {
  return (
    <Container className="flex min-h-[calc(100svh-6rem)] items-center pt-18">
      <Reveal className="max-w-3xl">
        <p className="mb-6 font-mono text-xs tracking-[0.22em] text-electric uppercase">
          Frontend foundation
        </p>
        <h1 className="text-balance text-5xl font-medium leading-[0.95] tracking-[-0.055em] text-paper sm:text-7xl">
          A production-ready foundation for Muhammed Aslam.
        </h1>
        <p className="mt-7 max-w-xl text-base leading-7 text-silver/70 sm:text-lg">
          Architecture and interface primitives are initialized. The cinematic
          portfolio experience begins in the next phase.
        </p>
      </Reveal>
    </Container>
  )
}
