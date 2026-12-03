# Nellys Technologies — Design System (`docs/DESIGN.md`)

> Canonical visual specification for `nellystech.in`. All theme tokens live in [`css/global.css`](../css/global.css) and are switched via `[data-theme="dark" | "light"]` on `<html>`, persisted in `localStorage` under `nellys_theme` by [`js/global.js`](../js/global.js).

---

## 1. Theme Modes & Default

- **Default Mode**: Dark (`data-theme="dark"` on `<html>` across `index.html` and all `*/index.html` subpages).
- **Light Mode**: Soft Indigo Mist (`:root` / `data-theme="light"`).
- **Theme Switching**: Driven exclusively by the `[data-theme]` attribute on `<html>` (and Tailwind `darkMode: ['selector', '[data-theme="dark"]']`).

---

## 2. Canonical Color Palette & CSS Custom Properties

### Surface & Background Hierarchy

| Token | Light Mode (`:root`) | Dark Mode (`[data-theme="dark"]`) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-page` | `#EEF2FF` | `#090D16` | Primary page canvas (`body`, `section`) |
| `--bg-surface` | `#F8FAFF` | `#111827` | Alternating elevated sections (`.section-surface`) |
| `--bg-surface-2` | `#E0E7FF` | `#1E293B` | Highlight boxes, `.stat-box`, secondary pills |
| `--bg-card` | `#FFFFFF` | `#111827` | Cards, `.glass-panel`, `.glass-panel-accent` |
| `--bg-header` | `rgba(224, 231, 255, 0.96)` | `rgba(9, 13, 22, 0.95)` | Sticky header with `backdrop-filter: blur(12px)` |
| `--bg-footer` | `#E0E7FF` | `#030712` | Global 3-column footer |
| `--modal-bg` | `#FFFFFF` | `#111827` | Modal dialog surfaces (`.modal-card`) |
| `--drawer-bg` | `#EEF2FF` | `#111827` | Mobile navigation drawer (`#mobile-drawer`) |

### Typography & Foreground Tokens

| Token | Light Mode (`:root`) | Dark Mode (`[data-theme="dark"]`) | Usage |
| :--- | :--- | :--- | :--- |
| `--text-primary` | `#0F172A` | `#F1F5F9` | Headings (`h1`–`h6`), `strong`, primary labels |
| `--text-secondary` | `#334155` | `#CBD5E1` | Body copy (`p`, `li`, `label`, `span`, `a`) |
| `--text-muted` | `#475569` | `#94A3B8` | Captions, metadata, muted utility text (WCAG AA compliant) |
| `--text-inverse` | `#EEF2FF` | `#0F172A` | Inverse text on contrasting fills |

### Brand Accents & Semantic Colors

| Token | Light Mode (`:root`) | Dark Mode (`[data-theme="dark"]`) | Usage |
| :--- | :--- | :--- | :--- |
| `--accent` | `#4F46E5` | `#38BDF8` | Primary brand accent (links, active nav, gradients) |
| `--accent-hover` | `#4338CA` | `#7DD3FC` | Interactive hover state |
| `--accent-indigo` | `#6366F1` | `#818CF8` | Secondary brand indigo |
| `--accent-emerald` | `#059669` | `#34D399` | Positive / operational status |
| `--accent-amber` | `#D97706` | `#FBBF24` | Highlight / warning accent |

### Borders, Inputs, Announcement Bar & Chrome

