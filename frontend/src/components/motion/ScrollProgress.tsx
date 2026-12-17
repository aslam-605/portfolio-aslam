import { motion, useScroll } from 'framer-motion'

export function ScrollProgress() {
  const { scrollYProgress } = useScroll()

  return (
    <motion.div
      aria-hidden="true"
      className="fixed left-0 top-0 z-50 h-px origin-left bg-electric"
      style={{ scaleX: scrollYProgress }}
    />
  )
}
