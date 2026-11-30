# API Contract Specification (`v1`)

Versioned REST/JSON API contract for **Nellys Technologies** (`https://nellystech.in`, `contact@nellystech.in`) and its frontend adapter [`js/api.js`](../js/api.js).

---

## 1. Overview & Base URL

| Environment | `API_BASE_URL` | Mode |
| --- | --- | --- |
| Static / Preview (Default) | `""` (empty string) | **Demo Mode** (`isDemoMode: true`) — sample read-only portal previews & structured `mailto:contact@nellystech.in` dispatch |
| Production / Staging | `https://api.nellystech.in` (or configured origin) | **Live Mode** (`isDemoMode: false`) — `fetch()` with `credentials: 'include'` |

- **Base Path**: `/api/v1`
- **Protocol**: HTTPS only in production
- **Media Type**: `application/json; charset=utf-8`
- **Timestamps**: ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`)
- **Service Taxonomy**: Canonical codes `01–10` (Digital Branding) and `11–20` (360° IT & Business Solutions) per `pages/services.html`.

---

## 2. Authentication & Session Model

- **Mechanism**: HttpOnly, `Secure`, `SameSite=Lax` session cookie issued by `POST /api/v1/auth/login`.
- **Browser Requests**: All `fetch()` calls MUST include `credentials: 'include'`.
- **No Client Token Storage**: Access tokens or session secrets MUST NOT be stored in `localStorage` or `sessionStorage`.
- **CSRF Protection**: State-changing authenticated endpoints (`POST`, `PATCH`, `DELETE`) verify `Origin`/`Referer` headers and/or a double-submit `X-CSRF-Token` header in production.
- **Demo Mode Honesty**: When `API_BASE_URL` is empty (`''`), `js/api.js` does **not** simulate login with hardcoded passwords or fake session cookies. `auth.login()` and `auth.me()` return explicit Demo Mode error responses (`501` / `401`).

---

## 3. Standard Envelopes & Status Codes

### 3.1 Success Envelope

```json
{
  "ok": true,
  "data": {},
  "meta": {
    "requestId": "req_01JDF8K2M9P3Q",
    "timestamp": "2026-11-30T07:20:08Z"
  }
}
```

For paginated list endpoints, `meta.pagination` is included:

```json
{
  "ok": true,
  "data": [],
  "meta": {
    "requestId": "req_01JDF8K2M9P3Q",
    "timestamp": "2026-11-30T07:20:08Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42,
      "totalPages": 3
    }
  }
}
```

### 3.2 Error Envelope

All `4xx` and `5xx` responses return a consistent error envelope:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more request fields failed validation.",
    "details": [
      {
        "field": "email",
        "reason": "Must be a valid email address."
      }
    ]
  },
  "meta": {
    "requestId": "req_01JDF8K2M9P3Q",
    "timestamp": "2026-11-30T07:20:08Z"
  }
}
```

### 3.3 HTTP Status Codes

| Status | Meaning | Typical Error `code` |
| --- | --- | --- |
| `200 OK` | Request succeeded | — |
| `201 Created` | Resource created | — |
| `400 Bad Request` | Malformed JSON or missing required parameters | `BAD_REQUEST` |
| `401 Unauthorized` | Missing, expired, or invalid session / credentials | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| `403 Forbidden` | Authenticated user lacks permission for resource | `FORBIDDEN` |
| `404 Not Found` | Resource does not exist | `NOT_FOUND` |
| `409 Conflict` | Duplicate or conflicting state | `CONFLICT` |
| `422 Unprocessable Entity` | Schema-valid JSON with field validation errors | `VALIDATION_ERROR` |
| `429 Too Many Requests` | Rate limit exceeded | `RATE_LIMITED` |
| `500 Internal Server Error` | Unexpected server failure | `INTERNAL_ERROR` |
| `501 Not Implemented` | Live auth unavailable in Demo Mode | `DEMO_MODE_AUTH_DISABLED` |
| `503 Service Unavailable` | Upstream or maintenance outage | `SERVICE_UNAVAILABLE` |

---

## 4. Endpoints

### 4.1 Auth

#### `POST /api/v1/auth/login`

Authenticate a client portal user and set an HttpOnly session cookie.

- **Auth Required**: No
- **Request Body**:
  ```json
  {
    "email": "client@example.com",
    "password": "user-provided-password"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "ok": true,
    "data": {
      "user": {
        "id": "usr_01JDF8A9B2",
        "name": "Aarav Mehta",
        "email": "client@example.com",
        "role": "client",
        "organization": "Acme Retail Pvt Ltd"
      }
    },
    "meta": {
      "requestId": "req_01JDF8K2M9P3Q",
      "timestamp": "2026-11-30T07:20:08Z"
    }
  }
  ```
