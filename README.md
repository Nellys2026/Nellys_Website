# Nellys Tech Pvt. Ltd. — Corporate Website

Static multi-page corporate website for **Nellys Tech Pvt. Ltd.** (Kowdiar, Thiruvananthapuram, Kerala), showcasing Digital Branding (Services 01–10) and 360° IT & Business Solutions (Services 11–20).

## Pages (Clean Extensionless URLs)
- `/` (`index.html`) — Homepage (includes dynamic Client Testimonials; Projects & Case Studies section ready in `data/projects.json`, currently commented out)
- `/about-us/` (`about-us/index.html`) — Company overview, mission, and Six Promises
- `/services/` (`services/index.html`) — Full 20-service catalog (`#branding` and `#tech`)
- `/team/` (`team/index.html`) — Unified divisions and leadership/team members
- `/careers/` (`careers/index.html`) — Dynamic open roles board, department filters, and application modal
- `/contact/` (`contact/index.html`) — Contact details & inquiry form
- `/admin/` (`admin/index.html`) — Website Manager (internal admin console)
- `/privacy/` (`privacy/index.html`) — Privacy Policy
- `/terms/` (`terms/index.html`) — Terms of Service

Legacy `/pages/*.html` URLs are 301-redirected in [`_redirects`](_redirects).

## Content Management (Pages CMS)
Dynamic sections are stored as JSON in `data/` and rendered client-side by `js/global.js`, allowing non-technical staff to edit content via **Pages CMS** ([`.pages.yml`](.pages.yml)):
- [`data/jobs.json`](data/jobs.json) — Job openings (`/careers/`)
- [`data/divisions.json`](data/divisions.json) & [`data/team.json`](data/team.json) — Divisions & team members (`/team/`)
- [`data/projects.json`](data/projects.json) — Projects & case studies (`/`)
- [`data/testimonials.json`](data/testimonials.json) — Client testimonials (`/`)

See [`docs/CONTENT.md`](docs/CONTENT.md) for the setup and staff editing guide.

## Documentation
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Tech stack, routing, and security hardening
- [`docs/DESIGN.md`](docs/DESIGN.md) — Color tokens, typography, and component rules
- [`docs/CONTENT.md`](docs/CONTENT.md) — Pages CMS setup and staff editing guide
- [`docs/PRD.md`](docs/PRD.md) — Client Portal product requirements
- [`docs/API.md`](docs/API.md) — Planned `v1` API contract (future Client Portal reference)
- [`docs/DATABASE.md`](docs/DATABASE.md) — PostgreSQL schema & RLS specification
- [`docs/CHANGELOG.md`](docs/CHANGELOG.md) — Summary of all changes on this branch

## Local Preview (Static Only)
Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Local Backend & Admin Dashboard (Node.js 22+, zero `npm install`)
Run the built-in Node.js + SQLite server to enable live `/admin/`, form submissions, and real-time `data/*.json` editing:

```bash
node server/server.js
```

- **Website:** `http://127.0.0.1:8000/`
- **Admin Dashboard:** `http://127.0.0.1:8000/admin/` (shows a one-time setup screen to create your first admin account)

## Live Hosting on Hostinger (PHP + SQLite, zero MySQL config)
When uploaded to Hostinger (`public_html/`), [`.htaccess`](.htaccess) automatically routes `/api/v1/*` requests to [`api/index.php`](api/index.php) (using PHP's built-in SQLite PDO), so `/admin/` and form submissions work live without MySQL credentials or Node.js.

