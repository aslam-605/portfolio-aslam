import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Menu, X } from 'lucide-react'

const links = [
  ['Work', '/#work', 'work'],
  ['About', '/#about', 'about'],
  ['Expertise', '/#skills', 'skills'],
  ['Experience', '/#experience', 'experience'],
  ['Contact', '/#contact', 'contact'],
]

export function Navigation() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const close = () => setOpen(false)
    window.addEventListener('resize', close)
    const targets = links
      .map(([, , id]) => document.getElementById(id))
      .filter((target): target is HTMLElement => Boolean(target))
    if (!targets.length || !('IntersectionObserver' in window)) {
      return () => window.removeEventListener('resize', close)
    }

    const observer = new IntersectionObserver((entries) => {
      const current = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (current) setActive(current.target.id)
    }, { rootMargin: '-20% 0px -60% 0px', threshold: [0, 0.1, 0.4] })
    targets.forEach((target) => observer.observe(target))

    return () => {
      window.removeEventListener('resize', close)
      observer.disconnect()
    }
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-8">
      <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between border border-white/10 bg-[#0B1020]/80 px-4 backdrop-blur-xl sm:px-6">
        <a href="/" className="font-mono text-sm font-semibold tracking-[.2em] text-paper" aria-label="Muhammed Aslam home">
          MA<span className="text-electric">.</span>
        </a>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {links.map(([label, href, id]) => (
            <a key={id} href={href} aria-current={active === id ? 'location' : undefined} className="relative px-3 py-2 text-[10px] font-medium tracking-[.13em] text-silver transition-colors hover:text-paper">
              {active === id && <motion.span layoutId="active-nav" className="absolute inset-x-3 bottom-0 h-px bg-electric" transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }} />}
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href="/#contact" className="magnetic hidden min-h-9 items-center gap-2 border border-electric/60 px-3 text-[9px] font-semibold tracking-[.12em] text-electric uppercase transition-colors hover:bg-electric hover:text-ink sm:inline-flex">
            Let’s talk <ArrowUpRight size={13} />
          </a>
          <button type="button" onClick={() => setOpen((value) => !value)} className="grid size-10 place-items-center text-paper lg:hidden" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={reduceMotion ? false : { opacity: 0, y: -8, clipPath: 'inset(0 0 100% 0)' }}
            animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
            exit={{ opacity: 0, y: -8, clipPath: 'inset(0 0 100% 0)' }}
            transition={reduceMotion ? { duration: 0 } : { duration: .32, ease: [.22, 1, .36, 1] }}
            className="mx-auto mt-2 max-w-[1480px] border border-white/10 bg-[#0B1020]/95 px-6 py-6 backdrop-blur-xl lg:hidden"
            aria-label="Mobile navigation"
          >
            {links.map(([label, href, id], index) => (
              <a key={id} href={href} onClick={() => setOpen(false)} className={`flex items-baseline gap-5 border-b border-white/10 py-4 ${active === id ? 'text-electric' : 'text-paper'}`}>
                <span className="font-mono text-[9px] text-lavender">0{index + 1}</span>
                <span className="text-3xl tracking-[-.05em]">{label}</span>
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
