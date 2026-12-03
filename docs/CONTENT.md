# Content Editing Guide (Pages CMS)

> How non-technical staff can add, edit, pause, or close website items (starting with **Job Openings**) in real time without touching HTML or code.

---

## 1. How It Works

1. Content lives in plain JSON files under `data/` (for example, [`data/jobs.json`](../data/jobs.json)).
2. The website reads those files in the browser (`js/global.js`) and renders the cards, counts, and filters automatically.
3. **Pages CMS** ([pagescms.org](https://pagescms.org)) reads [`.pages.yml`](../.pages.yml) from this repository and presents a clean form-based editing screen.
4. When a staff member clicks **Save**, Pages CMS commits the updated JSON to GitHub, and your static host (Cloudflare Pages / Netlify / GitHub Pages) publishes the live site automatically.

---

## 2. One-Time Setup for the Site Owner

1. Go to [app.pagescms.org](https://app.pagescms.org) and sign in with the GitHub account that has write access to `Nellys2026/Nellys_Website`.
2. Install the **Pages CMS** GitHub App on the `Nellys2026/Nellys_Website` repository and select the active branch (e.g. `main`).
3. Open **Collaborators** in the project dashboard and invite HR / marketing staff by email.
   - Invited collaborators **do not need a GitHub account** — they sign in with an email link or Google Sign-In.
   - Collaborators can only edit the collections and files exposed in `.pages.yml`.

---

## 3. Adding or Editing a Job Opening (For Staff)

1. Open **Pages CMS** and select **Job openings** in the sidebar.
2. Click **Add an item** (or click an existing job to edit it).
3. Fill in the form fields:
   - **Job title** *(required)*: e.g. `Senior Full-Stack Software Engineer`
   - **Reference code**: e.g. `REQ-ENG-04` (optional)
   - **Department** *(required)*: Choose one of the 4 departments (`Engineering & Cloud`, `Brand & Creative Studio`, `Digital Growth & SEO`, `Cybersecurity & Support`). This sets the badge color and filter tab automatically.
   - **Employment type**: `Full-Time`, `Part-Time`, `Contract`, or `Internship`.
   - **Location**: Defaults to `Kowdiar, Thiruvananthapuram (Hybrid)`.
   - **Experience required**: e.g. `2–4+ Years` or `Freshers welcome`.
   - **Short description** *(required)*: 2–3 plain-text sentences (max 400 characters).
   - **Key skills**: Add one skill tag per row (e.g. `React / Next.js`).
   - **Hiring status**:
     - `Accepting Applications` or `Actively Interviewing` → visible on the site.
     - `Closed` → hidden from the site without deleting the record.
   - **Date posted**: Required only if you want the role to emit Google `JobPosting` structured data.
   - **Closing date**: Optional; after this date passes, the role automatically disappears from the live page.
   - **Show on website**: Toggle off to save as a draft.
4. Click **Save**. The "Active Openings" counter and department filter counts on `careers/` update automatically once the site redeploys.

---

## 4. Managing Projects, Team & Testimonials

The same Pages CMS sidebar also manages:

- **Projects & Case Studies** ([`data/projects.json`](../data/projects.json)): Rendered in `#projects-section` on the home page (`index.html`). The section stays hidden automatically when no projects are published, and appears as soon as you add and publish your first project.
- **Team Divisions** ([`data/divisions.json`](../data/divisions.json)) & **Team & Leadership Members** ([`data/team.json`](../data/team.json)): Rendered on [`team/index.html`](../team/index.html). The individual team members section stays hidden until you add at least one published member.
- **Client Testimonials** ([`data/testimonials.json`](../data/testimonials.json)): Rendered in `#testimonials-section` on the home page (`index.html`). Only quotes with **both** `Show on website` and `Written client permission confirmed` switched on will appear.
- **Uploaded Images**: Photos and project covers uploaded in Pages CMS are stored in `assets/uploads/`.
