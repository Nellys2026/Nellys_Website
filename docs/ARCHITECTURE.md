# Architecture Overview

## Stack
- **Markup**: Semantic HTML5 (`index.html` + `pages/*.html`)
- **Styling**: Tailwind CSS (`tailwind.cdn.js` local bundle with CDN fallback) + `css/global.css` CSS custom properties (`[data-theme="dark" | "light"]`)
- **Interactivity**: Vanilla ES6 in `js/global.js` (theme persistence, mobile drawer, modals, service/career filters, hero carousel, `mailto:` form dispatch)

## Design System
- Dark theme default (`#090D16` page, `#111827` surface) with Light theme (`#EEF2FF` page, `#FFFFFF` card) persisted in `localStorage` (`nellys_theme`).
- All pages share a unified sticky header, mobile drawer, inquiry modal, and 3-column footer with legal links (`privacy.html`, `terms.html`).
