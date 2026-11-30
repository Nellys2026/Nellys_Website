# AGENTS.md — Repository Guardrails

1. **Canonical Contact & Domain**:
   - Email: `contact@nellystech.in` (clickable `mailto:`)
   - Website: `https://nellystech.in`
   - Do not reintroduce `@gmail.com` or `.com` contradictions.
2. **Canonical Service Taxonomy (01–20)**:
   - `01–10`: Digital Branding (`pages/services.html#branding`)
   - `11–20`: 360° IT & Business Solutions (`pages/services.html#tech`)
3. **Trust & Security Rules**:
   - Never add fake authentication, hardcoded passwords, or unverified compliance/telemetry claims.
   - Never intercept `<form>` submissions with a fake success toast that discards user input.
   - Keep `pages/privacy.html` and `pages/terms.html` linked in every page footer (never `href="#"`).
4. **Shared Assets**:
   - Use `js/global.js` and `css/global.css` across all pages; do not duplicate theme or carousel scripts.
