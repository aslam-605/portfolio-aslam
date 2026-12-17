import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowLeft, ArrowUpRight, GitBranch } from 'lucide-react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'

import { ProjectArtwork } from '../../components/projects/ProjectArtwork'
import { ProjectPreview } from '../../components/projects/ProjectPreview'
import { Container } from '../../components/ui/Container'
import { apiBaseUrl, ApiRequestError, apiRequest, resolveApiMediaUrl } from '../../services/api'
import { getValidDeploymentUrl } from './preview'
import { projects as projectSeeds } from './projects'

type Project = (typeof projectSeeds)[number] & {
  id?: number
  video_url?: string
  video_file?: string
  seo_title?: string
  seo_description?: string
}

type ProjectScreenshot = NonNullable<Project['screens']>[number]

function ProjectHeroMedia({ project }: { project: Project }) {
  const [videoFailed, setVideoFailed] = useState(false)
  const [thumbnailFailed, setThumbnailFailed] = useState(false)
  const videoUrl = project.video_file || project.video_url
  const showVideo = Boolean(videoUrl && !videoFailed)
  const showThumbnail = Boolean(!showVideo && project.thumbnail && !thumbnailFailed)

  return (
    <div className="project-showcase-media" data-detail-reveal>
      {showVideo ? (
        <video
          src={videoUrl}
          poster={project.thumbnail}
          aria-label={`${project.title} project video preview`}
          controls
          playsInline
          preload="none"
          onError={() => setVideoFailed(true)}
        />
      ) : showThumbnail ? (
        <img
          src={project.thumbnail}
          alt={`${project.title} project thumbnail`}
          loading="lazy"
          decoding="async"
          onError={() => setThumbnailFailed(true)}
        />
      ) : (
        <ProjectArtwork
          title={project.title}
          slug={project.slug}
          category={project.category}
          accent={project.accent}
          className="project-artwork--detail"
        />
      )}
      <div className="project-showcase-caption">
        <span>
          {showVideo
            ? 'Project video preview'
            : showThumbnail
              ? 'Project thumbnail'
              : videoFailed || thumbnailFailed
                ? 'Media unavailable · conceptual artwork shown'
                : 'Concept artwork · not a screenshot'}
        </span>
        <span>{project.category}</span>
      </div>
    </div>
  )
}

function ProjectScreenshotFigure({
  title,
  slug,
  category,
  accent,
  screen,
}: {
  title: string
  slug: string
  category: string
  accent: string
  screen: ProjectScreenshot
}) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <figure className="project-screenshot" data-detail-reveal>
      <div className="project-screenshot-media">
        {imageFailed ? (
          <ProjectArtwork title={title} slug={slug} category={category} accent={accent} />
        ) : (
          <img
            src={screen.image}
            alt={screen.alt_text || `${title} project screenshot`}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        )}
      </div>
      {screen.alt_text && <figcaption>{screen.alt_text}</figcaption>}
    </figure>
  )
}

