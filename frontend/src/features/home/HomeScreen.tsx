import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Atom,
  Braces,
  Cpu,
  Database,
  GitBranch,
  Layers3,
  Plus,
} from 'lucide-react'

import { Container } from '../../components/ui/Container'
import { ProjectPreview } from '../../components/projects/ProjectPreview'
import { apiBaseUrl, resolveApiMediaUrl } from '../../services/api'
import { getDefaultPreviewMode, getValidDeploymentUrl } from '../projects/preview'
import { HeroAbstractOriginal } from './HeroAbstractOriginal'
import type { Project } from '../projects/projects'
type RecordData = Record<string, unknown>

const skillIcons = [Braces, Layers3, Atom, Database, Cpu, GitBranch]
const skillDescriptions: Record<string, string> = {
  'Programming Languages': 'Expressive tools for turning ideas into robust software.',
  'Frontend Development': 'Interfaces with clarity, character and considered motion.',
  'Backend Development': 'Reliable services and APIs that power useful products.',
  'AI / Machine Learning': 'Intelligent systems grounded in practical data workflows.',
  'Tools and Platforms': 'The ecosystem that keeps experiments moving into reality.',
}

function records<T>(data: T[] | { results?: T[] } | null): T[] {
  if (!data) return []
  return Array.isArray(data) ? data : data.results ?? []
}

function projectFromApi(item: RecordData): Project {
  return {
    slug: String(item.slug ?? ''),
    title: String(item.title ?? ''),
    subtitle: String(item.subtitle ?? ''),
    category: String(item.category ?? ''),
    year: String(item.year ?? ''),
    description: String(item.description ?? ''),
    problem: String(item.problem ?? ''),
    features: Array.isArray(item.features) ? item.features.map(String) : [],
    architecture: String(item.architecture ?? ''),
    stack: Array.isArray(item.stack) ? item.stack.map(String) : [],
    accent: String(item.accent ?? '#48E5E0'),
    thumbnail: resolveApiMediaUrl(typeof item.thumbnail === 'string' ? item.thumbnail : undefined),
    screens: Array.isArray(item.screenshots) ? item.screenshots as Project['screens'] : [],
    videoUrl: resolveApiMediaUrl(
      typeof item.video_file === 'string' && item.video_file
        ? item.video_file
        : typeof item.video_url === 'string'
          ? item.video_url
          : undefined,
    ),
    github: typeof item.github_url === 'string' ? item.github_url : undefined,
    live: typeof item.live_url === 'string' ? item.live_url : undefined,
    previewMode: ['live', 'image', 'video'].includes(String(item.preview_mode))
      ? String(item.preview_mode) as Project['previewMode']
      : getDefaultPreviewMode(
        typeof item.live_url === 'string' ? item.live_url : '',
        resolveApiMediaUrl(typeof item.thumbnail === 'string' ? item.thumbnail : undefined),
        resolveApiMediaUrl(
          typeof item.video_file === 'string' && item.video_file
            ? item.video_file
            : typeof item.video_url === 'string'
              ? item.video_url
              : undefined,
        ),
      ),
    featured: Boolean(item.featured),
  }
}

