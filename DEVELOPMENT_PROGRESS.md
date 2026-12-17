# Development Progress

## Phase 2 - Project Foundation
Status: Complete

- React 19, Vite, TypeScript and Tailwind CSS 4 initialized.
- GSAP, Lenis, Framer Motion, React Router and Lucide React configured.
- Reusable layout and motion primitives established.
- ESLint, typecheck and production build verified.

## Phase 3 - Premium Design System
Status: Complete

- Luxury dark design tokens and typography established.
- Responsive navigation and mobile menu implemented.
- Reusable section, button and reveal components implemented.
- Custom cursor, scroll progress and reduced-motion behavior established.

## Public Portfolio
Status: Complete and verified

- Cinematic homepage, responsive navigation, premium project layouts and project detail routes implemented.
- GSAP, ScrollTrigger, Lenis and Framer Motion integrated.
- Custom cursor, scroll progress, loading fallback and reduced-motion behavior included.
- Contact form connected to the Django API.
- Public profile, hero, skills, timeline, resume, section visibility and theme data are loaded from Django.
- Project thumbnails and screenshot fields are connected to detail cards and project pages.
- Navigation supports homepage hash routes from project detail pages.
- CMS-controlled published projects are filtered from public API responses.

## Django Backend
Status: Complete and verified

- Django REST Framework API with SQLite local development and MySQL production configuration.
- JWT login and refresh endpoints.
- Projects, screenshots, skills, timeline entries, resume and profile models.
- Published-content filtering and staff-only mutation permissions.
- Contact message validation and staff-only message management.
- Seed command creates the default portfolio content and an initial administrator.
- Expanded models cover profile, hero, theme, section visibility, complete project content and screenshots.
- Production secrets default to safe DEBUG behavior and require a production secret key.
- Seed command no longer creates a known-password superuser.

## Protected Admin CMS
Status: Complete and live-tested

- `/admin` login and JWT dashboard.
- Project overview statistics.
- Add, edit, publish, feature, reorder and delete project workflows.
- Django admin provides media and additional model management.
- Added Profile, Theme, Sections, Projects, Skills, Timeline, Resume and Messages tabs.
- Project editor covers complete project content, media, publication, featured state and display order.
- Draft/project preview routes include JWT staff preview support.

## Verification
- Frontend ESLint: Passed.
- Frontend TypeScript: Passed.
- Frontend production build: Passed.
- Django system check: Passed.
- Database migrations: Applied.
- Public project API: HTTP 200.
- JWT administrator login: Passed.
- Contact API submission: Passed.
- Vercel SPA routing: Configured.
- Docker Compose MySQL/backend configuration: Added.

## Local Setup
- Create an initial administrator using environment variables:
  `DJANGO_SUPERUSER_USERNAME`, `DJANGO_SUPERUSER_PASSWORD`, `DJANGO_SUPERUSER_EMAIL`
- Seeded content no longer creates a known-password administrator.

## Neon Noir Complete Redesign
Status: Implemented and locally verified

- Replaced the public homepage composition with a cinematic, asymmetric hero, oversized ASLAM typography, a pointer-reactive CSS 3D-inspired object, floating details, availability indicator, CMS-driven rotating role phrases, work/contact CTAs and resume link.
- Applied the requested Neon Noir palette and Space Grotesk display typography; legacy default theme data is migrated only when it matches the known old palette.
- Reworked navigation, project gallery/detail pages, editorial About, skill constellation, education/experience timeline and contact into responsive layouts.
- Added ScrollTrigger reveals, a desktop pinned project rail, touch-scroll rails below desktop width, subtle route transitions, magnetic controls, and reduced-motion behavior.
- Public content continues to load from Django. Missing project media is identified as pending upload rather than represented with fabricated screenshots.
- Extended the CMS with profile interests/SEO/animated phrases; all palette/font/animation options; editable section visibility/order; project SEO, thumbnail/video uploads, screenshot management and media removal.
- Added Django migrations `0005` and `0006` for project SEO/video, profile interests and migration of the recognized legacy theme.
- Upgraded TypeScript from 5.9.3 to 7.1.0-beta using the side-by-side TypeScript 6 API package layout required by `typescript-eslint`.

