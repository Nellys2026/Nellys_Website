# Database Schema & Data Isolation Specification

> **Status**: Design Specification (Future Client Portal & Backend Persistence)  
> **Target Engine**: PostgreSQL 15+  
> **Canonical Domain**: `https://nellystech.in` | Contact: `contact@nellystech.in`

---

## 1. Design Principles

1. **Tenant & User Isolation First**: Every client-portal entity (`users`, `projects`, `tickets`) is explicitly scoped to an `organizations` record via `org_id` and/or an owning `user_id` (`created_by`) to prevent Insecure Direct Object Reference (IDOR) vulnerabilities.
2. **Normalized Relational Integrity**: Surrogate `UUID` primary keys (`gen_random_uuid()`), strict `FOREIGN KEY` constraints with explicit `ON DELETE` behaviors, and `CHECK` constraints for domain enums and canonical service codes (`01`–`20`).
3. **Cross-Tenant Consistency**: Composite foreign keys (e.g., `(project_id, org_id)`) guarantee that a ticket cannot reference a project belonging to a different organization.
4. **Least-Privilege & Defense in Depth**: Application queries must always filter by authenticated session claims (`auth.org_id`, `auth.user_id`, `auth.role`), reinforced by PostgreSQL Row-Level Security (RLS) policies.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    organizations ||--o{ users : "employs / owns"
    organizations ||--o{ projects : "owns"
    organizations ||--o{ tickets : "owns"
    organizations ||--o{ inquiries : "converted_from"

    users ||--o{ projects : "leads"
    users ||--o{ tickets : "creates (created_by)"
    users ||--o{ tickets : "assigned_to"
    users ||--o{ inquiries : "triages (assigned_to)"
    users ||--o{ career_applications : "reviews (reviewed_by)"

    projects ||--o{ tickets : "scopes (optional)"

    organizations {
        uuid id PK
        text name
        text slug UK
        text domain
        text primary_contact_email
        text status
        timestamptz created_at
        timestamptz updated_at
    }

    users {
        uuid id PK
        uuid org_id FK
        text email UK
        text full_name
        text role
        text password_hash
        boolean is_active
        timestamptz last_login_at
        timestamptz created_at
        timestamptz updated_at
    }

    projects {
        uuid id PK
        uuid org_id FK
        uuid lead_user_id FK
        text name
        text service_category
        char_2 service_code
        text status
        date start_date
        date target_end_date
        timestamptz created_at
        timestamptz updated_at
    }

    tickets {
        uuid id PK
        uuid org_id FK
        uuid project_id FK
        uuid created_by FK
        uuid assigned_to FK
        text subject
        text description
        text priority
        text status
        timestamptz resolved_at
        timestamptz created_at
        timestamptz updated_at
    }

    inquiries {
        uuid id PK
        text full_name
        text email
        text company_name
        text phone
        char_2 service_code
        text subject
        text message
        text source_page
        text status
        uuid converted_org_id FK
        uuid assigned_to FK
        timestamptz created_at
        timestamptz updated_at
    }

    career_applications {
        uuid id PK
        text full_name
        text email
        text phone
        text role_title
        text department
        text portfolio_url
        text resume_storage_key
        text cover_note
        text status
        uuid reviewed_by FK
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## 3. PostgreSQL Schema (DDL)

### 3.1 Extensions & Shared Timestamp Trigger

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### 3.2 `organizations`

Represents client companies and the internal Nellys Tech organization.

```sql
CREATE TABLE organizations (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                  TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 160),
    slug                  TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    domain                TEXT,
    primary_contact_email TEXT NOT NULL CHECK (position('@' IN primary_contact_email) > 1),
    status                TEXT NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'suspended', 'archived')),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

### 3.3 `users`

Stores authenticated portal users and internal Nellys Tech staff. Client roles (`client_owner`, `client_member`) must always belong to an organization (`org_id IS NOT NULL`).

```sql
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id        UUID REFERENCES organizations(id) ON DELETE RESTRICT,
    email         TEXT NOT NULL,
    full_name     TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
    role          TEXT NOT NULL
                  CHECK (role IN ('admin', 'staff', 'client_owner', 'client_member')),
    password_hash TEXT NOT NULL CHECK (char_length(password_hash) >= 60),
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_users_client_requires_org
        CHECK (role IN ('admin', 'staff') OR org_id IS NOT NULL)
);

-- Case-insensitive unique email enforcement
CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));
CREATE INDEX idx_users_org_id ON users (org_id) WHERE org_id IS NOT NULL;
CREATE INDEX idx_users_role_active ON users (role, is_active);

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

### 3.4 `projects`

Client engagements tied to `org_id` and aligned with Nellys Tech's canonical service taxonomy (`01`–`10` Digital Branding, `11`–`20` 360° IT & Business Solutions).

```sql
CREATE TABLE projects (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id           UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
    lead_user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    name             TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 160),
    service_category TEXT NOT NULL
                     CHECK (service_category IN ('digital_branding', 'it_business_solutions')),
    service_code     CHAR(2) NOT NULL
                     CHECK (service_code ~ '^(0[1-9]|1[0-9]|20)$'),
    status           TEXT NOT NULL DEFAULT 'discovery'
                     CHECK (status IN ('discovery', 'in_progress', 'review', 'completed', 'on_hold', 'cancelled')),
    start_date       DATE,
    target_end_date  DATE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_projects_service_alignment CHECK (
        (service_category = 'digital_branding' AND service_code BETWEEN '01' AND '10') OR
        (service_category = 'it_business_solutions' AND service_code BETWEEN '11' AND '20')
    ),
    CONSTRAINT chk_projects_dates CHECK (
        target_end_date IS NULL OR start_date IS NULL OR target_end_date >= start_date
    ),
    -- Supports composite FK from tickets to enforce same-org integrity
    CONSTRAINT uq_projects_id_org UNIQUE (id, org_id)
);

CREATE INDEX idx_projects_org_status ON projects (org_id, status);
CREATE INDEX idx_projects_lead_user ON projects (lead_user_id) WHERE lead_user_id IS NOT NULL;
CREATE INDEX idx_projects_service_code ON projects (service_code);

CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

### 3.5 `tickets`

Support and delivery requests scoped to `org_id` and `created_by`. If `project_id` is supplied, the composite foreign key `(project_id, org_id)` prevents linking a ticket to another organization's project.

```sql
CREATE TABLE tickets (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id      UUID NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
    project_id  UUID,
    created_by  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    subject     TEXT NOT NULL CHECK (char_length(trim(subject)) BETWEEN 3 AND 200),
    description TEXT NOT NULL CHECK (char_length(trim(description)) >= 1),
    priority    TEXT NOT NULL DEFAULT 'medium'
                CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status      TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'in_progress', 'waiting_on_client', 'resolved', 'closed')),
    resolved_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_tickets_project_same_org
        FOREIGN KEY (project_id, org_id) REFERENCES projects(id, org_id) ON DELETE SET NULL
);

CREATE INDEX idx_tickets_org_status_created ON tickets (org_id, status, created_at DESC);
CREATE INDEX idx_tickets_created_by ON tickets (created_by, created_at DESC);
CREATE INDEX idx_tickets_assigned_to ON tickets (assigned_to, status) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_tickets_project_id ON tickets (project_id) WHERE project_id IS NOT NULL;

CREATE TRIGGER trg_tickets_updated_at
    BEFORE UPDATE ON tickets
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

### 3.6 `inquiries`

Public website contact and service-quote submissions prior to client onboarding. Optionally linked to `converted_org_id` once converted into an active client organization.

```sql
CREATE TABLE inquiries (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name        TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
    email            TEXT NOT NULL CHECK (position('@' IN email) > 1),
    company_name     TEXT,
    phone            TEXT,
    service_code     CHAR(2) CHECK (service_code IS NULL OR service_code ~ '^(0[1-9]|1[0-9]|20)$'),
    subject          TEXT NOT NULL CHECK (char_length(trim(subject)) BETWEEN 2 AND 200),
    message          TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
    source_page      TEXT,
    status           TEXT NOT NULL DEFAULT 'new'
                     CHECK (status IN ('new', 'triaged', 'converted', 'spam', 'archived')),
    converted_org_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    assigned_to      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inquiries_status_created ON inquiries (status, created_at DESC);
CREATE INDEX idx_inquiries_email_lower ON inquiries (LOWER(email));
CREATE INDEX idx_inquiries_assigned_to ON inquiries (assigned_to) WHERE assigned_to IS NOT NULL;

CREATE TRIGGER trg_inquiries_updated_at
    BEFORE UPDATE ON inquiries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

### 3.7 `career_applications`

Public website job application submissions. Resumes are stored in private object storage and referenced via `resume_storage_key` (never exposed via unauthenticated public URLs).

```sql
CREATE TABLE career_applications (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name          TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
    email              TEXT NOT NULL CHECK (position('@' IN email) > 1),
    phone              TEXT,
    role_title         TEXT NOT NULL CHECK (char_length(trim(role_title)) BETWEEN 2 AND 120),
    department         TEXT,
    portfolio_url      TEXT CHECK (portfolio_url IS NULL OR portfolio_url ~ '^https?://'),
    resume_storage_key TEXT NOT NULL CHECK (char_length(trim(resume_storage_key)) >= 8),
    cover_note         TEXT,
    status             TEXT NOT NULL DEFAULT 'received'
                       CHECK (status IN ('received', 'screening', 'interview', 'offer', 'rejected', 'withdrawn')),
    reviewed_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_career_apps_status_created ON career_applications (status, created_at DESC);
CREATE INDEX idx_career_apps_role_status ON career_applications (role_title, status);
CREATE INDEX idx_career_apps_email_lower ON career_applications (LOWER(email));

CREATE TRIGGER trg_career_applications_updated_at
    BEFORE UPDATE ON career_applications
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

---

## 4. Row-Level Ownership & Anti-IDOR Rules

### 4.1 Mandatory Application-Layer Rules

1. **Never trust client-supplied ownership fields**: `org_id` and `created_by` must be injected exclusively from the verified server-side session/JWT (`auth.org_id`, `auth.user_id`), never from request bodies, query strings, or URL parameters.
2. **Scoped Lookups by Default**: Every `GET / PUT / PATCH / DELETE` on `/organizations/:id`, `/users/:id`, `/projects/:id`, and `/tickets/:id` must include the tenant/user predicate in the SQL `WHERE` clause (returning `404` or `403` when 0 rows match).
3. **Cross-Resource Validation**: When creating or updating a `ticket` with a `project_id`, verify `project.org_id = auth.org_id` (also enforced at the DB level by `fk_tickets_project_same_org`).
4. **Public Write-Only Endpoints**: `inquiries` and `career_applications` allow unauthenticated `INSERT` only; `SELECT`, `UPDATE`, and `DELETE` are restricted to authenticated `admin` and `staff` roles.
5. **Sensitive Column Exclusion**: `users.password_hash` must never be selected in standard DTOs or serialized in any API response.

### 4.2 Role-Based Access & Ownership Matrix

| Table | `admin` / `staff` | `client_owner` | `client_member` | `anonymous` (Website) |
| :--- | :--- | :--- | :--- | :--- |
| `organizations` | Full CRUD | `SELECT` / `UPDATE` where `id = auth.org_id` | `SELECT` where `id = auth.org_id` | None |
| `users` | Full CRUD (internal/external) | `SELECT` where `org_id = auth.org_id`; `UPDATE` self (`id = auth.user_id`, excluding `role`/`org_id`) | `SELECT` / `UPDATE` self (`id = auth.user_id`, excluding `role`/`org_id`) | None |
| `projects` | Full CRUD | `SELECT` where `org_id = auth.org_id` | `SELECT` where `org_id = auth.org_id` | None |
| `tickets` | Full CRUD | `SELECT` / `INSERT` / `UPDATE` where `org_id = auth.org_id` | `INSERT` with `org_id = auth.org_id AND created_by = auth.user_id`; `SELECT` / `UPDATE` where `org_id = auth.org_id AND created_by = auth.user_id` | None |
| `inquiries` | `SELECT` / `UPDATE` / `DELETE` | None | None | `INSERT` only |
| `career_applications` | `SELECT` / `UPDATE` / `DELETE` | None | None | `INSERT` only |

### 4.3 PostgreSQL Row-Level Security (RLS) Policies

Assuming the backend sets transaction-local session variables per request (`SET LOCAL app.user_id = '...'`, `SET LOCAL app.org_id = '...'`, `SET LOCAL app.role = '...'`):

```sql
ALTER TABLE organizations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE users               ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects            ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets             ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries           ENABLE ROW LEVEL SECURITY;
ALTER TABLE career_applications ENABLE ROW LEVEL SECURITY;

-- Helper: true for internal Nellys Tech operators
CREATE OR REPLACE FUNCTION app_is_staff() RETURNS BOOLEAN AS $$
    SELECT current_setting('app.role', TRUE) IN ('admin', 'staff');
$$ LANGUAGE sql STABLE;

-- Organizations: staff sees all; clients see only their own org
CREATE POLICY org_isolation_select ON organizations
    FOR SELECT USING (
        app_is_staff() OR id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
    );

-- Users: staff sees all; client_owner sees org users; client_member sees self only
CREATE POLICY users_isolation_select ON users
    FOR SELECT USING (
        app_is_staff()
        OR (
            current_setting('app.role', TRUE) = 'client_owner'
            AND org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
        )
        OR id = NULLIF(current_setting('app.user_id', TRUE), '')::UUID
    );

-- Projects: staff sees all; clients see only projects matching their org_id
CREATE POLICY projects_isolation_select ON projects
    FOR SELECT USING (
        app_is_staff() OR org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
    );

-- Tickets: staff sees all; client_owner sees org tickets; client_member sees own tickets
CREATE POLICY tickets_isolation_select ON tickets
    FOR SELECT USING (
        app_is_staff()
        OR (
            current_setting('app.role', TRUE) = 'client_owner'
            AND org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
        )
        OR (
            org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
            AND created_by = NULLIF(current_setting('app.user_id', TRUE), '')::UUID
        )
    );

CREATE POLICY tickets_isolation_insert ON tickets
    FOR INSERT WITH CHECK (
        app_is_staff()
        OR (
            org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
            AND created_by = NULLIF(current_setting('app.user_id', TRUE), '')::UUID
        )
    );

CREATE POLICY tickets_isolation_update ON tickets
    FOR UPDATE USING (
        app_is_staff()
        OR (
            current_setting('app.role', TRUE) = 'client_owner'
            AND org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
        )
        OR (
            org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
            AND created_by = NULLIF(current_setting('app.user_id', TRUE), '')::UUID
        )
    )
    WITH CHECK (
        app_is_staff()
        OR org_id = NULLIF(current_setting('app.org_id', TRUE), '')::UUID
    );

-- Inquiries & Career Applications: staff-only read/update/delete; public insert handled by API role
CREATE POLICY inquiries_staff_all ON inquiries
    FOR ALL USING (app_is_staff());

CREATE POLICY inquiries_public_insert ON inquiries
    FOR INSERT WITH CHECK (TRUE);

CREATE POLICY career_apps_staff_all ON career_applications
    FOR ALL USING (app_is_staff());

CREATE POLICY career_apps_public_insert ON career_applications
    FOR INSERT WITH CHECK (TRUE);
```

---

## 5. Security & Operational Notes

- **Password Hashing**: `users.password_hash` must store Argon2id (preferred) or bcrypt (`cost >= 12`) hashes generated server-side; never store plaintext or reversible secrets.
- **No Fake Auth**: Until a real backend service is provisioned, the static site (`https://nellystech.in`) must not simulate portal login or store credentials in client-side code.
- **PII & Retention**: `inquiries` and `career_applications` contain personal data (`email`, `phone`, `resume_storage_key`) and should be governed by the published [Privacy Policy](../pages/privacy.html) retention schedule.
