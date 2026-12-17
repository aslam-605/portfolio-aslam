import type { CSSProperties } from 'react'
import {
  BriefcaseBusiness,
  BrainCircuit,
  CalendarDays,
  ChartNoAxesCombined,
  Hand,
  ShieldCheck,
} from 'lucide-react'

type ProjectArtworkProps = {
  title: string
  slug: string
  category: string
  accent?: string
  className?: string
}

const artworkBySlug = {
  'careerpilot-ai': { mark: 'CP', icon: BriefcaseBusiness, signal: 'CAREER / INTELLIGENCE' },
  'quantedge-ai': { mark: 'QE', icon: ChartNoAxesCombined, signal: 'MARKET / ANALYSIS' },
  'bci-home-automation': { mark: 'BCI', icon: BrainCircuit, signal: 'SIGNAL / INTERFACE' },
  'gesture-smart-home': { mark: 'GEST', icon: Hand, signal: 'GESTURE / CONTROL' },
  'cybersecurity-threat-analysis': { mark: 'THREAT', icon: ShieldCheck, signal: 'SECURITY / ANALYSIS' },
  'event-management-system': { mark: 'EVENT', icon: CalendarDays, signal: 'EVENT / OPERATIONS' },
} as const

export function ProjectArtwork({
  title,
  slug,
  category,
  accent = '#48E5E0',
  className = '',
}: ProjectArtworkProps) {
  const artwork = artworkBySlug[slug as keyof typeof artworkBySlug] ?? {
    mark: 'PROJECT',
    icon: BriefcaseBusiness,
    signal: 'SOFTWARE / SYSTEMS',
  }
  const Icon = artwork.icon

  return (
    <div
      className={`project-artwork ${className}`}
      style={{ '--project-art-accent': accent } as CSSProperties}
      role="img"
      aria-label={`${title} conceptual artwork, not a project screenshot`}
    >
      <div className="project-artwork-grid" aria-hidden="true" />
      <div className="project-artwork-orbit project-artwork-orbit-one" aria-hidden="true" />
      <div className="project-artwork-orbit project-artwork-orbit-two" aria-hidden="true" />
      <span className="project-artwork-watermark" aria-hidden="true">{artwork.mark}</span>
      <div className="project-artwork-center" aria-hidden="true">
        <Icon strokeWidth={1} />
        <span>{artwork.signal}</span>
      </div>
      <div className="project-artwork-caption">
        <span>Concept artwork · not a screenshot</span>
        <span>{category}</span>
      </div>
    </div>
  )
}
