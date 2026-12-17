const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')

export const apiBaseUrl = configuredApiBaseUrl || '/api'

export function resolveApiMediaUrl(value?: string | null) {
  if (!value) return undefined
  const apiOrigin = new URL(apiBaseUrl, window.location.origin).origin
  return new URL(value, `${apiOrigin}/`).href
}

export class ApiRequestError extends Error {
  readonly status: number
  readonly responseBody: string

  constructor(
    status: number,
    responseBody: string,
    url: string,
  ) {
    super(`API request to ${url} failed with status ${status}`)
    this.name = 'ApiRequestError'
    this.status = status
    this.responseBody = responseBody
  }
}

export type ApiRequestOptions = {
  includeAccessToken?: boolean
}

export function getAccessToken() {
  try {
    return localStorage.getItem('portfolio_access')
  } catch (error) {
    console.warn('Could not read the portfolio access token from localStorage; continuing without authentication.', error)
    return null
  }
}

export function setAccessToken(access: string | null) {
  if (access) localStorage.setItem('portfolio_access', access)
  else localStorage.removeItem('portfolio_access')
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
  options: ApiRequestOptions = {},
): Promise<T> {
  const url = `${apiBaseUrl}${path}`
  const accessToken = options.includeAccessToken === false ? null : getAccessToken()
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init?.headers,
    },
  })

  if (!response.ok) {
    const responseBody = (await response.text()).slice(0, 500)
    throw new ApiRequestError(response.status, responseBody, url)
  }

  return response.json() as Promise<T>
}