export function HomeScreen() {
  const pageRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const activeFeaturedProjectRef = useRef(0)
  const [projects, setProjects] = useState<Project[]>([])
  const [activeFeaturedProject, setActiveFeaturedProject] = useState(0)
  const [contentStatus, setContentStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [profile, setProfile] = useState<RecordData>({})
  const [skills, setSkills] = useState<Array<[string, string[]]>>([])
  const [timeline, setTimeline] = useState<RecordData[]>([])
  const [resume, setResume] = useState<RecordData | null>(null)
  const [sections, setSections] = useState<Record<string, RecordData>>({})
  const [theme, setTheme] = useState<RecordData>({})
  const [activeSkill, setActiveSkill] = useState(0)
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [contactStatus, setContactStatus] = useState('')

  const isVisible = (key: string) =>
    sections[key]?.visible !== false && sections[key]?.published !== false
  const sectionOrder = (key: string, fallback: number) =>
    Number(sections[key]?.display_order ?? fallback)
  const phrases = useMemo(
    () => {
      if (Array.isArray(profile.animated_phrases) && profile.animated_phrases.length) {
        return profile.animated_phrases.map(String).filter(Boolean)
      }
      return typeof profile.hero_roles === 'string'
        ? profile.hero_roles.split(/[|·]/).map((phrase) => phrase.trim()).filter(Boolean)
        : []
    },
    [profile.animated_phrases, profile.hero_roles],
  )

  useEffect(() => {
    let active = true

    const resources = [
      'profile',
      'projects',
      'skills',
      'timeline',
      'resumes',
      'sections',
      'theme',
    ]

    const requests = resources.map(async (resource) => {
      try {
        const response = await fetch(`${apiBaseUrl}/${resource}/`)

        if (!response.ok) {
          // Resume data is optional. A 401 must not block the homepage.
          if (resource === 'resumes') {
            console.warn('Resume endpoint requires authentication.')
            return []
          }

          throw new Error(
            `Could not load ${resource} content (${response.status})`
          )
        }

        return await response.json()
      } catch (error) {
        // A network error from the optional resume endpoint is non-fatal.
        if (resource === 'resumes') {
          console.warn('Resume could not be loaded:', error)
          return []
        }

        throw error
      }
    })

    Promise.all(requests)
      .then(([
        profileData,
        projectData,
        skillData,
        timelineData,
        resumeData,
        sectionData,
        themeData,
      ]) => {
        if (!active) return

        const profileItems = records<RecordData>(profileData)
        if (profileItems[0]) setProfile(profileItems[0])

        const projectItems = records<RecordData>(projectData)
        setProjects(
          projectItems
            .map(projectFromApi)
            .filter((project) => project.slug)
        )

        const skillItems = records<RecordData>(skillData)
        const groups = new Map<string, string[]>()

        skillItems.forEach((item) => {
          const category = String(item.category ?? 'Other')
          const name = String(item.name ?? '').trim()
          const names = groups.get(category) ?? []

          if (name && !names.includes(name)) {
            groups.set(category, [...names, name])
          }
        })

        if (groups.size) setSkills(Array.from(groups.entries()))

        setTimeline(records<RecordData>(timelineData))
        setResume(records<RecordData>(resumeData)[0] ?? null)
        setSections(
          Object.fromEntries(
            records<RecordData>(sectionData).map((item) => [
              String(item.key),
              item,
            ])
          )
        )

        const themeItem = records<RecordData>(themeData)[0]
        if (themeItem) setTheme(themeItem)

        setContentStatus('ready')
      })
      .catch((error) => {
        console.error('Portfolio content loading failed:', error)
        if (active) setContentStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const themeVariables: Array<[string, unknown]> = [
      ['--color-ink', theme.background],
      ['--color-charcoal', theme.charcoal],
      ['--color-paper', theme.paper],
      ['--color-silver', theme.silver],
      ['--color-electric', theme.accent],
      ['--color-lavender', theme.secondary_accent],
      ['--color-lime', theme.highlight],
      ['--color-graphite', theme.card_background],
    ]
    themeVariables.forEach(([name, value]) => {
      if (typeof value === 'string' && value) root.style.setProperty(name, value)
    })
    if (typeof theme.font_sans === 'string') root.style.setProperty('--font-sans', `"${theme.font_sans}", "Segoe UI", sans-serif`)
    if (typeof theme.font_display === 'string') root.style.setProperty('--font-display', `"${theme.font_display}", "Segoe UI", sans-serif`)
    document.body.dataset.cursor = String(theme.cursor_enabled !== false)
    document.body.dataset.grain = String(theme.grain_enabled !== false)
    document.body.dataset.smoothScroll = String(theme.smooth_scroll !== false)
    document.documentElement.dataset.motionStyle = String(theme.animation_style || 'cinematic')
    window.dispatchEvent(new Event('portfolio-theme-change'))
    document.title = String(profile.seo_title || 'NEON NOIR — Muhammed Aslam')
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!description) {
      description = document.createElement('meta')
      description.name = 'description'
      document.head.append(description)
    }
    description.content = String(profile.seo_description || 'Muhammed Aslam — creative technology, thoughtful software and selected projects.')
  }, [theme, profile])

  useEffect(() => {
    if (phrases.length < 2) return
    const timer = window.setInterval(() => setPhraseIndex((index) => (index + 1) % phrases.length), 2800)
    return () => window.clearInterval(timer)
  }, [phrases])

  useEffect(() => {
    if (
      !pageRef.current ||
      contentStatus === 'loading' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motionStyle === 'minimal'
    ) return
    gsap.registerPlugin(ScrollTrigger)
    const media = gsap.matchMedia()
    let aboutObserver: IntersectionObserver | undefined
    const context = gsap.context(() => {
      gsap.fromTo('[data-hero-reveal]', { yPercent: 112, opacity: 0 }, {
        yPercent: 0,
        opacity: 1,
        duration: 1.15,
        stagger: 0.12,
        ease: 'power4.out',
        delay: 0.12,
      })
      const heroStage = pageRef.current?.querySelector<HTMLElement>('.hero-object-stage')
      if (heroStage) {
        gsap.fromTo(heroStage, { autoAlpha: 0 }, {
          autoAlpha: 1,
          duration: 1.35,
          delay: 0.34,
          ease: 'sine.out',
        })
      }

      gsap.utils.toArray<HTMLElement>('[data-scroll-reveal]:not(.about-visual--portrait)').forEach((element) => {
        gsap.fromTo(element, { y: 48, autoAlpha: 0 }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        })
      })

      const aboutVisual = pageRef.current?.querySelector<HTMLElement>('.about-visual--portrait')
      if (aboutVisual) {
        if ('IntersectionObserver' in window) {
          gsap.set(aboutVisual, { y: 24, autoAlpha: 0 })
          const reveal = gsap.to(aboutVisual, {
            y: 0,
            autoAlpha: 1,
            duration: 0.85,
            ease: 'power3.out',
            paused: true,
          })
          aboutObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) reveal.play()
              else reveal.reverse()
            })
          }, { threshold: 0.12 })
          aboutObserver.observe(aboutVisual)
        }
      }

      const timeline = pageRef.current?.querySelector<HTMLElement>('.timeline')
      if (timeline) {
        gsap.fromTo(timeline, { '--timeline-progress': 0 }, {
          '--timeline-progress': 1,
          ease: 'none',
          scrollTrigger: { trigger: timeline, start: 'top 78%', end: 'bottom 60%', scrub: 0.6 },
        })
      }

      media.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const showcase = pageRef.current?.querySelector<HTMLElement>('.featured-project-showcase')
        const track = showcase?.querySelector<HTMLElement>('.featured-project-grid')
        if (!showcase || !track) return

        const cards = gsap.utils.toArray<HTMLElement>('.featured-project-card', track)
        if (cards.length < 2) return

        const getTravelDistance = () => Math.max(0, track.scrollWidth - showcase.clientWidth)
        const updateFocus = (progress: number) => {
          const position = progress * (cards.length - 1)
          const nextActiveProject = Math.round(position)
          if (activeFeaturedProjectRef.current !== nextActiveProject) {
            activeFeaturedProjectRef.current = nextActiveProject
            setActiveFeaturedProject(nextActiveProject)
          }
          cards.forEach((card, index) => {
            const focus = Math.max(0, 1 - Math.abs(position - index))
            gsap.set(card, {
              autoAlpha: 0.64 + focus * 0.36,
              scale: 0.965 + focus * 0.035,
            })
            const copy = card.querySelector<HTMLElement>('.featured-project-copy')
            if (copy) gsap.set(copy, { x: (1 - focus) * 12, autoAlpha: 0.68 + focus * 0.32 })
          })
        }

        updateFocus(0)
        const tween = gsap.to(track, {
          x: () => -getTravelDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: showcase,
            start: 'top top+=80px',
            end: () => `+=${getTravelDistance()}`,
            pin: showcase,
            pinSpacing: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => updateFocus(self.progress),
            onRefresh: (self) => updateFocus(self.progress),
          },
        })

        return () => tween.scrollTrigger?.kill()
      })

    }, pageRef)
    ScrollTrigger.refresh()
    return () => {
      aboutObserver?.disconnect()
      media.revert()
      context.revert()
    }
  }, [contentStatus, projects.length, skills.length, timeline.length])

  useEffect(() => {
    if (contentStatus !== 'ready') return
    const showcase = pageRef.current?.querySelector<HTMLElement>('.featured-project-showcase')
    if (!showcase) return

    const cards = Array.from(showcase.querySelectorAll<HTMLElement>('.featured-project-card'))
    if (cards.length === 0 || !('IntersectionObserver' in window)) return
    activeFeaturedProjectRef.current = 0
    setActiveFeaturedProject(0)

    const updateActiveProject = () => {
      const viewportCenterX = window.innerWidth / 2
      const viewportCenterY = window.innerHeight / 2
      let closestIndex = activeFeaturedProjectRef.current
      let closestDistance = Number.POSITIVE_INFINITY

      cards.forEach((card, index) => {
        const bounds = card.getBoundingClientRect()
        if (bounds.right <= 0 || bounds.left >= window.innerWidth || bounds.bottom <= 0 || bounds.top >= window.innerHeight) return
        const distance = Math.hypot(
          bounds.left + bounds.width / 2 - viewportCenterX,
          bounds.top + bounds.height / 2 - viewportCenterY,
        )
        if (distance < closestDistance) {
          closestDistance = distance
          closestIndex = index
        }
      })

      if (activeFeaturedProjectRef.current !== closestIndex) {
        activeFeaturedProjectRef.current = closestIndex
        setActiveFeaturedProject(closestIndex)
      }
    }

    const observer = new IntersectionObserver(updateActiveProject, {
      threshold: [0.15, 0.35, 0.55, 0.75],
    })
    cards.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [contentStatus, projects.length])

  const onHeroPointer = (event: PointerEvent<HTMLElement>) => {
    if (
      event.pointerType === 'touch' ||
      !heroRef.current ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motionStyle === 'minimal'
    ) return
    const bounds = heroRef.current.getBoundingClientRect()
    heroRef.current.style.setProperty('--pointer-x', String((event.clientX - bounds.left) / bounds.width - 0.5))
    heroRef.current.style.setProperty('--pointer-y', String((event.clientY - bounds.top) / bounds.height - 0.5))
  }

  const onHeroPointerLeave = () => {
    heroRef.current?.style.setProperty('--pointer-x', '0')
    heroRef.current?.style.setProperty('--pointer-y', '0')
  }

  const onAboutPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType === 'touch' ||
      window.matchMedia('(max-width: 959px)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motionStyle === 'minimal'
    ) return

    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - 0.5
    const y = (event.clientY - bounds.top) / bounds.height - 0.5
    event.currentTarget.style.setProperty('--about-shift-x', `${x * 5}px`)
    event.currentTarget.style.setProperty('--about-shift-y', `${y * 5}px`)
    event.currentTarget.style.setProperty('--about-orbit-x', `${x * 3}px`)
    event.currentTarget.style.setProperty('--about-orbit-y', `${y * 3}px`)
  }

  const onAboutPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty('--about-shift-x')
    event.currentTarget.style.removeProperty('--about-shift-y')
    event.currentTarget.style.removeProperty('--about-orbit-x')
    event.currentTarget.style.removeProperty('--about-orbit-y')
  }

  const profileName = String(profile.name || 'Muhammed Aslam')
  const numberedProjects = projects.map((project, index) => ({ project, number: index + 1 }))
  const featuredProjects = numberedProjects.filter(({ project }) => project.featured)
  const otherProjects = numberedProjects.filter(({ project }) => !project.featured)
  const nameParts = profileName.split(/\s+/)
  const firstName = String(profile.hero_name_primary || nameParts.slice(0, -1).join(' ') || 'Muhammed')
  const lastName = String(profile.hero_name_secondary || nameParts.at(-1) || 'Aslam').toUpperCase()

  return (
    <div ref={pageRef} className="home-page">
      {isVisible('hero') && (
        <section
          ref={heroRef}
          className="neon-hero portfolio-section"
          style={{ '--section-order': sectionOrder('hero', 0) } as CSSProperties}
          onPointerMove={onHeroPointer}
          onPointerLeave={onHeroPointerLeave}
          aria-labelledby="hero-title"
        >
          <div className="hero-layout">
            <div className="hero-copy">
              <p className="hero-overline" data-hero-reveal>
                <span className="availability-beacon" />
                {profile.available === false ? 'Currently unavailable' : String(profile.hero_available_text || 'Available for opportunities')}
              </p>
              <span className="hero-name-small" data-hero-reveal>{firstName}</span>
              <h1 id="hero-title" className="hero-name" data-hero-reveal aria-label={`${firstName} ${lastName}`}>
                <span className="name-last">{lastName}</span>
              </h1>
              <p className="hero-subline" data-hero-reveal>
                {String(profile.hero_statement || 'Building intelligent products for a more thoughtful digital world.')}
              </p>
              <p className="hero-rotator" data-hero-reveal aria-live="polite">
                {phrases[phraseIndex] || String(profile.professional_identity || profile.headline || '')}
              </p>
              <div className="hero-cta-row" data-hero-reveal>
                <a className="neon-button magnetic" href="#work">Explore my work <ArrowDownRight size={15} /></a>
                {typeof profile.email === 'string' && profile.email && <a className="neon-button secondary magnetic" href={`mailto:${profile.email}`}>Contact <ArrowUpRight size={14} /></a>}
                {typeof resume?.file === 'string' && resume.file && <a className="neon-button quiet magnetic" href={resume.file} target="_blank" rel="noreferrer">Resume <ArrowUpRight size={14} /></a>}
              </div>
            </div>

            <HeroAbstractOriginal />
          </div>
          <div className="hero-bottomline">
            <span>{String(profile.hero_location || profile.location || 'Software · Intelligence · Design')}</span>
            <span>Scroll to discover <ArrowRight size={11} style={{ display: 'inline', verticalAlign: 'middle' }} /></span>
          </div>
        </section>
      )}

      {isVisible('work') && (
        <section
          id="work"
          aria-labelledby="work-title"
          className="work-section portfolio-section"
          style={{ '--section-order': sectionOrder('work', 1) } as CSSProperties}
        >
          <div className="work-stage">
            <Container>
              <div className="work-heading-row" data-scroll-reveal>
                <div>
                  <p className="section-kicker">{String(sections.work?.eyebrow || '01 / Selected work')}</p>
                  <h2 id="work-title" className="work-title">Selected Projects</h2>
                </div>
                <div className="work-support">
                  <p>{String(sections.work?.title || 'Ideas, shaped into software.')}</p>
                  <span>{String(featuredProjects.length).padStart(2, '0')} / Featured projects</span>
                </div>
              </div>
            </Container>

            {contentStatus === 'error' && <Container><p role="status" className="border border-line p-5 text-sm text-silver">Portfolio content is temporarily unavailable. Please try again later.</p></Container>}

            {featuredProjects.length > 0 && (
              <div className="featured-project-showcase">
                <div className="featured-project-grid">
                  {featuredProjects.map(({ project, number }) => {
                    const liveProjectUrl = getValidDeploymentUrl(project.live ?? '')
                    return (
                      <article key={project.slug} className="featured-project-card">
                        <div className="featured-project-copy">
                          <div className="featured-project-meta">
                            <span><span className="featured-project-number">{String(number).padStart(2, '0')} / </span>{project.category}</span>
                            <span>{project.year}</span>
                          </div>
                          <h3 className="featured-project-title">
                            <Link to={`/projects/${project.slug}`}>{project.title}</Link>
                          </h3>
                          <p className="featured-project-description">{project.subtitle || project.description}</p>
                          <div className="featured-project-tags">
                            {project.stack.slice(0, 4).map((technology) => <span key={technology}>{technology}</span>)}
                          </div>
                          <div className="featured-project-actions">
                            {liveProjectUrl && (
                              <a href={liveProjectUrl.href} target="_blank" rel="noopener noreferrer">
                                Live project <ArrowUpRight size={13} />
                              </a>
                            )}
                            <Link to={`/projects/${project.slug}`}>
                              View case study <ArrowUpRight size={13} />
                            </Link>
                          </div>
                        </div>
                        <div className="featured-project-media">
                          <ProjectPreview
                            title={project.title}
                            slug={project.slug}
                            category={project.category}
                            accent={project.accent}
                            mode={project.previewMode ?? getDefaultPreviewMode(project.live ?? '', project.thumbnail, project.videoUrl)}
                            liveUrl={project.live ?? ''}
                            thumbnail={project.thumbnail}
                            videoUrl={project.videoUrl}
                          />
                        </div>
                      </article>
                    )
                  })}
                </div>
                <Container className="featured-project-progress">
                  <span className="featured-project-progress-count" aria-live="polite">
                    <strong>{String(activeFeaturedProject + 1).padStart(2, '0')}</strong>
                    <span> / {String(featuredProjects.length).padStart(2, '0')}</span>
                  </span>
                  <div
                    className="featured-project-progress-line"
                    role="progressbar"
                    aria-label="Featured project progress"
                    aria-valuemin={1}
                    aria-valuemax={featuredProjects.length}
                    aria-valuenow={activeFeaturedProject + 1}
                    aria-valuetext={`${featuredProjects[activeFeaturedProject]?.project.title ?? 'Featured project'} (${activeFeaturedProject + 1} of ${featuredProjects.length})`}
                  >
                    <span style={{ transform: `scaleX(${featuredProjects.length ? (activeFeaturedProject + 1) / featuredProjects.length : 0})` }} />
                  </div>
                  <div className="featured-project-progress-dots" aria-hidden="true">
                    {featuredProjects.map(({ project }, index) => (
                      <span key={project.slug} className={index === activeFeaturedProject ? 'is-active' : ''} />
                    ))}
                  </div>
                </Container>
              </div>
            )}

            <section className="other-projects" aria-labelledby="other-projects-title">
              <Container>
                <div className="other-projects-heading">
                  <div>
                    <p className="section-kicker">02 / More work</p>
                    <h3 id="other-projects-title">Other Projects</h3>
                  </div>
                  <span>{String(otherProjects.length).padStart(2, '0')} / Additional case studies</span>
                </div>
                <div className="project-list">
                  {otherProjects.map(({ project, number }) => (
                    <Link key={project.slug} to={`/projects/${project.slug}`} className="project-list-row">
                      <span className="project-list-number" aria-hidden="true">{String(number).padStart(2, '0')}</span>
                      <span className="project-list-copy">
                        <span className="project-list-title">{project.title}</span>
                        <span className="project-list-description">{project.subtitle || project.description}</span>
                      </span>
                      <span className="project-list-category">{project.category}</span>
                      <ArrowRight className="project-list-arrow" size={18} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </Container>
            </section>
          </div>
        </section>
      )}

      {isVisible('about') && (
        <section
          id="about"
          className="section-shell portfolio-section"
          style={{ '--section-order': sectionOrder('about', 2) } as CSSProperties}
        >
          <Container>
            <div className="about-grid">
              <div
                className="about-visual about-visual--portrait"
                data-scroll-reveal
                onPointerMove={onAboutPointer}
                onPointerLeave={onAboutPointerLeave}
              >
                <div className="about-orbit about-orbit--portrait" aria-hidden="true" />
                <img
                  className="about-portrait"
                  src="/images/profile-transparent.png"
                  alt="Muhammed Aslam wearing a suit"
                  width={1199}
                  height={1312}
                  loading="lazy"
                />
              </div>
              <div className="about-copy" data-scroll-reveal>
                <p className="section-kicker">{String(sections.about?.eyebrow || '02 / The person behind the pixels')}</p>
                <h2 className="editorial-heading mt-7">{String(profile.about_title || sections.about?.title || 'Curiosity is a way of building.')}</h2>
                {Boolean(profile.approach || profile.introduction) && <p className="lead mt-8">{String(profile.approach || profile.introduction)}</p>}
                {Boolean(profile.journey || profile.about_statement) && <p className="body">{String(profile.journey || profile.about_statement)}</p>}
                <div className="about-facts">
                  {timeline.filter((item) => item.type === 'education').slice(0, 2).map((item) => (
                    <span key={String(item.id)} className="about-fact">{String(item.title)}{item.organization ? ` · ${String(item.organization)}` : ''}</span>
                  ))}
                  {Array.isArray(profile.interests) && profile.interests.map((interest) => (
                    <span key={String(interest)} className="about-fact">{String(interest)}</span>
                  ))}
                  {typeof profile.location === 'string' && profile.location && <span className="about-fact">{profile.location}</span>}
                </div>
              </div>
            </div>
          </Container>
        </section>
      )}

      {isVisible('skills') && (
        <section
          id="skills"
          className="section-shell expertise-section portfolio-section"
          style={{ '--section-order': sectionOrder('skills', 3) } as CSSProperties}
        >
          <Container>
            <div className="skill-layout">
              <div data-scroll-reveal>
                <p className="section-kicker">{String(sections.skills?.eyebrow || '03 / Expertise')}</p>
                <h2 className="editorial-heading mt-7">{String(sections.skills?.title || 'Tools are only as good as the questions.')}</h2>
                <p className="mt-7 max-w-sm text-sm leading-7 text-silver">A living toolkit for moving between systems, interfaces and intelligent products.</p>
                <div className="skill-orbit mt-8" aria-hidden="true">
                  <span className="skill-core">Ideas<br />in motion</span>
                  {skillIcons.map((_, index) => {
                    const NodeIcon = skillIcons[(index + activeSkill) % skillIcons.length]
                    return <span key={index} className="skill-node"><NodeIcon size={16} /></span>
                  })}
                </div>
              </div>

              <div className="skill-groups" data-scroll-reveal>
                {skills.map(([category, items], index) => {
                  const expanded = activeSkill === index
                  const CategoryIcon = skillIcons[index % skillIcons.length]
                  return (
                    <div key={category} className="skill-group">
                      <button type="button" className="skill-group-button" aria-expanded={expanded} onClick={() => setActiveSkill(expanded ? -1 : index)}>
                        <span className="skill-group-number">0{index + 1}</span>
                        <span className="skill-group-title">{category}</span>
                        <span className="skill-group-icon">{expanded ? <Plus size={19} /> : <CategoryIcon size={17} />}</span>
                      </button>
                      {expanded && <div>
                        <p className="mb-4 pl-14 text-sm leading-6 text-silver">{skillDescriptions[category] || 'Technologies used to build reliable, expressive software.'}</p>
                        <div className="skill-tags">{items.map((item) => <span key={item} className="skill-tag">{item}</span>)}</div>
                      </div>}
                    </div>
                  )
                })}
              </div>
            </div>
          </Container>
        </section>
      )}

      {(isVisible('education') || isVisible('experience')) && (
        <section
          id="experience"
          className="section-shell portfolio-section"
          style={{ '--section-order': Math.min(sectionOrder('education', 4), sectionOrder('experience', 5)) } as CSSProperties}
        >
          <Container>
            <div data-scroll-reveal>
              <p className="section-kicker">{String(sections.experience?.eyebrow || '04 / The journey')}</p>
              <h2 className="editorial-heading mt-7">{String(sections.experience?.title || 'Learning through making.')}</h2>
            </div>
            <div className="timeline">
              {timeline.filter((item) =>
                (item.type === 'education' && isVisible('education')) ||
                (item.type !== 'education' && isVisible('experience')),
              ).map((item) => (
                <article key={String(item.id)} className="timeline-item" data-scroll-reveal>
                  <p className="timeline-date">{String(item.start_date)}{item.end_date ? ` — ${String(item.end_date)}` : ''}</p>
                  <div>
                    <h3 className="timeline-title">{String(item.title)}</h3>
                    {typeof item.organization === 'string' && item.organization && <p className="timeline-org">{item.organization}</p>}
                    {typeof item.description === 'string' && item.description && <p className="timeline-description">{item.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>
      )}

      {isVisible('resume') && (
        <section
          id="resume"
          className="portfolio-section border-y border-line py-8"
          style={{ '--section-order': sectionOrder('resume', 6) } as CSSProperties}
        >
          <Container className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div><p className="section-kicker">05 / Resume</p><p className="mt-3 mb-0 text-xl tracking-[-.04em]">A concise view of my professional path.</p></div>
            {typeof resume?.file === 'string' && resume.file
              ? <a href={resume.file} target="_blank" rel="noreferrer" className="neon-button secondary">Download resume <ArrowUpRight size={14} /></a>
              : typeof profile.email === 'string' && profile.email
                ? <a href={`mailto:${profile.email}?subject=Resume%20request`} className="neon-button secondary">Request resume <ArrowUpRight size={14} /></a>
                : <span className="text-sm text-silver">Resume not published yet.</span>}
          </Container>
        </section>
      )}

      {isVisible('contact') && (
        <section
          id="contact"
          className="section-shell contact-section portfolio-section"
          style={{ '--section-order': sectionOrder('contact', 7) } as CSSProperties}
        >
          <Container>
            <div className="contact-grid">
              <div data-scroll-reveal>
                <p className="section-kicker">{String(sections.contact?.eyebrow || '06 / Your move')}</p>
                <h2 className="contact-title">Let’s make<br /><span>something</span><br />matter.</h2>
                <p className="contact-copy">{String(profile.contact_statement || 'Have an idea or question? Send a note.')}</p>
                <div className="mt-8 flex flex-wrap gap-5 font-mono text-[10px] uppercase tracking-[.13em] text-silver">
                  {typeof profile.email === 'string' && profile.email && <a className="hover:text-electric" href={`mailto:${profile.email}`}>Email ↗</a>}
                  {typeof profile.github_url === 'string' && profile.github_url && <a className="hover:text-electric" href={profile.github_url} target="_blank" rel="noreferrer">GitHub ↗</a>}
                  {typeof profile.linkedin_url === 'string' && profile.linkedin_url && <a className="hover:text-electric" href={profile.linkedin_url} target="_blank" rel="noreferrer">LinkedIn ↗</a>}
                </div>
              </div>
              <form className="contact-form" data-scroll-reveal onSubmit={async (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const data = new FormData(form)
                setContactStatus('Sending…')
                try {
                  const response = await fetch(`${apiBaseUrl}/contact/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      name: data.get('name'),
                      email: data.get('email'),
                      subject: data.get('subject'),
                      message: data.get('message'),
                    }),
                  })
                  if (!response.ok) throw new Error('Message could not be sent')
                  form.reset()
                  setContactStatus('Message sent. Thank you for reaching out.')
                } catch {
                  setContactStatus('Could not send right now. Please try again later.')
                }
              }}>
                <label>Name<input name="name" autoComplete="name" required /></label>
                <label>Email<input name="email" type="email" autoComplete="email" required /></label>
                <label>Subject<input name="subject" required /></label>
                <label>Message<textarea name="message" rows={3} minLength={10} required /></label>
                <div className="flex items-center gap-4">
                  <button type="submit" className="neon-button magnetic">Send message <ArrowUpRight size={14} /></button>
                  {contactStatus && <p role="status" className="mb-0 text-xs text-silver">{contactStatus}</p>}
                </div>
              </form>
            </div>
          </Container>
        </section>
      )}
    </div>
  )
}
