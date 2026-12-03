# Changelog (`visual-redesign` Branch)

Summary of all changes implemented on top of `c4a6481` (uncommitted, ready for review before committing/pushing).

## 1. Clean Extensionless URLs
- Migrated all subpages from `pages/*.html` to folder-based clean URLs:
  - `/about-us/` (`about-us/index.html`)
  - `/services/` (`services/index.html`)
  - `/team/` (`team/index.html`, formerly `pages/leadership.html`)
  - `/careers/` (`careers/index.html`)
  - `/contact/` (`contact/index.html`)
  - `/dashboard/` (`dashboard/index.html`)
  - `/privacy/` (`privacy/index.html`)
  - `/terms/` (`terms/index.html`)
- Added [`_redirects`](../_redirects) with `301` redirects from `/pages/*.html` to the new clean URLs.
- Updated all internal links, `<link rel="canonical">`, `og:url`, [`404.html`](../404.html), [`sitemap.xml`](../sitemap.xml), and `setActiveNavLink()` in [`js/global.js`](../js/global.js).

## 2. Data-Driven Content & Pages CMS
- Added [`data/jobs.json`](../data/jobs.json) and wired `initJobsBoard()` in [`js/global.js`](../js/global.js) to dynamically render [`careers/index.html`](../careers/index.html) job cards, department counts, the Active Openings stat, and `JobPosting` JSON-LD (automatically hiding drafts, `Closed` roles, and past-closing-date roles).
- Added [`data/divisions.json`](../data/divisions.json) and [`data/team.json`](../data/team.json), wired to [`team/index.html`](../team/index.html) (`initDivisionsBoard()`, `initTeamBoard()`).
- Added [`data/projects.json`](../data/projects.json) and [`data/testimonials.json`](../data/testimonials.json), wired to [`index.html`](../index.html) (`initProjectsBoard()`, `initTestimonialsBoard()`).
  - `#projects-section` in [`index.html`](../index.html) is currently commented out for now.
  - `#testimonials-section` only renders entries where both `published` and `permission_confirmed` are `true`.
  - Sample preview entries (`[Sample]` / `(Sample)`) are currently in `projects.json`, `team.json`, and `testimonials.json` for local review—replace or clear before going live.
- Added [`.pages.yml`](../.pages.yml) (including `assets/uploads/` media uploads) and [`docs/CONTENT.md`](CONTENT.md) for non-technical staff editing via Pages CMS.
- Added `/data/*` `Cache-Control: no-cache` in [`_headers`](../_headers).

## 3. UI Polish & Theme Flash Fix
- **Favicon:** Updated [`favicon.svg`](../favicon.svg) `viewBox` to `16.96 0.57 66.82 66.82` so the NT mark renders edge-to-edge in browser tabs.
- **Zero-Flash Light Mode:** Added an early inline `<script>` in `<head>` (before `css/global.css`) across all 10 HTML pages (`index.html`, `404.html`, and all `*/index.html` subpages) to apply `nellys_theme` from `localStorage` before first paint.
- **Homepage Header & Hero (prior local edits preserved):** Updated the header CTA to `Get Started` (`contact/`) and the hero headline to *"Empowering Your Business with intelligent tech ecosystems."*

## 4. Security Hardening
- Added `sha512` Subresource Integrity (`integrity`) to the FontAwesome 6.4.0 CDN `<link>` across all 9 main HTML pages.
- Escaped `<` as `\u003c` in dynamic JSON-LD (`initJobsBoard()`) and enforced `safeCmsUrl()` + `textContent`-only DOM rendering in [`js/global.js`](../js/global.js).