export function ProjectDetailScreen() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const autoPreview = searchParams.get('preview') === '1'
  const pageRef = useRef<HTMLElement>(null)
  const livePreviewRef = useRef<HTMLElement>(null)
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (!slug) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setProject(null)
    setLoadError('')
    const path = `/projects/${encodeURIComponent(slug)}/${autoPreview ? '?preview=1' : ''}`
    apiRequest<Record<string, unknown>>(path, undefined, { includeAccessToken: false })
      .then((item) => {
        if (!active) return
        const seed = projectSeeds.find((candidate) => candidate.slug === slug)
        setProject({
          id: Number(item.id),
          slug: String(item.slug || seed?.slug || slug),
          title: String(item.title || seed?.title || ''),
          subtitle: String(item.subtitle || seed?.subtitle || ''),
          category: String(item.category || seed?.category || ''),
          year: String(item.year || seed?.year || ''),
          description: String(item.description || seed?.description || ''),
          seo_title: String(item.seo_title ?? ''),
          seo_description: String(item.seo_description ?? ''),
          problem: String(item.problem || seed?.problem || ''),
          features: Array.isArray(item.features) && item.features.length
            ? item.features.map(String)
            : seed?.features ?? [],
          architecture: String(item.architecture || seed?.architecture || ''),
          stack: Array.isArray(item.stack) && item.stack.length
            ? item.stack.map(String)
            : seed?.stack ?? [],
          accent: String(item.accent || seed?.accent || '#48E5E0'),
          thumbnail: resolveApiMediaUrl(typeof item.thumbnail === 'string' ? item.thumbnail : undefined),
          screens: Array.isArray(item.screenshots)
            ? item.screenshots.flatMap((entry) => {
              if (!entry || typeof entry !== 'object') return []
              const screen = entry as Record<string, unknown>
              if (typeof screen.image !== 'string' || !screen.image) return []
              return [{
                image: resolveApiMediaUrl(screen.image) ?? screen.image,
                alt_text: typeof screen.alt_text === 'string' ? screen.alt_text : undefined,
              }]
            })
            : [],
          github: typeof item.github_url === 'string' && item.github_url
            ? item.github_url
            : seed?.github,
          live: typeof item.live_url === 'string' && item.live_url
            ? item.live_url
            : seed?.live,
          featured: Boolean(item.featured),
          video_url: resolveApiMediaUrl(typeof item.video_url === 'string' ? item.video_url : undefined),
          video_file: resolveApiMediaUrl(typeof item.video_file === 'string' ? item.video_file : undefined),
        })
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiRequestError && error.status === 404) {
          setProject(null)
          return
        }
        console.error(`Could not load project "${slug}" from ${apiBaseUrl}.`, error)
        setProject(null)
        const detail = error instanceof ApiRequestError
          ? `The Django API returned HTTP ${error.status}.`
          : error instanceof Error
            ? `The API request failed: ${error.message}`
            : 'The API request failed for an unknown reason.'
        setLoadError(`Project details could not be loaded from the Django API. ${detail} Check the API URL and try again.`)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug, autoPreview])

  useEffect(() => {
    if (!project) return
    document.title = project.seo_title || `${project.title} — Muhammed Aslam`
    if (project.seo_description) {
      const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
      if (description) description.content = project.seo_description || project.description
    } else {
      const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
      if (description) description.content = project.description
    }
  }, [project])

  useEffect(() => {
    if (!project || !pageRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.registerPlugin(ScrollTrigger)
    const context = gsap.context(() => {
      gsap.fromTo('[data-detail-title]', { yPercent: 105, opacity: 0 }, {
        yPercent: 0, opacity: 1, duration: 1, ease: 'power4.out', stagger: .08,
      })
      gsap.utils.toArray<HTMLElement>('[data-detail-reveal]').forEach((element) => {
        gsap.fromTo(element, { y: 38, autoAlpha: 0 }, {
          y: 0, autoAlpha: 1, duration: .8, ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        })
      })
    }, pageRef)
    return () => context.revert()
  }, [project])

  useEffect(() => {
    if (!autoPreview || !project || !livePreviewRef.current) return
    const frame = window.requestAnimationFrame(() => {
      livePreviewRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [autoPreview, project])

  if (loading) return <div className="loading-screen" aria-label="Loading project"><span /></div>
  if (loadError) {
    return (
      <Container className="flex min-h-[70svh] flex-col items-start justify-center">
        <p className="font-mono text-xs tracking-[0.2em] text-electric uppercase">Project unavailable</p>
        <h1 className="mt-5 text-5xl font-medium tracking-[-0.05em] text-paper">Could not load this case study.</h1>
        <p className="mt-5 max-w-xl text-sm leading-7 text-silver" role="alert">{loadError}</p>
        <Link to="/" className="mt-8 border-b border-silver/40 pb-1 text-sm text-silver transition-colors hover:border-electric hover:text-paper">
          Return home
        </Link>
      </Container>
    )
  }
  if (!project) return <Navigate replace to="/404" />
  const liveUrl = getValidDeploymentUrl(project.live ?? '')

  return (
    <article ref={pageRef} className="bg-ink">
      <section className="relative min-h-[88svh] overflow-hidden border-b border-line pt-32">
        <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 75% 48%, ${project.accent}24, transparent 30%), linear-gradient(130deg,#111A2E,#0B1020 65%)` }} />
        <Container className="relative flex min-h-[78svh] flex-col justify-between pb-14 pt-10">
          <Link to="/#work" className="inline-flex w-fit items-center gap-3 font-mono text-[9px] tracking-[.15em] text-silver uppercase hover:text-electric">
            <ArrowLeft size={14} /> Back to work
          </Link>
          <div>
            <p className="mb-6 font-mono text-[9px] tracking-[.2em] text-electric uppercase" data-detail-title>{project.category} <span className="px-2 text-lavender">/</span> {project.year}</p>
            <div className="overflow-hidden"><h1 data-detail-title className="max-w-6xl text-balance text-[clamp(4rem,12vw,12rem)] font-medium leading-[.78] tracking-[-.09em]">{project.title}</h1></div>
            <div className="mt-10 flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
              <p data-detail-title className="max-w-xl text-xl leading-8 text-silver">{project.subtitle}</p>
              <div className="flex flex-wrap gap-3">
                {project.github && <a className="neon-button secondary" href={project.github} target="_blank" rel="noreferrer">Repository <GitBranch size={14} /></a>}
                {liveUrl && <a className="neon-button" href={liveUrl.href} target="_blank" rel="noopener noreferrer">Live project <ArrowUpRight size={14} /></a>}
              </div>
            </div>
          </div>
          <p className="font-mono text-[9px] tracking-[.15em] text-silver/50 uppercase">Project / {String(project.id ?? '—').padStart(2, '0')} <span className="px-2 text-electric">•</span> Scroll to explore</p>
        </Container>
      </section>

      {(liveUrl || autoPreview) && (
        <section
          ref={livePreviewRef}
          id="live-application"
          className="project-live-section scroll-mt-24 border-b border-line py-16 sm:py-24"
        >
          <Container>
            <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="section-kicker" data-detail-reveal>Live / Application preview</p>
                <h2 className="mt-4 text-4xl font-medium tracking-[-.06em] sm:text-6xl">Explore the application.</h2>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-silver">
                  Interact with the deployed project here, or open it in a separate tab for the full experience.
                </p>
              </div>
              {liveUrl && (
                <a className="neon-button secondary w-fit" href={liveUrl.href} target="_blank" rel="noopener noreferrer">
                  Open live project <ArrowUpRight size={14} />
                </a>
              )}
            </div>
            {liveUrl || autoPreview ? (
              <div className="project-detail-preview-frame">
                <ProjectPreview
                  title={project.title}
                  slug={project.slug}
                  category={project.category}
                  accent={project.accent}
                  mode="live"
                  liveUrl={liveUrl?.href ?? ''}
                  eager={autoPreview}
                  autoInteract={autoPreview}
                />
              </div>
            ) : null}
          </Container>
        </section>
      )}

      {!autoPreview && <section className="project-showcase-section py-16 sm:py-28">
        <Container>
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end" data-detail-reveal>
            <div>
              <p className="section-kicker">Project media</p>
              <h2 className="mt-4 text-3xl font-medium tracking-[-.06em] sm:text-5xl">A closer look.</h2>
            </div>
            {!project.thumbnail && !project.video_file && !project.video_url && (
              <p className="max-w-md text-sm leading-6 text-silver">No project screenshots or video have been uploaded yet. This conceptual artwork is not an application screenshot.</p>
            )}
          </div>
          <ProjectHeroMedia key={project.slug} project={project} />
          {project.screens?.length ? (
            <div className="project-screenshot-gallery">
              {project.screens.map((screen, index) => (
                <ProjectScreenshotFigure
                  key={`${screen.image}-${index}`}
                  title={project.title}
                  slug={project.slug}
                  category={project.category}
                  accent={project.accent}
                  screen={screen}
                />
              ))}
            </div>
          ) : null}
        </Container>
      </section>}

      <section className="border-y border-line py-20 sm:py-32">
        <Container className="grid gap-8 lg:grid-cols-[.3fr_1fr]">
          <p className="section-kicker" data-detail-reveal>01 / Overview</p>
          <div data-detail-reveal>
            <p className="max-w-5xl text-balance text-3xl leading-[1.12] tracking-[-.055em] sm:text-6xl">{project.description}</p>
            <div className="mt-10 flex flex-wrap gap-2">
              {project.stack.map((item) => <span key={item} className="skill-tag">{item}</span>)}
            </div>
          </div>
        </Container>
      </section>

      <section className="project-case-study border-y border-line py-20 sm:py-32">
        <Container className="grid gap-12">
          <div className="grid gap-8 lg:grid-cols-[.3fr_1fr]" data-detail-reveal>
            <p className="section-kicker">02 / The challenge</p>
            <p className="max-w-5xl text-xl leading-8 text-silver sm:text-2xl">{project.problem || 'Project details have not been added yet.'}</p>
          </div>
          <div className="grid gap-8 border-t border-line pt-8 lg:grid-cols-[.3fr_1fr]" data-detail-reveal>
            <p className="section-kicker">03 / Key features</p>
            <ul className="project-feature-list">
              {project.features.map((feature) => <li key={feature}>{feature}</li>)}
            </ul>
          </div>
          <div className="grid gap-8 border-t border-line pt-8 lg:grid-cols-[.3fr_1fr]" data-detail-reveal>
            <p className="section-kicker">04 / Architecture</p>
            <p className="max-w-5xl text-lg leading-8 text-silver">{project.architecture || 'Project details have not been added yet.'}</p>
          </div>
          <div className="grid gap-8 border-t border-line pt-8 lg:grid-cols-[.3fr_1fr]" data-detail-reveal>
            <p className="section-kicker">05 / Technology stack</p>
            <div className="flex flex-wrap gap-2">
              {project.stack.map((item) => <span key={item} className="skill-tag">{item}</span>)}
            </div>
          </div>
        </Container>
      </section>
    </article>
  )
}