| Token | Light Mode (`:root`) | Dark Mode (`[data-theme="dark"]`) | Usage |
| :--- | :--- | :--- | :--- |
| `--border-color` | `#C7D2FE` | `#1E293B` | Card, section, and divider borders |
| `--border-header` | `#C7D2FE` | `rgba(255, 255, 255, 0.08)` | Header bottom border |
| `--header-shadow` | `0 2px 14px rgba(79, 70, 229, 0.08)` | `0 2px 20px rgba(0, 0, 0, 0.5)` | Header elevation shadow |
| `--card-shadow` | `0 4px 20px rgba(79, 70, 229, 0.06)` | `0 4px 30px rgba(0, 0, 0, 0.5)` | Card elevation shadow |
| `--input-bg` | `#FFFFFF` | `#1E293B` | Form `input`, `select`, `textarea` background |
| `--input-text` | `#0F172A` | `#F1F5F9` | Form field text |
| `--input-border` | `#C7D2FE` | `#334155` | Form field border |
| `--input-placeholder` | `#64748B` | `#94A3B8` | Form placeholder text |
| `--topbar-bg` | `#E0E7FF` | `#0E172A` | `.top-announcement-bar` background |
| `--topbar-border` | `#C7D2FE` | `rgba(6, 182, 212, 0.2)` | `.top-announcement-bar` border |
| `--topbar-text` | `#3730A3` | `#7DD3FC` | `.top-announcement-bar` text |
| `--topbar-badge-bg` | `#4F46E5` | `#0284C7` | `.top-announcement-badge` background |
| `--topbar-badge-text` | `#FFFFFF` | `#FFFFFF` | `.top-announcement-badge` text |
| `--footer-text` | `#334155` | `#CBD5E1` | Footer body & link text |
| `--footer-heading` | `#0F172A` | `#FFFFFF` | Footer section headings |
| `--footer-border` | `#C7D2FE` | `#1E293B` | Footer top border |
| `--scrollbar-track` | `#EEF2FF` | `#090D16` | Custom scrollbar track |
| `--scrollbar-thumb` | `#C7D2FE` | `#334155` | Custom scrollbar thumb |

---

## 3. Typography

- **Font Stack**: `'Plus Jakarta Sans', 'Inter', sans-serif` (loaded via Google Fonts in `css/global.css`).
- **Rendering**: `-webkit-font-smoothing: antialiased`.
- **Gradient Headings (`.text-gradient`)**:
  - Light mode: `linear-gradient(135deg, var(--accent) 0%, var(--accent-indigo) 60%, #7C3AED 100%)`
  - Dark mode: `linear-gradient(135deg, var(--accent) 0%, var(--accent-indigo) 60%, #C084FC 100%)`
- **Mobile Type Scale (`@media (max-width: 640px)`)**:
  - `h1`: `2.1rem`, `line-height: 1.18`
  - `h2`: `1.7rem`, `line-height: 1.22`
- **Service Card Typography (`.service-card`)**:
  - `h3`: `1.65rem`, weight `800`, tracking `-0.02em`
  - `h4`: `1.05rem`, weight `700`
  - Body `p`: `0.95rem`, `line-height: 1.65`

---

## 4. Surface Hierarchy & Component Rules

1. **Page Canvas (`section`, `body`)**: Uses `--bg-page`.
2. **Alternating Band (`.section-surface`)**: Uses `--bg-surface` to separate adjacent sections cleanly without heavy borders.
3. **Elevated Card (`.glass-panel`, `.glass-panel-accent`)**: Uses `--bg-card`, `1px solid var(--border-color)`, and `--card-shadow`.
4. **Inset / Stat Surface (`.stat-box`)**: Uses `--bg-surface-2` with `1px solid var(--border-color)`.
5. **Photo-Backed Service Cards (`.service-card`)**:
   - Layered stack: `.service-card-bg` (`z-index: 1`) -> `.service-card-overlay` (`z-index: 2`) -> card content.
   - Dark mode uses deep slate scrim (`rgba(7, 10, 19, 0.74–0.94)`) with `#FFFFFF` / `#38BDF8` text.
   - Light mode uses crisp white scrim (`rgba(255, 255, 255, 0.72–0.94)`) with `#0F172A` / `#0284C7` text.
6. **Overlays & Drawers**:
   - `.modal-overlay`: `rgba(15, 23, 42, 0.75)` (dark) / `rgba(15, 23, 42, 0.5)` (light) with `backdrop-filter: blur(8px)`.
   - `.drawer-backdrop`: `rgba(3, 7, 18, 0.7)` with `backdrop-filter: blur(6px)`.
7. **Accessibility & Motion**:
   - Touch targets (`button`, `a[role="button"]`, `.theme-toggle-btn`, `#mobile-menu-btn`, `#close-drawer-btn`) enforce `min-height: 44px; min-width: 44px;` on `< 640px`.
   - `@media (prefers-reduced-motion: reduce)` disables `.split-char` and `.reveal-*` transitions.