### Redesign Verification
- `npm ci`: Passed; 191 packages audited, zero vulnerabilities.
- `npx tsc --version`: `Version 7.1.0-beta`.
- Frontend ESLint, TypeScript check and Vite production build: Passed.
- `python manage.py makemigrations --check --dry-run`: Passed; no model changes pending.
- `python manage.py check`: Passed.
- `python manage.py test`: Passed; 7 tests.
- Browser checks: homepage, CareerPilot AI and QuantEdge AI project routes, `/admin` login, `/404`, mobile navigation/hash routing, 390px mobile layout, 1440px desktop layout and reduced-motion styling.
- `frontend/vercel.json` SPA rewrite is present; direct nested project route navigation worked in local browser QA.
- See [REDESIGN_QA_REPORT.md](./REDESIGN_QA_REPORT.md) for the detailed test matrix and limitations.

## Work / Project Showcase Scroll Fix
Status: Fixed and browser-tested

- Root cause: `.home-page` is a flex column. ScrollTrigger disables its default padding-based pin spacing under flex parents, so the following About section flowed into the viewport while Work was still pinned.
- Set explicit `pinSpacing: 'margin'` for the desktop pin. This reserves the horizontal travel distance in the flex layout and releases Work into the normal document flow after the final card.
- ScrollTrigger setup now waits for CMS content and skips pinning when there is no horizontal travel, so initial empty project data cannot be replaced with a different pin geometry during a visitor's first scroll.
- Preserved the desktop vertical-to-horizontal GSAP interaction; tablet/mobile and reduced-motion layouts use native horizontally scrollable rails instead of pinning. The reduced-motion breakpoint also removes an active pin if that preference changes while the page is open.
- Lenis remains a single provider-managed instance synchronized through the GSAP ticker and `ScrollTrigger.update`; it now reconfigures on live reduced-motion changes and removes its ticker callback/listeners and restores GSAP lag smoothing on teardown.

### Scroll QA
- Desktop at 1440px: small wheel deltas advanced monotonically; the pin spacer measured `1686px` with margin spacing. About stayed below the viewport during pinning, then entered after Work unpinned; scrolling continued through the rest of the page to the natural bottom. Small wheel deltas were used as a trackpad-like browser input; physical trackpad hardware was not available.
- Tablet at 820px: no pin spacer; vertical wheel scrolling passed through Work and onward, with no document-width overflow.
- Mobile at 390px: emulated touch swipes advanced vertically through Work into About; a horizontal touch gesture moved the project rail from `scrollLeft 3px` to `358px`. No page-width overflow or pin spacer.
- Reduced-motion desktop: CDP preference emulation removed the active pin, enabled the native horizontal project rail and reduced animation duration to `0.01ms`; switching back restored the desktop pin.
- Validation after the fix: `npm run lint`, `npm run typecheck`, and `npm run build` all passed.

## Work Section Layout and Project Visibility Fix
Status: Implemented and browser-verified

### Root Cause
- The Work section inherited `section-shell` vertical padding (`clamp(6rem, 12vw, 12rem)`), then added a large heading and a `72vh` minimum-height card. Their combined height exceeded the viewport at the desktop and laptop pin sizes.
- The entire Work section was pinned and clipped with `overflow: clip`, so the project title, description and technology tags fell below the visible area while horizontal scrolling continued.

