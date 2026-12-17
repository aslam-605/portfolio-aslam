import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ExternalLink,
  Expand,
  Image as ImageIcon,
  LoaderCircle,
  Minimize2,
  RefreshCw,
  ShieldAlert,
  Video,
} from 'lucide-react'

import { ProjectArtwork } from './ProjectArtwork'
import {
  getEmbeddedPreviewUrl,
  getEffectivePreviewMode,
  getValidDeploymentUrl,
  type ProjectPreviewMode,
} from '../../features/projects/preview'

type ProjectPreviewProps = {
  title: string
  slug?: string
  category?: string
  accent?: string
  mode: ProjectPreviewMode
  liveUrl: string
  thumbnail?: string
  videoUrl?: string
  eager?: boolean
  autoInteract?: boolean
}

export function ProjectPreview({
  title,
  slug = '',
  category = 'Project',
  accent = '#48E5E0',
  mode,
  liveUrl,
  thumbnail,
  videoUrl,
  eager = false,
  autoInteract = false,
}: ProjectPreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null)
  const [nearViewport, setNearViewport] = useState(eager)
  const [frameState, setFrameState] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const [frameVersion, setFrameVersion] = useState(0)
  const [mediaFailed, setMediaFailed] = useState(false)
  const [interactionEnabled, setInteractionEnabled] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')

  const safeUrl = useMemo(() => getValidDeploymentUrl(liveUrl), [liveUrl])
  const effectiveMode = getEffectivePreviewMode(mode, liveUrl, thumbnail, videoUrl)
  const isSameOrigin = safeUrl?.origin === window.location.origin
  const embeddedUrl = useMemo(() => getEmbeddedPreviewUrl(liveUrl), [liveUrl])
  const iframeUrl = isSameOrigin ? null : (embeddedUrl?.href ?? null)
  const domain = safeUrl?.hostname ?? 'deployment URL not set'

  useEffect(() => {
    if (eager) {
      setNearViewport(true)
      return
    }
    const element = previewRef.current
    if (!element) return
    if (!('IntersectionObserver' in window)) {
      setNearViewport(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearViewport(true)
        observer.disconnect()
      }
    }, { rootMargin: '120px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [eager])

  useEffect(() => {
    if (autoInteract) setInteractionEnabled(true)
  }, [autoInteract])

  useEffect(() => {
    setMediaFailed(false)
  }, [thumbnail, videoUrl])

  useEffect(() => {
    if (effectiveMode !== 'live' || !nearViewport || !iframeUrl) return
    const timeout = window.setTimeout(() => {
      setFrameState((current) => current === 'loading' ? 'unavailable' : current)
    }, 12000)
    return () => window.clearTimeout(timeout)
  }, [effectiveMode, frameVersion, iframeUrl, nearViewport])

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === previewRef.current)
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])

  const refreshPreview = () => {
    setFrameState('loading')
    setFullscreenError('')
    setFrameVersion((version) => version + 1)
  }

  const toggleFullscreen = async () => {
    setFullscreenError('')
    try {
      if (document.fullscreenElement === previewRef.current) {
        await document.exitFullscreen()
      } else {
        await previewRef.current?.requestFullscreen()
      }
    } catch {
      setFullscreenError('Fullscreen is unavailable in this browser.')
    }
  }

  const showUnavailable = !nearViewport || frameState === 'unavailable' || !iframeUrl

  return (
    <div ref={previewRef} className="project-preview" aria-label={`${title} project preview`}>
      <div className="preview-toolbar">
        <span className="preview-window-dots" aria-hidden="true">
          <i /><i /><i />
        </span>
        <span className="preview-domain" title={domain}>{domain}</span>
        {effectiveMode === 'live' && safeUrl && !isSameOrigin && (
          <span className="preview-live-status"><i /> Live</span>
        )}
        {effectiveMode === 'live' && safeUrl && !isSameOrigin && (
          <div className="preview-controls">
            <a
              href={safeUrl.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${title} live project in a new tab`}
              title="Open live project"
            >
              <ExternalLink size={13} />
            </a>
            <button
              type="button"
              onClick={() => setInteractionEnabled((enabled) => !enabled)}
              aria-pressed={interactionEnabled}
              aria-label={interactionEnabled ? 'Disable live preview interaction' : 'Enable live preview interaction'}
              title={interactionEnabled ? 'Allow page scrolling' : 'Enable interaction'}
            >
              {interactionEnabled ? 'Scroll' : 'Interact'}
            </button>
            <button type="button" onClick={refreshPreview} aria-label={`Refresh ${title} preview`} title="Refresh preview">
              <RefreshCw size={13} />
            </button>
            <button type="button" onClick={() => setFrameState('unavailable')} aria-label="Show live preview fallback" title="If the website is blank, show its open link">
              <ShieldAlert size={13} />
            </button>
            <button type="button" onClick={() => void toggleFullscreen()} aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'} title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
              {isFullscreen ? <Minimize2 size={13} /> : <Expand size={13} />}
            </button>
          </div>
        )}
      </div>

      <div className={`preview-viewport preview-viewport-${effectiveMode}`}>
        {effectiveMode === 'live' && iframeUrl && nearViewport && frameState !== 'unavailable' && (
          <iframe
            key={frameVersion}
            className={`preview-iframe ${interactionEnabled ? 'is-interactive' : ''}`}
            src={iframeUrl}
            title={`${title} live website`}
            loading="eager"
            allow="clipboard-read; clipboard-write; fullscreen"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
            referrerPolicy="no-referrer"
            tabIndex={interactionEnabled ? 0 : -1}
            onLoad={() => setFrameState('ready')}
            onError={() => setFrameState('unavailable')}
          />
        )}

        {effectiveMode === 'image' && thumbnail && !mediaFailed && (
          <img className="preview-static-image" src={thumbnail} alt={`${title} project thumbnail`} loading="lazy" decoding="async" onError={() => setMediaFailed(true)} />
        )}
        {effectiveMode === 'video' && videoUrl && !mediaFailed && (
          <video className="preview-video" src={videoUrl} poster={thumbnail} aria-label={`${title} project video preview`} controls playsInline preload="none" onError={() => setMediaFailed(true)} />
        )}

        {effectiveMode === 'live' && (showUnavailable || isSameOrigin) && (
          <div className="preview-fallback">
            <ProjectArtwork title={title} slug={slug} category={category} accent={accent} className="project-artwork--preview" />
            <div className="preview-fallback-copy">
              <ShieldAlert size={18} />
              <p>
                {!safeUrl
                  ? 'No live deployment URL is configured for this project.'
                  : isSameOrigin
                    ? 'Same-origin previews are disabled for sandbox safety.'
                    : !nearViewport
                      ? 'The live preview loads when this card is near the viewport.'
                      : 'This deployed application could not be embedded. Its security policy may block previews, or the site may be temporarily unavailable.'}
              </p>
              {safeUrl && (
                <a href={safeUrl.href} target="_blank" rel="noopener noreferrer">
                  Open live project <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        )}
        {effectiveMode === 'image' && (!thumbnail || mediaFailed) && (
          <div className="preview-fallback">
            <ProjectArtwork title={title} slug={slug} category={category} accent={accent} className="project-artwork--preview" />
            <div className="preview-fallback-copy"><ImageIcon size={18} /><p>{mediaFailed ? 'The project image could not be loaded.' : 'No project image has been uploaded.'}</p></div>
          </div>
        )}
        {effectiveMode === 'video' && (!videoUrl || mediaFailed) && (
          <div className="preview-fallback">
            <ProjectArtwork title={title} slug={slug} category={category} accent={accent} className="project-artwork--preview" />
            <div className="preview-fallback-copy"><Video size={18} /><p>{mediaFailed ? 'The project video could not be loaded.' : 'No project video has been uploaded.'}</p></div>
          </div>
        )}
        {effectiveMode === 'live' && iframeUrl && nearViewport && frameState === 'loading' && (
          <div className="preview-loading" role="status"><LoaderCircle size={18} /><span>Connecting to live project</span></div>
        )}
        {effectiveMode === 'live' && iframeUrl && nearViewport && frameState === 'ready' && (
          <p className="preview-interaction-hint" aria-live="polite">
            <span>Preview blank or blocked?</span>
            <button type="button" onClick={() => setFrameState('unavailable')}>Show fallback</button>
          </p>
        )}
      </div>
      <div className="preview-policy-note">
        <span>
          {fullscreenError || (effectiveMode === 'live' ? 'If blank or blocked, open the live project.' : 'Preview media managed in the CMS.')}
        </span>
        {effectiveMode === 'live' && safeUrl && (
          <a href={safeUrl.href} target="_blank" rel="noopener noreferrer">
            Open Live Project <ExternalLink size={10} />
          </a>
        )}
      </div>
    </div>
  )
}
