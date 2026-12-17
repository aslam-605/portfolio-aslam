# Case Study Technical Audit

**Date:** 2026-12-15  
**Scope:** Read-only investigation of the local React/Vite portfolio and Django API. No source code or database content was changed during this audit.

## A. Case study architecture

- The case-study component is [`ProjectDetailScreen`](frontend/src/features/projects/ProjectDetailScreen.tsx#L21), lazy-loaded by [`App.tsx`](frontend/src/App.tsx#L7).
- [`App.tsx`](frontend/src/App.tsx#L13) uses `BrowserRouter`; its `projects/:slug` route maps URLs such as `/projects/quantedge-ai` to `ProjectDetailScreen` at line 18.
- `useParams()` extracts `slug`; `useSearchParams()` reads the optional `preview=1` query parameter.
- An effect in `ProjectDetailScreen` constructs the detail endpoint and loads data through `apiRequest`. The response is mapped to frontend state, with fallback content from [`projects.ts`](frontend/src/features/projects/projects.ts#L22).
- Page states:
  - **Loading:** initial state and while a detail request is active.
  - **Success:** a project object is set and rendered.
  - **Not found:** API 404 leaves the project null and navigates to `/404`.
  - **Error:** non-404 request, parsing, or mapping failures set `loadError` and render “Could not load this case study.”
- That exact heading is rendered only by `ProjectDetailScreen` at line 141. Other components do not set that case-study error state. The live preview has its own fallback and does not cause this API error.
- [`main.tsx`](frontend/src/main.tsx#L7) wraps the app in `StrictMode`. In development, effects run twice: duplicate GETs were observed. The effect cleanup flag prevents the stale effect from updating state, but does not cancel its network request.

## B. Complete frontend-to-backend request flow

1. **Browser URL:** `http://localhost:5173/projects/quantedge-ai`
2. **React Router:** [`App.tsx`](frontend/src/App.tsx#L18) matches `projects/:slug`.
3. **Slug:** [`ProjectDetailScreen`](frontend/src/features/projects/ProjectDetailScreen.tsx#L22) obtains `quantedge-ai` from `useParams()`.
4. **Detail request:** The component constructs `/projects/quantedge-ai/` and calls `apiRequest` at line 41. The method is **GET**. `?preview=1` is added only when requested.
5. **API base:** [`api.ts`](frontend/src/services/api.ts#L1) uses `import.meta.env.VITE_API_BASE_URL` when set, otherwise `/api`. The actual browser-automation request observed was:
   `GET http://localhost:5173/api/projects/quantedge-ai/`
6. **Vite proxy:** [`vite.config.ts`](frontend/vite.config.ts#L10) proxies `/api` to `DJANGO_API_PROXY_TARGET`, default `http://127.0.0.1:8000`. The path is preserved as `/api/projects/quantedge-ai/`.
7. **Django URL routing:** [`config/urls.py`](backend/config/urls.py#L30) includes portfolio routes under `/api/`; [`portfolio/urls.py`](backend/portfolio/urls.py#L7) registers `projects` with a DRF router.
8. **View and lookup:** [`ProjectViewSet`](backend/portfolio/views.py#L10) retrieves by slug and filters public requests to published projects.
9. **Serialization/database:** [`ProjectSerializer`](backend/portfolio/serializers.py#L14) serializes the model and nested screenshots. The response is one JSON project object, not a list or `{results: [...]}` wrapper.
10. **React rendering:** The component maps that object into a project state object and renders the page.

The expected detail endpoint response is one project object with `Content-Type: application/json`. Current automated-browser requests to the proxied endpoint returned HTTP 200 JSON.

## C. Django backend and database findings

- [`Project`](backend/portfolio/models.py#L5) has required database fields `title`, unique `slug`, and `category`. Most other case-study fields allow blank values; media fields can also be null.
- [`ProjectViewSet`](backend/portfolio/views.py#L10) sets `lookup_field = 'slug'` at line 13. `list` and `retrieve` use `AllowAny`. For non-staff requests, `get_queryset()` returns only `published=True` projects.
- A public request for a draft is consequently not found. Staff preview is handled by the view’s `preview=1` and staff checks.
- [`ProjectSerializer`](backend/portfolio/serializers.py#L14) includes project fields and a nested, read-only `screenshots` array. Screenshot objects include `id`, `project`, `image`, `alt_text`, and `display_order`.
- [`settings.py`](backend/config/settings.py#L87) selects MySQL only if `MYSQL_DATABASE` is configured; otherwise it uses SQLite at `backend/db.sqlite3`. The running application reported:
  - Engine: `django.db.backends.sqlite3`
  - Database: `D:\portfoli_aslam\backend\db.sqlite3`
- Read-only ORM inspection found all six project records in that database, each published.

The live QuantEdge detail API returned HTTP 200 with this JSON structure and values:

```json
{
  "id": 2,
  "title": "QuantEdge AI",
  "slug": "quantedge-ai",
  "subtitle": "AI-powered Indian stock market analysis and paper trading application.",
  "category": "Fintech / ML",
  "year": "2026",
  "description": "AI-powered Indian stock market analysis and paper trading application.",
  "seo_title": "",
  "seo_description": "",
  "problem": "",
  "features": [],
  "architecture": "",
  "stack": ["Python", "Streamlit", "Machine Learning", "Plotly", "Ollama"],
  "accent": "#5da9ff",
  "thumbnail": null,
  "video_file": null,
  "video_url": "",
  "github_url": "",
  "live_url": "https://quantedge-ai-4cszqfdukxpb6v8dvae8yp.streamlit.app/AI_Predictions",
  "preview_mode": "live",
  "featured": true,
  "published": true,
  "display_order": 1,
  "screenshots": [],
  "created_at": "2026-12-13T18:57:42.737019Z",
  "updated_at": "2026-12-15T10:21:45.696223Z"
}
```

QuantEdge currently has no thumbnail, video, or screenshots. Its empty `problem`, `features`, and `architecture` are covered by frontend seed fallbacks.

## D. Frontend/API field mapping

The mapping is in [`ProjectDetailScreen.tsx`](frontend/src/features/projects/ProjectDetailScreen.tsx#L45). The response is typed as `Record<string, unknown>`, so runtime validation is limited.

| Frontend field | Django/API field | Expected type | Required? | Fallback / null behavior |
|---|---|---:|---|---|
| `id` | `id` | number | No | `Number(item.id)`; missing/invalid data can become `NaN`, which displays poorly but does not normally fail loading. |
| `slug` | `slug` | string | Model-required | API value, then seed slug, then route slug. |
| `title` | `title` | string | Model-required | API value, then seed title, then empty string. |
| `subtitle` | `subtitle` | string | No | API value, then seed, then empty string. |
| `category` | `category` | string | Model-required | API value, then seed, then empty string. |
| `year` | `year` | string | No | API value, then seed, then empty string. |
| `description` | `description` | string | No | API value, then seed, then empty string. |
| `seo_title` | `seo_title` | string | No | Null becomes `''`; document title falls back to project title. |
| `seo_description` | `seo_description` | string | No | Null becomes `''`; meta description falls back to project description. |
| `problem` | `problem` | string | No | Empty value falls back to seed; UI has a “details have not been added yet” fallback. |
| `features` | `features` | array | No | Nonempty array is stringified item-by-item; empty, null, or non-array uses seed features. |
| `architecture` | `architecture` | string | No | Empty value falls back to seed; UI has a details placeholder. |
| `stack` | `stack` | array | No | Nonempty array is stringified item-by-item; empty, null, or non-array uses seed stack. |
| `accent` | `accent` | string | No | API value, then seed, then `#48E5E0`. |
| `thumbnail` | `thumbnail` | URL string or null | No | String is used directly; otherwise a visual placeholder renders. Not seed-fallbacked. |
| `screens` | `screenshots` | array of `{image, alt_text?}` | No | Non-array becomes `[]`; current API returns `[]`. Entries are cast, not validated. |
| `github` | `github_url` | URL string | No | Nonempty API value, otherwise seed value; link only renders if truthy. |
| `live` | `live_url` | URL string | No | Nonempty API value, otherwise seed value; URL validation determines whether preview/link is usable. |
| `video_file` | `video_file` | URL string or null | No | String copied; media visual renders only if truthy. |
| `video_url` | `video_url` | URL string | No | String copied; media visual renders only if truthy. |
| `featured` | `featured` | boolean | No | `Boolean(...)`; API supplies a boolean. |
| — | `preview_mode` | string | No | Returned by API but ignored by the detail component; it passes `mode="live"` to `ProjectPreview`. |
| — | `published`, timestamps, `display_order` | boolean/date/number | No | Not used in the detail UI. |

No field-name mismatch was found for fields used by the component. One data-shape risk remains: `screenshots` is checked only to be an array, not that every entry is a valid object with an `image` string. A malformed entry could cause a render error, but the current response is `screenshots: []`.

## E. Detailed error-handling analysis

The heading is rendered when `loadError` is truthy in [`ProjectDetailScreen.tsx`](frontend/src/features/projects/ProjectDetailScreen.tsx#L136). Conditions:

- **HTTP 404:** `ApiRequestError` with status 404 is treated specially and navigates to `/404`; it does not show the case-study error.
- **Other HTTP errors (including 401, 403, 500):** `apiRequest` throws `ApiRequestError`; the component logs it and sets `loadError`.
- **Network/CORS failure:** `fetch` rejects, usually with `TypeError`; the component logs it and sets `loadError`.
- **Invalid JSON:** `response.json()` rejects; the component catches the parse error and sets `loadError`.
- **Unexpected null response/mapping error:** accessing fields on `null` throws within the promise chain and is caught by the same handler.
- **Missing/empty optional fields:** ordinarily do **not** trigger this error; they use seeds or visual/text fallbacks.
- **Failed thumbnail, screenshot, video, or live iframe:** does **not** set `loadError`. These are rendered separately; missing media gets a placeholder and an unavailable live iframe gets a preview fallback.

The UI includes an HTTP status or JavaScript error message. The API response body is retained in `ApiRequestError.responseBody` and logged as part of the error object, but is not printed into the page text.

The effect resets project/error state per slug and uses an `active` cleanup flag, so stale requests cannot update a later route. It does not abort old network requests. `StrictMode` explains duplicate development requests; it is not evidence of a Chrome-only failure.

## F. All six project status

Read-only ORM inspection found all six records in SQLite, and each detail endpoint returned HTTP 200 `application/json`. All are published. All six have empty `problem`, `features`, and `architecture` in the database; local seeds provide fallback content. All six currently have no thumbnail, video, or screenshots.

| Slug / endpoint suffix | Published | API title | Other current data |
|---|---:|---|---|
| `careerpilot-ai` — `/api/projects/careerpilot-ai/` | Yes | CareerPilot AI | Stack present; no GitHub/live URL; empty problem/features/architecture. |
| `quantedge-ai` — `/api/projects/quantedge-ai/` | Yes | QuantEdge AI | Stack and live URL present; no GitHub URL; empty problem/features/architecture. |
| `bci-home-automation` — `/api/projects/bci-home-automation/` | Yes | BCI-Enabled Home Automation | Stack, GitHub URL, and live URL present; empty problem/features/architecture. |
| `gesture-smart-home` — `/api/projects/gesture-smart-home/` | Yes | Gesture-Controlled Smart Home Automation | Stack present; no GitHub/live URL; empty problem/features/architecture. |
| `cybersecurity-threat-analysis` — `/api/projects/cybersecurity-threat-analysis/` | Yes | Cybersecurity Threat Analysis | Stack present; no GitHub/live URL; empty problem/features/architecture. |
| `event-management-system` — `/api/projects/event-management-system/` | Yes | Event Management System | Stack present; no GitHub/live URL; empty problem/features/architecture. |

Each should render with current data and seed fallbacks. Browser automation confirmed all six headings rendered.

## G. Chrome versus VS Code browser comparison

**Confirmed in the available automation browser:**

- Its user agent identified a VS Code/Electron Chromium context (`Code/1.150.0`, Chrome 150, Electron 43), not the user’s actual Chrome profile.
- Runtime origin was `http://localhost:5173`; the detail request was `GET http://localhost:5173/api/projects/quantedge-ai/`.
- Detail requests returned HTTP 200 `application/json`; all six detail routes rendered.
- Vite listened on `::1:5173`; Django listened on `127.0.0.1:8000`. The Vite proxy bridges those addresses.
- Django CORS preflight for `http://localhost:5173` returned 200 and allowed `authorization`; CORS also allows `http://127.0.0.1:5173`.
- The automation page had no service workers registered. This says nothing about the user’s actual Chrome profile.

**Not verified:** the actual Chrome request, Console, local storage, extensions, cached assets, or service-worker registrations. No user Chrome page was shared, and there was no Chrome DevTools connection available. I cannot truthfully state why that profile differs from VS Code.

A particularly relevant **confirmed mechanism** is browser-specific token storage:

- [`getAccessToken` / `apiRequest`](frontend/src/services/api.ts#L21) reads `portfolio_access` from `localStorage`, and line 45 sends it as `Authorization: Bearer ...` when present.
- The endpoint is public, but Django’s configured `JWTAuthentication` still validates any supplied token before permission evaluation. Access-token lifetime is 30 minutes in [`settings.py`](backend/config/settings.py#L158).
- I tested the same project GET: **without Authorization it returned 200**; with `Authorization: Bearer definitely-invalid` it returned **401 `application/json`**, body:
  `{"detail":"Given token not valid for any token type","code":"token_not_valid","messages":[{"token_class":"AccessToken","token_type":"access","message":"Token is invalid"}]}`
- A stale/expired `portfolio_access` value in Chrome but not the integrated browser could therefore produce this class of failure. **Whether Chrome actually has such a token is unverified.** The automation profile had no stored access token.

The automation run also captured the expected API 404 for an unknown slug. The browser’s generic “resource failed with 404” console message came from that deliberate unknown-project check, not from QuantEdge.

## H. Confirmed root causes

- **No Chrome-specific root cause is confirmed** without the failing Chrome request and storage state.
- The Django project exists, is published, and returns a valid JSON 200 response. The six records and all six detail endpoints were verified.
- The current Vite proxy path works in automation. The browser-visible request is same-origin `/api/...`; local API access does not require CORS.
- **Confirmed profile-dependent failure mechanism:** an invalid or expired stored bearer token turns the otherwise-public detail GET into HTTP 401. The page handles that non-404 status by showing the error state. This is a strong candidate for the Chrome/VS Code difference, but is not confirmed as Chrome’s actual trigger.
- Empty case-study fields and missing images are **not** the cause: seeds and visual fallbacks cover them.

## I. Unverified possibilities

- Chrome has an expired or malformed `portfolio_access` value.
- Chrome is using an old bundle, another Vite process, or a different `VITE_API_BASE_URL`. Current automation uses `/api`; Chrome’s actual request URL and loaded JavaScript were not accessible.
- Chrome extensions, cache, proxy settings, site data, or service-worker state interfere. No service-worker registration exists in source, but Chrome’s profile could not be inspected.
- A Chrome-specific Console/runtime error exists outside the captured automation context.

The current source’s alert adds an HTTP status or request error detail. If Chrome literally shows only an older, shorter version of the alert, that would be evidence to check whether it loaded the current bundle—but the quoted text alone does not establish that.

## J. Exact files and functions that may need fixing

No files were modified for this audit.

If Chrome evidence confirms the token path, relevant code is [`getAccessToken` / `apiRequest`](frontend/src/services/api.ts#L21) and the project request/catch in [`ProjectDetailScreen`](frontend/src/features/projects/ProjectDetailScreen.tsx#L41). Backend behavior is configured in [`settings.py`](backend/config/settings.py#L158) and applied by [`ProjectViewSet`](backend/portfolio/views.py#L10).

If the request URL is wrong or bypasses the proxy, inspect [`apiBaseUrl`](frontend/src/services/api.ts#L1), the Vite [`server.proxy`](frontend/vite.config.ts#L10), frontend environment files, and the launcher [`portfolio-server-window.ps1`](portfolio-server-window.ps1#L18).

## K. Recommended debugging sequence

1. In actual Chrome, open DevTools → **Network**, enable **Preserve log** and **Disable cache**, then hard-reload the case-study URL.
2. Filter for `projects/quantedge-ai`. The expected current request is `GET http://localhost:5173/api/projects/quantedge-ai/`, status 200 and `application/json`.
3. Check **Request Headers** for `Authorization`. Do not share the token. Check whether `portfolio_access` exists in Chrome Application → Local Storage for `http://localhost:5173`. Since the detail endpoint is public, clearing that key locally is a useful diagnostic comparison; record the before/after status.
4. If the request is **401**, capture its JSON body and compare with/without the stored token. If **blocked/CORS**, record the exact URL and any OPTIONS request. If **200 with valid JSON** but the page still errors, capture the Console stack and response body; then the failure is after transport, not Django reachability.
5. If Chrome requests `127.0.0.1:8000` rather than the expected same-origin `/api`, inspect the loaded frontend bundle/API environment and verify which Vite process owns port 5173.
6. Only after capturing evidence, compare Chrome with the VS Code browser. Then test a clean/incognito profile with extensions disabled and inspect Application → Service Workers/Cache Storage. Don’t clear data before recording the current state.

## L. Evidence required from actual Chrome

Please capture:

- The full Console error and stack trace.
- Network details for the project request: **Request URL, method, status, initiator, response `Content-Type`, response body**, and relevant request/response headers.
- Whether `Authorization` is present (redact its value), plus the OPTIONS/preflight request and CORS headers if one occurs.
- The page’s exact URL/origin and whether `portfolio_access` exists in Chrome Local Storage—**do not share the token value**.
- Chrome’s Application → Service Workers/Cache Storage status and whether extensions are enabled for that profile.
- If possible, the same request’s details from the working VS Code browser for comparison.

**Runtime checks completed:** direct homepage and all six project routes, refresh, back/forward, direct navigation, proxied API requests, unknown slug, Django API response, and invalid-token behavior. The frontend and database were not modified in this audit.