### Changes
- Added a viewport-sized `.work-stage` containing the heading and featured-project rail; ScrollTrigger now pins this stage instead of the full Work section. The existing `pinSpacing: 'margin'`, GSAP cleanup, Lenis integration and desktop pin breakpoint remain unchanged.
- Rebalanced Work-only spacing and responsive card sizing so the heading, full project card and metadata fit together; the unfeatured project list remains in normal flow after the pinned stage.
- Added the visible “Selected Projects” heading and CMS-derived supporting text, plus a featured-project count.
- Removed the project-image clip mask and use `object-fit: contain` so uploaded media is not cropped. Current featured projects have no uploaded thumbnails, so the existing “Project visual pending upload” placeholder remains visible rather than fabricating media.
- Tablet and mobile keep the native horizontal rail; reduced-motion mode also remains unpinned and uses native horizontal scrolling.

### Screenshot and Responsive QA
- Desktop `1440 × 900`: stage `y=0–900`; heading `y=115–179`; card `y=266–878`; all tags end at `y=834`.
- Laptop `1366 × 768`: stage `y=0–768`; card `y=268–748`; all tags end at `y=706`. Playwright screenshots captured at pin start, mid-scroll (second card fully visible while the heading remains fixed), and final-project position.
- At the final-project position, the third card and tags fit fully inside the pinned stage (`y=268–748`, tags end `y=706`); About remained below the viewport (`y=961`). After scrolling onward, the stage released naturally and About entered without overlap or document-width overflow.
- Tablet `820 × 1180`: stage `y=0–1180`; card `y=298–1148`; tags end at `y=1123`; rail is native `overflow-x:auto`; document width matches viewport.
- Mobile `390 × 844`: stage `y=0–844`; heading `y=84–205`; card `y=247–819`; tags end at `y=800`. The native rail reached the final card (`scrollLeft=713`, maximum `716`) with no page-width overflow. Vertical wheel scrolling continued through Work and About.
- Reduced-motion desktop `1440 × 900`: no pin spacer; native horizontal rail; heading/card remain within the viewport.
- Playwright screenshots were captured for the desktop/laptop start, mid-scroll and final-project states, tablet, and mobile first/last cards.

### Validation
- `npm run lint`: Passed.
- `npm run typecheck`: Passed.
- `npm run build`: Passed.

## Live Deployed Project Previews
Status: Implemented and locally verified

- Reused the existing Django `live_url` field; no duplicate deployment URL field was added.
- Added the CMS-managed `preview_mode` (`live`, `image`, `video`) field and migration `0007_project_preview_mode`. The admin editor exposes the mode selector, validates HTTP(S) deployment URLs, and rejects embedded credentials.
- Featured cards render lazy live-site iframes with a browser toolbar, domain, Live indicator, interaction toggle, refresh, fullscreen, external-open and case-study actions. Iframe interaction is disabled until explicitly enabled; requests use a restrictive sandbox and no referrer.
- Added image/video mode rendering and missing-media feedback. A timeout, iframe error, or manual fallback control exposes the real domain and Open Live Project link. Browser security does not reliably reveal cross-origin `X-Frame-Options`/CSP failures, so the UI does not attempt to bypass host restrictions.
- CareerPilot AI and QuantEdge AI currently have no deployment URL or uploaded preview media; their cards show the CMS setup fallback instead of invented previews. BCI-Enabled Home Automation is the only featured project with a live URL.

### Responsive and Browser QA
- Playwright measurements at `1440 × 900`, `1366 × 768`, `820 × 1180`, and `390 × 844`: no document-width overflow; heading, complete final card, tags and actions fit within the Work stage.
- Desktop final-card bounds: `1440 × 900` card `y=266–878`, actions `y=802–834`; `1366 × 768` card `y=268–748`, actions `y=674–706`. Heading remained visible at both sizes.
- Tablet `820 × 1180` and mobile `390 × 844` used the native horizontal rail; the last card was reachable at the rail end (`1283px` and `716px` maximum scroll respectively), with all tags/actions inside the card.
- Captured a desktop Playwright screenshot at the final Work card; the BCI deployment interface rendered in the iframe after its client-side app finished loading. Playwright also confirmed its frame body and styling.
- Verified iframe interaction changes pointer events `none → auto → none`, refresh remounts the iframe, fullscreen enters/exits, external links point to the deployed URL, and the manual fallback shows that same URL with the iframe removed.
- The deployment endpoint returned HTTP 200. Browser navigation can be slow and iframe refreshes intermittently report `ERR_ABORTED`; in those cases the fallback remains available. CareerPilot AI and QuantEdge AI live previews cannot be exercised until deployment URLs are entered.

