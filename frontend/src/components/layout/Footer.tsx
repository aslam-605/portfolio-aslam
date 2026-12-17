import { useEffect, useState } from 'react'
import { ArrowUpRight, Mail, Network } from 'lucide-react'

import { apiBaseUrl } from '../../services/api'
import { Container } from '../ui/Container'

const contactEmail = 'wdaslamyt605@gmail.com'
const linkedinUrl = 'https://www.linkedin.com/in/muhammed-aslam-t-8a31a7381/'

export function Footer() {
  const [profile, setProfile] = useState<Record<string, unknown>>({})
  const currentYear = new Date().getFullYear()

  useEffect(() => {
    fetch(`${apiBaseUrl}/profile/`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        const items = Array.isArray(data) ? data : data?.results
        if (items?.[0]) setProfile(items[0])
      })
      .catch(() => undefined)
  }, [])

  return (
    <footer className="border-t border-line bg-ink py-6">
      <Container className="flex flex-col gap-6 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <a href="/" className="w-fit font-mono text-[10px] tracking-[.18em] text-silver uppercase">
          {String(profile.name || 'Muhammed Aslam')} <span className="text-electric">© {currentYear}</span>
        </a>
        <nav aria-label="Footer contact links" className="flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-[9px] tracking-[.1em] text-silver/75 uppercase">
          {typeof profile.github_url === 'string' && profile.github_url && (
            <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1.5 transition-colors hover:text-electric">
              GitHub <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          )}
          <a href={`mailto:${contactEmail}`} className="group inline-flex items-center gap-2 text-paper transition-colors hover:text-lime">
            <Mail size={14} className="text-electric" />
            <span className="normal-case tracking-normal">{contactEmail}</span>
          </a>
          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 transition-colors hover:text-lavender"
          >
            <Network size={14} />
            LinkedIn
            <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </nav>
        <a href="#main-content" className="w-fit font-mono text-[9px] tracking-[.13em] text-silver/50 uppercase transition-colors hover:text-paper">Back to top ↑</a>
      </Container>
    </footer>
  )
}