- **Error Responses**: `400 BAD_REQUEST`, `401 INVALID_CREDENTIALS`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`, `501 DEMO_MODE_AUTH_DISABLED` (Demo Mode).

---

#### `POST /api/v1/auth/logout`

Invalidate the current session and clear the HttpOnly session cookie.

- **Auth Required**: Yes (cookie)
- **Request Body**: None (`{}` optional)
- **Response `200 OK`**:
  ```json
  {
    "ok": true,
    "data": {
      "loggedOut": true
    },
    "meta": {
      "requestId": "req_01JDF8K2M9P3R",
      "timestamp": "2026-11-30T07:21:00Z"
    }
  }
  ```
- **Error Responses**: `401 UNAUTHENTICATED`.

---

#### `GET /api/v1/auth/me`

Return the currently authenticated user's profile.

- **Auth Required**: Yes (cookie)
- **Response `200 OK`**:
  ```json
  {
    "ok": true,
    "data": {
      "user": {
        "id": "usr_01JDF8A9B2",
        "name": "Aarav Mehta",
        "email": "client@example.com",
        "role": "client",
        "organization": "Acme Retail Pvt Ltd",
        "createdAt": "2026-09-15T10:00:00Z"
      }
    },
    "meta": {
      "requestId": "req_01JDF8K2M9P3S",
      "timestamp": "2026-11-30T07:21:10Z"
    }
  }
  ```
- **Error Responses**: `401 UNAUTHENTICATED` (or `401 DEMO_MODE_UNAUTHENTICATED` in Demo Mode).

---

### 4.2 Public Submissions

#### `POST /api/v1/inquiries`

Submit a general business, branding (`01–10`), or IT solution (`11–20`) inquiry.

- **Auth Required**: No
- **Demo Mode Fallback**: Constructs a structured `mailto:contact@nellystech.in` URL containing all submitted fields.
- **Request Body**:
  ```json
  {
    "name": "Priya Nair",
    "email": "priya@example.in",
    "company": "Vanguard Logistics",
    "phone": "+91 98765 43210",
    "serviceCategory": "tech",
    "serviceCode": "11",
    "budgetRange": "INR 2L - 5L",
    "message": "Looking to modernize our custom web application and ERP integration.",
    "sourcePage": "/pages/contact.html"
  }
  ```
  - Required fields: `name`, `email`, `message`.
  - `serviceCategory`: `"branding" | "tech" | "both"` (optional).
  - `serviceCode`: `"01"` through `"20"` (optional).
- **Response `201 Created`**:
  ```json
  {
    "ok": true,
    "data": {
      "inquiryId": "inq_01JDF8M4N7P1",
      "status": "received",
      "createdAt": "2026-11-30T07:22:00Z"
    },
    "meta": {
      "requestId": "req_01JDF8M4N7P2",
      "timestamp": "2026-11-30T07:22:00Z"
    }
  }
  ```
- **Error Responses**: `400 BAD_REQUEST`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.

---

#### `POST /api/v1/careers/apply`

Submit a job application from `pages/careers.html`.

- **Auth Required**: No
- **Demo Mode Fallback**: Constructs a structured `mailto:contact@nellystech.in` URL containing the applicant's details.
- **Request Body**:
  ```json
  {
    "fullName": "Rohan Kulkarni",
    "email": "rohan@example.in",
    "phone": "+91 91234 56789",
    "roleSlug": "full-stack-engineer",
    "roleTitle": "Full-Stack Engineer",
    "experienceYears": 4,
    "portfolioUrl": "https://github.com/rohan-dev",
    "resumeUrl": "https://example.in/rohan-cv.pdf",
    "coverNote": "4 years building Node.js and cloud-native web platforms."
  }
  ```
  - Required fields: `fullName`, `email`, `roleTitle`.
- **Response `201 Created`**:
  ```json
  {
    "ok": true,
    "data": {
      "applicationId": "app_01JDF8N9Q2R5",
      "status": "submitted",
      "createdAt": "2026-11-30T07:23:00Z"
    },
    "meta": {
      "requestId": "req_01JDF8N9Q2R6",
      "timestamp": "2026-11-30T07:23:00Z"
    }
  }
  ```
- **Error Responses**: `400 BAD_REQUEST`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.

---

### 4.3 Client Portal / Dashboard

#### `GET /api/v1/projects`

List projects scoped to the authenticated client organization.

- **Auth Required**: Yes (cookie)
- **Query Parameters**:
  - `status` (optional): `active | completed | on_hold`
  - `category` (optional): `branding | tech`
  - `page` (optional, default `1`): integer >= 1
  - `limit` (optional, default `20`, max `100`): integer
- **Response `200 OK`**:
  ```json
  {
    "ok": true,
    "data": [
      {
        "id": "prj_01JDF7A1B2C3",
        "code": "NT-2026-014",
        "title": "Brand Identity & Performance Marketing Rollout",
        "category": "branding",
        "serviceCodes": ["01", "03", "07"],
        "status": "active",
        "progressPercent": 72,
        "leadName": "Nellys Digital Branding Team",
        "targetLaunchDate": "2026-12-20",
        "updatedAt": "2026-11-29T14:30:00Z"
      }
    ],
    "meta": {
      "requestId": "req_01JDF8P1Q2R3",
      "timestamp": "2026-11-30T07:24:00Z",
      "pagination": {
        "page": 1,
        "limit": 20,
        "total": 1,
        "totalPages": 1
      }
    }
  }
  ```
- **Error Responses**: `401 UNAUTHENTICATED`, `403 FORBIDDEN`.

---

#### `GET /api/v1/tickets`

List support and delivery tickets scoped to the authenticated client organization.

- **Auth Required**: Yes (cookie)
- **Query Parameters**:
  - `projectId` (optional): filter by project ID
  - `status` (optional): `open | in_progress | resolved | closed`
  - `priority` (optional): `low | medium | high | urgent`
  - `page` (optional, default `1`): integer >= 1
  - `limit` (optional, default `20`, max `100`): integer
- **Response `200 OK`**:
  ```json
  {
    "ok": true,
    "data": [
      {
        "id": "tkt_01JDF7X9Y8Z7",
        "ticketNumber": "TKT-1042",
        "projectId": "prj_01JDF7A1B2C3",
        "subject": "Approve final social campaign creative assets",
        "status": "in_progress",
        "priority": "medium",
        "category": "branding_revision",
        "createdBy": "Aarav Mehta",
        "createdAt": "2026-11-28T09:15:00Z",
        "updatedAt": "2026-11-29T16:45:00Z"
      }
    ],
    "meta": {
      "requestId": "req_01JDF8Q4R5S6",
      "timestamp": "2026-11-30T07:24:30Z",
      "pagination": {
        "page": 1,
        "limit": 20,
        "total": 1,
        "totalPages": 1
      }
    }
  }
  ```
- **Error Responses**: `401 UNAUTHENTICATED`, `403 FORBIDDEN`.

---

#### `POST /api/v1/tickets`

Create a new support or delivery ticket for an active project.

- **Auth Required**: Yes (cookie)
- **Demo Mode Fallback**: Builds a structured `mailto:contact@nellystech.in` URL when no backend is configured.
- **Request Body**:
  ```json
  {
    "projectId": "prj_01JDF7A1B2C3",
    "subject": "Update staging DNS record for preview subdomain",
    "description": "Please point preview.acme.example to the new staging ingress.",
    "priority": "high",
    "category": "infrastructure"
  }
  ```
  - Required fields: `projectId`, `subject`, `description`.
  - `priority`: `"low" | "medium" | "high" | "urgent"` (default `"medium"`).
  - `category`: `"bug" | "feature" | "branding_revision" | "infrastructure" | "billing"`.
- **Response `201 Created`**:
  ```json
  {
    "ok": true,
    "data": {
      "id": "tkt_01JDF8R7S8T9",
      "ticketNumber": "TKT-1045",
      "projectId": "prj_01JDF7A1B2C3",
      "subject": "Update staging DNS record for preview subdomain",
      "status": "open",
      "priority": "high",
      "category": "infrastructure",
      "createdBy": "Aarav Mehta",
      "createdAt": "2026-11-30T07:25:00Z",
      "updatedAt": "2026-11-30T07:25:00Z"
    },
    "meta": {
      "requestId": "req_01JDF8R7S8T0",
      "timestamp": "2026-11-30T07:25:00Z"
    }
  }
  ```
- **Error Responses**: `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

---

## 5. Frontend Adapter (`js/api.js`)

[`js/api.js`](../js/api.js) exposes `window.NellysAPI`:

```js
window.NellysAPI = {
  API_BASE_URL,   // '' by default (Demo Mode) or configured origin
  isDemoMode,     // boolean
  ApiError,       // normalized error class
  buildMailtoUrl, // (subject, fieldsObject) => 'mailto:contact@nellystech.in?...'
  auth: {
    login,        // ({ email, password })
    logout,       // ()
    me            // ()
  },
  inquiries: {
    submit        // (payload)
  },
  careers: {
    apply         // (payload)
  },
  projects: {
    list          // (filters?)
  },
  tickets: {
    list,         // (filters?)
    create        // (payload)
  }
};
```
