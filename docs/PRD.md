# Product Requirements Document (PRD): Nellys Tech Client Portal

## 1. Problem & Value Proposition
Clients engaging Nellys Tech across **Digital Branding (01–10)** and **360° IT & Business Solutions (11–20)** need one unified place to track active projects, review service deliverables, and raise support tickets without chasing scattered emails.

## 2. Target Users & Roles
- **Client Member (`client_member`)**: Views their organization's projects and creates/tracks support tickets.
- **Client Admin (`client_admin`)**: Same as member plus organization-level oversight.
- **Nellys Staff / Admin (`staff` / `admin`)**: Manages assigned projects and resolves client tickets.
- **Public Visitor (Pre-Backend Demo Mode)**: Explores the interactive Client Portal UI using clearly labeled sample data via `window.NellysAPI` (`isDemoMode: true`).

## 3. Core Screens & User Journeys
1. **Overview**:
   - Displays honest environment banner (`Demo Mode — Sample Data` when `API_BASE_URL === ''`; `Live Connected` when backed by `/api/v1`).
   - Summary KPIs derived directly from loaded `projects` and `tickets` arrays (Active Projects, Open Tickets, Resolved Tickets, Portal Mode).
2. **Projects**:
   - Filterable list/grid of client projects (`All`, `Digital Branding`, `IT & Business`) showing service code (`01–20`), status, and target date.
3. **Support Tickets**:
   - Filterable ticket table (`All`, `Open`, `In Progress`, `Resolved`) with priority badges.
   - "New Ticket" modal/form calling `window.NellysAPI.tickets.create()` (dispatches `mailto:` in Demo Mode, `POST /api/v1/tickets` in Live Mode).
4. **API & Connection Status**:
   - Shows current `NellysAPI.API_BASE_URL` state and session status (`auth.me()`), without fake passwords or unverified compliance badges.

## 4. Required UI States
- **Loading**: Skeleton/status indicator while `NellysAPI` resolves.
- **Empty**: Clear message and action button when filters return 0 items.
- **Error**: Actionable alert banner using `ApiError.message` if a live request fails.

## 5. Non-Functional & Security Guardrails
- Zero hardcoded passwords, fake `setTimeout` auth, or unverified ISO/SOC2/telemetry claims.
- Zero `innerHTML` interpolation of dynamic/API strings (DOM built via `textContent`).
- Full dark/light theme parity (`css/global.css`), keyboard accessibility, and mobile responsiveness.