### Validation
- Frontend `npm run lint`, `npm run typecheck`, and `npm run build`: Passed.
- `npx tsc --version`: `Version 7.1.0-beta` (existing side-by-side TypeScript 6 API package layout; no TypeScript dependency changes in this feature).
- Django `manage.py check`: Passed.
- Django `makemigrations --check --dry-run`: Passed; no pending model changes.
- Django `manage.py test`: Passed; 10 tests.
- Restarted the local `--noreload` Django development server after detecting it was serving stale serializer code; verified the public project API now returns both `preview_mode` and `live_url`.

## Live Previews on Individual Project Pages
Status: Implemented and locally verified

- Added a dedicated Live Application Preview section to project details, reusing the shared preview window and each project's existing Django `live_url` (the API does not expose a separate `live_demo_url` field).
- The detail section is present whenever the project has a valid live URL. Without `?preview=1`, it lazy-loads near the viewport and provides visible Explore/Open actions. With `?preview=1`, it scrolls into view, eagerly loads the iframe, and enables visitor interaction; the static media panel is omitted so it cannot substitute for the live application.
- Projects without a deployment URL show an explicit CMS configuration fallback on `?preview=1`, with no iframe or static/video substitute. Overview and case-study content remain available below.
- Added detail-specific responsive iframe sizing, browser toolbar open-in-new-tab, and validated the external links against the same configured URL. The existing CMS project editor already exposes and validates the `live_url` deployment field; no duplicate URL field or backend change was needed.
- The iframe continues to use the existing sandbox/referrer policy and strips URL query/fragment from the embed source; credential-bearing URLs are rejected. No portfolio authentication token is sent to the embedded site.

### Detail Page QA
- Direct routes tested: `/projects/bci-home-automation`, `/projects/careerpilot-ai`, and `/projects/quantedge-ai`.
- `?preview=1` tested on BCI and CareerPilot: the BCI detail page scrolled to the preview (`section top = 96px` under the fixed navigation), loaded the actual application, and enabled interaction; CareerPilot showed a no-deployment message and no iframe/media substitute. Project detail content remains below the preview.
- Mobile `390 × 844`: BCI preview section and iframe fit without document horizontal overflow; browser toolbar fit within the 334px content width. Auto-scroll aligned the section below navigation.
- Captured a mobile screenshot of the rendered BCI app inside the detail-page iframe.
- Desktop fullscreen enter/exit, toolbar open link, browser refresh and fallback control verified. An intercepted network failure was manually switched to the fallback, which showed the actual host domain/link and removed the iframe. The browser reports some aborted cross-origin requests through `load`, so network interception does not reliably trigger automatic error detection.
- Reduced-motion mode preserved query navigation to the preview and displayed the QuantEdge no-deployment fallback without images, videos, or horizontal overflow.
- **Embedding status:** BCI Home Automation is the only project with a configured deployment URL, and it rendered in the detail-page iframe in browser screenshots. CareerPilot AI and QuantEdge AI have no deployment URLs, so their embed policies cannot yet be tested.
- Browser limitation: `X-Frame-Options`/CSP failures are not consistently distinguishable from a successful cross-origin iframe `load` event. On hosts where the browser does not fire a usable error, the page keeps an explicit blank/blocked warning and the shield fallback/Open Live Project controls; it does not bypass host policy or claim blank content is live.

### Validation
- Frontend `npm run lint`: Passed.
- Frontend `npm run typecheck`: Passed.
- Frontend `npm run build`: Passed.
