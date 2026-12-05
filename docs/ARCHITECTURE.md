# Architecture Overview

## Stack
- **Markup**: Semantic HTML5 using folder-based clean URLs (`index.html` + `<slug>/index.html` for `/about-us/`, `/services/`, `/careers/`, `/contact/`, `/admin/`, `/privacy/`, `/terms/`), with legacy `/pages/*.html` 301-redirected via [`_redirects`](../_redirects) and [`.htaccess`](../.htaccess).
- **Styling**: Tailwind CSS (`tailwind.cdn.js` local bundle) + [`css/global.css`](../css/global.css) CSS custom properties (`[data-theme="dark" | "light"]`).
- **Interactivity & Data Rendering**: Vanilla ES6 in [`js/global.js`](../js/global.js) (theme persistence, mobile drawer, modals, service/career filters, hero carousel, `mailto:` form dispatch, and safe DOM rendering for `data/*.json`).
- **Content Layer**: JSON data files in `data/` (`jobs.json`, `divisions.json`, `team.json`, `projects.json`, `testimonials.json`) managed via **Pages CMS** ([`.pages.yml`](../.pages.yml)).

## Design System & Theme Initialization
- Dark theme default (`#090D16` page, `#111827` surface) with Light theme (`#EEF2FF` page, `#FFFFFF` card) persisted in `localStorage` (`nellys_theme`).
- An early inline `<script>` in `<head>` (before `css/global.css`) applies the saved `data-theme` before first paint to prevent a dark-to-light flash during page navigation.
- All pages share a unified sticky header, mobile drawer, inquiry modal, and corporate footer with legal links (`privacy/`, `terms/`).

## Security & Caching
- [`_headers`](../_headers) enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Cache-Control: no-cache` on `/data/*`.
- Dynamic CMS rendering uses `document.createElement` and `textContent` (no `innerHTML`), escapes `<` as `\u003c` in JSON-LD, sanitizes URLs via `safeCmsUrl()`, and verifies the FontAwesome 6.4.0 CDN stylesheet with a `sha512` Subresource Integrity (`integrity`) hash.
