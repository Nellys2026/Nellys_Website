/**
 * Nellys Technologies — Frontend API Adapter (v1)
 * Contract: docs/API.md
 *
 * Configuration:
 * - Set `window.NELLYSTECH_API_BASE_URL = 'https://api.nellystech.in'` before
 *   loading this script to enable Live Mode (`fetch()` with `credentials: 'include'`).
 * - When `API_BASE_URL` is `''` (default), operates in honest Demo Mode:
 *   - No fake passwords, fake auth bypasses, or fake compliance claims.
 *   - Public submissions build a structured `mailto:contact@nellystech.in` URL.
 *   - Portal `projects.list` and `tickets.list` return clearly labeled sample data.
 */
(function (global) {
  'use strict';

  const CANONICAL_EMAIL = 'contact@nellystech.in';
  const rawBaseUrl =
    typeof global.NELLYSTECH_API_BASE_URL === 'string'
      ? global.NELLYSTECH_API_BASE_URL.trim()
      : '';
  const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
  const isDemoMode = API_BASE_URL === '';

  class ApiError extends Error {
    /**
     * @param {string} message
     * @param {object} [opts]
     */
    constructor(message, opts = {}) {
      super(message);
      this.name = 'ApiError';
      this.status = typeof opts.status === 'number' ? opts.status : 500;
      this.code = opts.code || 'API_ERROR';
      this.details = Array.isArray(opts.details) ? opts.details : [];
      this.requestId = opts.requestId || null;
      this.isDemoMode = Boolean(opts.isDemoMode);
    }
  }

  /**
   * Build a structured mailto: URL so user input is never discarded in Demo Mode.
   * @param {string} subject
   * @param {Record<string, unknown>} fields
   * @returns {string}
   */
  function buildMailtoUrl(subject, fields) {
    const lines = [];
    if (fields && typeof fields === 'object') {
      Object.keys(fields).forEach((key) => {
        const value = fields[key];
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          lines.push(`${key}: ${String(value).trim()}`);
        }
      });
    }
    const encodedSubject = encodeURIComponent(`[Nellys Tech] ${subject}`);
    const encodedBody = encodeURIComponent(lines.join('\n') || 'Hello Nellys Tech team,');
    return `mailto:${CANONICAL_EMAIL}?subject=${encodedSubject}&body=${encodedBody}`;
  }

  /**
   * Build query string from a plain filter object, omitting empty values.
   * @param {Record<string, unknown>} [params]
   * @returns {string}
   */
  function toQueryString(params) {
    if (!params || typeof params !== 'object') return '';
    const search = new URLSearchParams();
    Object.keys(params).forEach((key) => {
      const value = params[key];
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        search.set(key, String(value).trim());
      }
    });
    const qs = search.toString();
    return qs ? `?${qs}` : '';
  }

  /**
   * Execute a live JSON HTTP request with `credentials: 'include'`.
   * @param {string} path
   * @param {RequestInit} [options]
   * @returns {Promise<any>}
   */
  async function request(path, options = {}) {
    const url = `${API_BASE_URL}${path}`;
    const headers = Object.assign(
      {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      options.headers || {}
    );

    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include'
      });
    } catch (networkErr) {
      throw new ApiError('Unable to reach the Nellys Technologies API.', {
        status: 0,
        code: 'NETWORK_ERROR',
        details: [{ reason: networkErr && networkErr.message ? networkErr.message : 'Network failure' }],
        isDemoMode: false
      });
    }

    const contentType = response.headers.get('content-type') || '';
    let payload = null;
    if (contentType.includes('application/json')) {
      try {
        payload = await response.json();
      } catch (_parseErr) {
        payload = null;
      }
    }

    if (!response.ok || (payload && payload.ok === false)) {
      const errObj = payload && payload.error ? payload.error : {};
      const metaObj = payload && payload.meta ? payload.meta : {};
      throw new ApiError(
        errObj.message || `Request failed with HTTP ${response.status}`,
        {
          status: response.status,
          code: errObj.code || `HTTP_${response.status}`,
          details: errObj.details,
          requestId: metaObj.requestId || null,
          isDemoMode: false
        }
      );
    }

    return payload;
  }

  /**
   * Validate required non-empty string fields and throw ApiError(422) on failure.
   * @param {Record<string, unknown>} data
   * @param {string[]} requiredFields
   */
  function assertRequired(data, requiredFields) {
    const details = [];
    const source = data && typeof data === 'object' ? data : {};
    requiredFields.forEach((field) => {
      const val = source[field];
      if (val === undefined || val === null || String(val).trim() === '') {
        details.push({ field, reason: `${field} is required.` });
      }
    });
    if (details.length > 0) {
      throw new ApiError('One or more required fields are missing.', {
        status: 422,
        code: 'VALIDATION_ERROR',
        details,
        isDemoMode
      });
    }
  }

  // Sample read-only preview records for Demo Mode (aligned with 01–20 service taxonomy).
  const DEMO_PROJECTS = [
    {
      id: 'prj_demo_01',
      code: 'NT-DEMO-014',
      title: 'Brand Identity & Performance Marketing Rollout',
      category: 'branding',
      serviceCodes: ['01', '03', '07'],
      status: 'active',
      progressPercent: 72,
      leadName: 'Nellys Digital Branding Team',
      targetLaunchDate: '2026-12-20',
      updatedAt: '2026-11-29T14:30:00Z'
    },
    {
      id: 'prj_demo_02',
      code: 'NT-DEMO-019',
      title: 'Custom Web Portal & Cloud Infrastructure Migration',
      category: 'tech',
      serviceCodes: ['11', '14', '18'],
      status: 'active',
      progressPercent: 55,
      leadName: 'Nellys 360 IT Solutions Team',
      targetLaunchDate: '2027-01-15',
      updatedAt: '2026-11-28T11:10:00Z'
    },
    {
      id: 'prj_demo_03',
      code: 'NT-DEMO-008',
      title: 'E-Commerce Storefront & SEO Foundation',
      category: 'branding',
      serviceCodes: ['04', '06', '09'],
      status: 'completed',
      progressPercent: 100,
      leadName: 'Nellys Digital Branding Team',
      targetLaunchDate: '2026-10-30',
      updatedAt: '2026-10-30T17:00:00Z'
    }
  ];

  const DEMO_TICKETS = [
    {
      id: 'tkt_demo_01',
      ticketNumber: 'TKT-DEMO-1042',
      projectId: 'prj_demo_01',
      subject: 'Review and approve Q4 campaign creative assets',
      status: 'in_progress',
      priority: 'medium',
      category: 'branding_revision',
      createdBy: 'Demo Preview',
      createdAt: '2026-11-28T09:15:00Z',
      updatedAt: '2026-11-29T16:45:00Z'
    },
    {
      id: 'tkt_demo_02',
      ticketNumber: 'TKT-DEMO-1043',
      projectId: 'prj_demo_02',
      subject: 'Verify staging environment DNS and TLS cutover window',
      status: 'open',
      priority: 'high',
      category: 'infrastructure',
      createdBy: 'Demo Preview',
      createdAt: '2026-11-29T10:00:00Z',
      updatedAt: '2026-11-29T10:00:00Z'
    }
  ];

  const auth = {
    /**
     * @param {{ email: string, password: string }} credentials
     */
    async login(credentials) {
      assertRequired(credentials, ['email', 'password']);
      if (isDemoMode) {
        throw new ApiError(
          'Live authentication is unavailable in Demo Mode. Configure API_BASE_URL to connect a backend.',
          {
            status: 501,
            code: 'DEMO_MODE_AUTH_DISABLED',
            isDemoMode: true
          }
        );
      }
      return request('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: String(credentials.email).trim(),
          password: String(credentials.password)
        })
      });
    },

    async logout() {
      if (isDemoMode) {
        return {
          ok: true,
          isDemoMode: true,
          data: { loggedOut: true }
        };
      }
      return request('/api/v1/auth/logout', {
        method: 'POST',
        body: JSON.stringify({})
      });
    },

    async me() {
      if (isDemoMode) {
        throw new ApiError(
          'No live authenticated session exists in Demo Mode.',
          {
            status: 401,
            code: 'DEMO_MODE_UNAUTHENTICATED',
            isDemoMode: true
          }
        );
      }
      return request('/api/v1/auth/me', { method: 'GET' });
    }
  };

  const inquiries = {
    /**
     * @param {object} payload
     */
    async submit(payload) {
      assertRequired(payload, ['name', 'email', 'message']);
      if (isDemoMode) {
        const mailtoUrl = buildMailtoUrl('Project Inquiry', {
          Name: payload.name,
          Email: payload.email,
          Company: payload.company,
          Phone: payload.phone,
          Category: payload.serviceCategory,
          ServiceCode: payload.serviceCode,
          Budget: payload.budgetRange,
          SourcePage: payload.sourcePage,
          Message: payload.message
        });
        return {
          ok: true,
          isDemoMode: true,
          transport: 'mailto',
          mailtoUrl,
          data: {
            status: 'mailto_ready',
            recipient: CANONICAL_EMAIL,
            payload
          }
        };
      }
      return request('/api/v1/inquiries', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }
  };

  const careers = {
    /**
     * @param {object} payload
     */
    async apply(payload) {
      assertRequired(payload, ['fullName', 'email', 'roleTitle']);
      if (isDemoMode) {
        const mailtoUrl = buildMailtoUrl(`Career Application: ${payload.roleTitle}`, {
          FullName: payload.fullName,
          Email: payload.email,
          Phone: payload.phone,
          Role: payload.roleTitle,
          RoleSlug: payload.roleSlug,
          ExperienceYears: payload.experienceYears,
          PortfolioURL: payload.portfolioUrl,
          ResumeURL: payload.resumeUrl,
          CoverNote: payload.coverNote
        });
        return {
          ok: true,
          isDemoMode: true,
          transport: 'mailto',
          mailtoUrl,
          data: {
            status: 'mailto_ready',
            recipient: CANONICAL_EMAIL,
            payload
          }
        };
      }
      return request('/api/v1/careers/apply', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }
  };

  const projects = {
    /**
     * @param {{ status?: string, category?: string, page?: number, limit?: number }} [filters]
     */
    async list(filters = {}) {
      if (isDemoMode) {
        const filtered = DEMO_PROJECTS.filter((item) => {
          if (filters.status && item.status !== filters.status) return false;
          if (filters.category && item.category !== filters.category) return false;
          return true;
        });
        return {
          ok: true,
          isDemoMode: true,
          data: filtered,
          meta: {
            isSampleData: true,
            pagination: {
              page: 1,
              limit: filtered.length || 20,
              total: filtered.length,
              totalPages: 1
            }
          }
        };
      }
      return request(`/api/v1/projects${toQueryString(filters)}`, { method: 'GET' });
    }
  };

  const tickets = {
    /**
     * @param {{ projectId?: string, status?: string, priority?: string, page?: number, limit?: number }} [filters]
     */
    async list(filters = {}) {
      if (isDemoMode) {
        const filtered = DEMO_TICKETS.filter((item) => {
          if (filters.projectId && item.projectId !== filters.projectId) return false;
          if (filters.status && item.status !== filters.status) return false;
          if (filters.priority && item.priority !== filters.priority) return false;
          return true;
        });
        return {
          ok: true,
          isDemoMode: true,
          data: filtered,
          meta: {
            isSampleData: true,
            pagination: {
              page: 1,
              limit: filtered.length || 20,
              total: filtered.length,
              totalPages: 1
            }
          }
        };
      }
      return request(`/api/v1/tickets${toQueryString(filters)}`, { method: 'GET' });
    },

    /**
     * @param {{ projectId: string, subject: string, description: string, priority?: string, category?: string }} payload
     */
    async create(payload) {
      assertRequired(payload, ['projectId', 'subject', 'description']);
      if (isDemoMode) {
        const mailtoUrl = buildMailtoUrl(`Support Ticket: ${payload.subject}`, {
          ProjectID: payload.projectId,
          Priority: payload.priority || 'medium',
          Category: payload.category || 'general',
          Subject: payload.subject,
          Description: payload.description
        });
        return {
          ok: true,
          isDemoMode: true,
          transport: 'mailto',
          mailtoUrl,
          data: {
            status: 'mailto_ready',
            recipient: CANONICAL_EMAIL,
            payload
          }
        };
      }
      return request('/api/v1/tickets', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }
  };

  global.NellysAPI = {
    API_BASE_URL,
    isDemoMode,
    ApiError,
    buildMailtoUrl,
    auth,
    inquiries,
    careers,
    projects,
    tickets
  };
})(window);
