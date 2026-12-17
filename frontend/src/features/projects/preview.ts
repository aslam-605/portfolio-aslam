export type ProjectPreviewMode = 'live' | 'image' | 'video'

export function getValidDeploymentUrl(value: string): URL | null {
  try {
    const url = new URL(value)
    if (
      (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      !url.hostname ||
      url.username ||
      url.password
    ) {
      return null
    }
    return url
  } catch {
    return null
  }
}

export function getEmbeddedPreviewUrl(value: string): URL | null {
  const url = getValidDeploymentUrl(value)
  if (!url) return null

  url.searchParams.set('embed', 'true')
  return url
}

export function getDefaultPreviewMode(
  liveUrl: string,
  thumbnail?: string | null,
  video?: string | null,
): ProjectPreviewMode {
  if (getValidDeploymentUrl(liveUrl)) return 'live'
  if (thumbnail) return 'image'
  if (video) return 'video'
  return 'live'
}

export function getEffectivePreviewMode(
  mode: ProjectPreviewMode,
  liveUrl: string,
  thumbnail?: string | null,
  video?: string | null,
): ProjectPreviewMode {
  if (mode === 'live' && !getValidDeploymentUrl(liveUrl)) {
    return getDefaultPreviewMode('', thumbnail, video)
  }
  return mode
}
