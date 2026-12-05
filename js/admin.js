/* Nellys Tech Website Manager (js/admin.js)
   Designed for non-technical staff: plain labels, Edit / Show-Hide / Delete
   with confirmation, and automatic syncing to data/*.json.
   All dynamic values are rendered via textContent / DOM APIs (zero innerHTML).
*/
'use strict';

(function () {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  async function api(path, opts = {}) {
    const res = await fetch(path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      throw new Error((json.error && json.error.message) || `Request failed (${res.status})`);
    }
    return json.data;
  }

  function toast(msg, type = 'info') {
    if (typeof window.showToast === 'function') window.showToast(msg, type);
  }

  function switchTab(name) {
    document.querySelectorAll('.admin-tab-btn').forEach(b => {
      const active = b.dataset.adminTab === name;
      b.setAttribute('aria-selected', String(active));
      b.className = active
        ? 'admin-tab-btn flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-left whitespace-nowrap bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
        : 'admin-tab-btn flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-left whitespace-nowrap text-slate-300 hover:bg-slate-800/60';
    });
    document.querySelectorAll('[data-admin-panel]').forEach(p => {
      p.classList.toggle('hidden', p.dataset.adminPanel !== name);
    });
  }

  async function saveCms(type, items, successMsg) {
    try {
      await api(`/api/v1/admin/cms/${type}`, { method: 'PUT', body: JSON.stringify({ items }) });
      if (successMsg) toast(successMsg, 'success');
      await refreshAll();
      return true;
    } catch (err) {
      toast(err.message || 'Could not save changes.', 'error');
      await refreshAll().catch(() => {});
      return false;
    }
  }

  let state = { jobs: [], projects: [], team: [], testimonials: [], inquiries: [], apps: [] };
  let editing = { job: -1, project: -1, team: -1, testimonial: -1 };

  async function refreshAll() {
    const [jobs, projects, team, testimonials, inquiries, apps] = await Promise.all([
      api('/api/v1/admin/cms/jobs'),
      api('/api/v1/admin/cms/projects'),
      api('/api/v1/admin/cms/team'),
      api('/api/v1/admin/cms/testimonials'),
      api('/api/v1/admin/inquiries'),
      api('/api/v1/admin/applications')
    ]);
    state = { jobs, projects, team, testimonials, inquiries, apps };
    renderOverview();
    renderJobs();
    renderProjects();
    renderTeam();
    renderTestimonials();
    renderInbox();
  }

  function statusBadge(isVisible, yesText = 'Visible on Website', noText = 'Hidden Draft') {
    return el(
      'span',
      isVisible
        ? 'inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/15 text-emerald-400'
        : 'inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-400',
      isVisible ? yesText : noText
    );
  }

  function makeActionButtons({ isVisible, onEdit, onToggle, onDelete }) {
    const wrap = el('div', 'flex flex-wrap gap-1.5 shrink-0');
    const editBtn = el('button', 'px-2.5 py-1 rounded-lg border border-slate-700 hover:border-cyan-500 text-xs text-slate-200', 'Edit');
    editBtn.type = 'button';
    editBtn.onclick = onEdit;

    const visBtn = el('button', 'px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-400', isVisible ? 'Hide' : 'Show');
    visBtn.type = 'button';
    visBtn.onclick = onToggle;

    const delBtn = el('button', 'px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 text-xs text-rose-400', 'Delete');
    delBtn.type = 'button';
    delBtn.onclick = onDelete;

    wrap.append(editBtn, visBtn, delBtn);
    return wrap;
  }

  function renderOverview() {
    const grid = $('admin-kpi-grid');
    if (!grid) return;
    const liveJobs = state.jobs.filter(j => j.published !== false && j.status !== 'Closed').length;
    const liveTeam = state.team.filter(m => m.published !== false).length;
    const newInq = state.inquiries.filter(i => i.status === 'new').length;
    const items = [
      ['Live Jobs', liveJobs, 'text-cyan-400'],
      ['Saved Projects', state.projects.length, 'text-indigo-400'],
      ['Live Team Profiles', liveTeam, 'text-emerald-400'],
      ['New Messages', newInq + state.apps.filter(a => a.status === 'new').length, 'text-amber-400']
    ];
    grid.replaceChildren(...items.map(([label, val, color]) => {
      const card = el('div', 'glass-panel p-5');
      card.append(el('p', 'text-xs text-slate-400', label), el('p', `text-2xl font-bold mt-1 ${color}`, String(val)));
      return card;
    }));
  }

  /* ── JOBS ────────────────────────────────────────────────── */
  function resetJobForm() {
    editing.job = -1;
    $('admin-job-form').reset();
    $('job-loc').value = 'Kowdiar, Thiruvananthapuram (Hybrid)';
    $('job-form-heading').textContent = 'Add New Job';
    $('job-submit-btn').textContent = 'Save Job Opening';
    $('job-cancel-edit').classList.add('hidden');
  }

  function renderJobs() {
    const list = $('admin-jobs-list');
    if (!list) return;
    const q = ($('admin-job-search')?.value || '').toLowerCase().trim();
    const filtered = state.jobs
      .map((j, idx) => ({ j, idx }))
      .filter(({ j }) => !q || `${j.title} ${j.department} ${j.reference || ''}`.toLowerCase().includes(q));

    if (!filtered.length) {
      list.replaceChildren(el('p', 'text-xs text-slate-400 py-4 text-center', 'No matching jobs found.'));
      return;
    }

    list.replaceChildren(...filtered.map(({ j, idx }) => {
      const isVisible = j.published !== false && j.status !== 'Closed';
      const row = el('div', 'p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3');
      const info = el('div', 'space-y-1');
      info.append(
        el('p', 'text-sm font-bold text-white', j.title),
        el('div', 'flex flex-wrap items-center gap-2 text-[11px] text-slate-400')
      );
      info.lastChild.append(statusBadge(isVisible), el('span', '', `${j.department} • ${j.employment_type || 'Full-Time'}`));

      const actions = makeActionButtons({
        isVisible,
        onEdit: () => {
          editing.job = idx;
          $('job-title').value = j.title || '';
          $('job-dept').value = j.department || 'engineering';
          $('job-type').value = j.employment_type || 'Full-Time';
          $('job-exp').value = j.experience || '';
          $('job-ref').value = j.reference || '';
          $('job-loc').value = j.location || 'Kowdiar, Thiruvananthapuram (Hybrid)';
          $('job-summary').value = j.summary || '';
          $('job-skills').value = Array.isArray(j.skills) ? j.skills.join(', ') : '';
          $('job-form-heading').textContent = 'Edit Job Opening';
          $('job-submit-btn').textContent = 'Update Job Opening';
          $('job-cancel-edit').classList.remove('hidden');
        },
        onToggle: async () => {
          const next = state.jobs.map((item, i) => i !== idx ? item : {
            ...item,
            published: !isVisible,
            status: !isVisible && item.status === 'Closed' ? 'Actively Interviewing' : item.status
          });
          await saveCms('jobs', next, !isVisible ? 'Job is now visible on the Careers page.' : 'Job hidden from website.');
        },
        onDelete: async () => {
          if (!window.confirm(`Delete "${j.title}"? This cannot be undone.`)) return;
          const next = state.jobs.filter((_, i) => i !== idx);
          if (await saveCms('jobs', next, 'Job deleted.') && editing.job === idx) resetJobForm();
        }
      });

      row.append(info, actions);
      return row;
    }));
  }

  /* ── PROJECTS ────────────────────────────────────────────── */
  function resetProjectForm() {
    editing.project = -1;
    $('admin-project-form').reset();
    $('proj-form-heading').textContent = 'Add Project';
    $('proj-submit-btn').textContent = 'Save Project';
    $('proj-cancel-edit').classList.add('hidden');
  }

  function renderProjects() {
    const list = $('admin-projects-list');
    if (!list) return;
    if (!state.projects.length) {
      list.replaceChildren(el('p', 'text-xs text-slate-400 py-4 text-center', 'No projects added yet.'));
      return;
    }
    list.replaceChildren(...state.projects.map((p, idx) => {
      const isVisible = p.published !== false;
      const row = el('div', 'p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3');
      const info = el('div', 'space-y-1');
      info.append(el('p', 'text-sm font-bold text-white', p.title));
      const meta = el('div', 'flex flex-wrap items-center gap-2 text-[11px] text-slate-400');
      meta.append(statusBadge(isVisible, 'Ready', 'Hidden Draft'));
      if (p.industry) meta.append(el('span', '', p.industry));
      info.append(meta);

      const actions = makeActionButtons({
        isVisible,
        onEdit: () => {
          editing.project = idx;
          $('proj-title').value = p.title || '';
          $('proj-client').value = p.client || '';
          $('proj-industry').value = p.industry || '';
          $('proj-summary').value = p.summary || '';
          $('proj-outcome').value = p.outcome || '';
          $('proj-services').value = Array.isArray(p.services_used) ? p.services_used.join(', ') : '';
          $('proj-form-heading').textContent = 'Edit Project';
          $('proj-submit-btn').textContent = 'Update Project';
          $('proj-cancel-edit').classList.remove('hidden');
        },
        onToggle: async () => {
          const next = state.projects.map((item, i) => i === idx ? { ...item, published: !isVisible } : item);
          await saveCms('projects', next, 'Project visibility updated.');
        },
        onDelete: async () => {
          if (!window.confirm(`Delete project "${p.title}"?`)) return;
          const next = state.projects.filter((_, i) => i !== idx);
          if (await saveCms('projects', next, 'Project deleted.') && editing.project === idx) resetProjectForm();
        }
      });

      row.append(info, actions);
      return row;
    }));
  }

  /* ── TEAM ────────────────────────────────────────────────── */
  function resetTeamForm() {
    editing.team = -1;
    $('admin-team-form').reset();
    $('team-form-heading').textContent = 'Add Team Member';
    $('team-submit-btn').textContent = 'Save Team Member';
    $('team-cancel-edit').classList.add('hidden');
  }

  function renderTeam() {
    const list = $('admin-team-list');
    if (!list) return;
    if (!state.team.length) {
      list.replaceChildren(el('p', 'text-xs text-slate-400 py-4 text-center', 'No team members added yet.'));
      return;
    }
    list.replaceChildren(...state.team.map((m, idx) => {
      const isVisible = m.published !== false;
      const row = el('div', 'p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3');
      const info = el('div', 'space-y-1');
      info.append(el('p', 'text-sm font-bold text-white', m.name));
      const meta = el('div', 'flex flex-wrap items-center gap-2 text-[11px] text-slate-400');
      meta.append(statusBadge(isVisible), el('span', '', m.role));
      info.append(meta);

      const actions = makeActionButtons({
        isVisible,
        onEdit: () => {
          editing.team = idx;
          $('team-name').value = m.name || '';
          $('team-role').value = m.role || '';
          $('team-dept').value = m.department || 'Software Engineering & Apps';
          $('team-bio').value = m.bio || '';
          $('team-form-heading').textContent = 'Edit Team Member';
          $('team-submit-btn').textContent = 'Update Team Member';
          $('team-cancel-edit').classList.remove('hidden');
        },
        onToggle: async () => {
          const next = state.team.map((item, i) => i === idx ? { ...item, published: !isVisible } : item);
          await saveCms('team', next, !isVisible ? 'Team member is now visible on the Team page.' : 'Team member hidden.');
        },
        onDelete: async () => {
          if (!window.confirm(`Remove "${m.name}" from the team list?`)) return;
          const next = state.team.filter((_, i) => i !== idx);
          if (await saveCms('team', next, 'Team member removed.') && editing.team === idx) resetTeamForm();
        }
      });

      row.append(info, actions);
      return row;
    }));
  }

  /* ── TESTIMONIALS ────────────────────────────────────────── */
  function resetTestiForm() {
    editing.testimonial = -1;
    $('admin-testi-form').reset();
    $('testi-form-heading').textContent = 'Add Client Quote';
    $('testi-submit-btn').textContent = 'Save Quote';
    $('testi-cancel-edit').classList.add('hidden');
  }

  function renderTestimonials() {
    const list = $('admin-testi-list');
    if (!list) return;
    if (!state.testimonials.length) {
      list.replaceChildren(el('p', 'text-xs text-slate-400 py-4 text-center', 'No client quotes added yet.'));
      return;
    }
    list.replaceChildren(...state.testimonials.map((t, idx) => {
      const isVisible = t.published !== false && t.permission_confirmed === true;
      const row = el('div', 'p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3');
      const info = el('div', 'space-y-1');
      info.append(el('p', 'text-sm font-bold text-white', `${t.author_name}${t.company ? ` — ${t.company}` : ''}`));
      const meta = el('div', 'flex flex-wrap items-center gap-2 text-[11px] text-slate-400');
      meta.append(statusBadge(isVisible), el('span', 'line-clamp-1', t.quote || ''));
      info.append(meta);

      const actions = makeActionButtons({
        isVisible,
        onEdit: () => {
          editing.testimonial = idx;
          $('testi-quote').value = t.quote || '';
          $('testi-author').value = t.author_name || '';
          $('testi-role').value = t.author_role || '';
          $('testi-company').value = t.company || '';
          $('testi-perm').checked = Boolean(t.permission_confirmed);
          $('testi-form-heading').textContent = 'Edit Client Quote';
          $('testi-submit-btn').textContent = 'Update Quote';
          $('testi-cancel-edit').classList.remove('hidden');
        },
        onToggle: async () => {
          if (!isVisible && t.permission_confirmed !== true) {
            toast('Edit this quote and confirm written client permission before publishing.', 'error');
            return;
          }
          const next = state.testimonials.map((item, i) => i === idx ? { ...item, published: !isVisible } : item);
          await saveCms('testimonials', next, 'Quote visibility updated.');
        },
        onDelete: async () => {
          if (!window.confirm(`Delete quote by "${t.author_name}"?`)) return;
          const next = state.testimonials.filter((_, i) => i !== idx);
          if (await saveCms('testimonials', next, 'Quote deleted.') && editing.testimonial === idx) resetTestiForm();
        }
      });

      row.append(info, actions);
      return row;
    }));
  }

  /* ── INBOX & APPLICANTS ──────────────────────────────────── */
  function renderInbox() {
    const inqList = $('admin-inquiries-list');
    if (inqList) {
      if (!state.inquiries.length) {
        inqList.replaceChildren(el('p', 'text-xs text-slate-400 py-4 text-center', 'No website inquiries yet.'));
      } else {
        inqList.replaceChildren(...state.inquiries.map(i => {
          const card = el('div', 'p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2');
          const top = el('div', 'flex items-center justify-between gap-2');
          top.append(el('span', 'font-bold text-white', `${i.name} (${i.email})`));
          const sel = el('select', 'bg-slate-800 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200');
          sel.setAttribute('aria-label', `Status for ${i.name}`);
          ['new', 'contacted', 'closed'].forEach(st => {
            const opt = el('option', '', st.charAt(0).toUpperCase() + st.slice(1));
            opt.value = st;
            opt.selected = i.status === st;
            sel.append(opt);
          });
          sel.onchange = async () => {
            try {
              await api('/api/v1/admin/inquiries', { method: 'PATCH', body: JSON.stringify({ id: i.id, status: sel.value }) });
              toast('Inquiry status updated.', 'success');
            } catch (err) { toast(err.message, 'error'); }
          };
          top.append(sel);
          card.append(top, el('p', 'text-slate-300', i.requirements));
          return card;
        }));
      }
    }

    const appList = $('admin-apps-list');
    if (appList) {
      if (!state.apps.length) {
        appList.replaceChildren(el('p', 'text-xs text-slate-400 py-4 text-center', 'No job applications yet.'));
      } else {
        appList.replaceChildren(...state.apps.map(a => {
          const card = el('div', 'p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5');
          const top = el('div', 'flex items-center justify-between gap-2');
          top.append(el('span', 'font-bold text-white', `${a.name} → ${a.role}`));
          const sel = el('select', 'bg-slate-800 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200');
          sel.setAttribute('aria-label', `Status for ${a.name}`);
          ['new', 'shortlisted', 'interviewing', 'rejected'].forEach(st => {
            const opt = el('option', '', st.charAt(0).toUpperCase() + st.slice(1));
            opt.value = st;
            opt.selected = a.status === st;
            sel.append(opt);
          });
          sel.onchange = async () => {
            try {
              await api('/api/v1/admin/applications', { method: 'PATCH', body: JSON.stringify({ id: a.id, status: sel.value }) });
              toast('Applicant status updated.', 'success');
            } catch (err) { toast(err.message, 'error'); }
          };
          top.append(sel);
          card.append(top, el('p', 'text-slate-400', `${a.email} • ${a.phone} • ${a.experience || ''}`));
          if (a.cover_note) card.append(el('p', 'text-slate-300', a.cover_note));
          return card;
        }));
      }
    }
  }

  function showWorkspace(user) {
    $('admin-setup-card').classList.add('hidden');
    $('admin-login-card').classList.add('hidden');
    $('admin-workspace').classList.remove('hidden');
    $('admin-logout-btn').classList.remove('hidden');
    $('admin-user-badge').textContent = user.name || user.email;
    refreshAll().catch(err => toast(err.message, 'error'));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    document.querySelectorAll('.admin-tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.adminTab)));
    document.querySelectorAll('[data-jump-tab]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.jumpTab)));
    if ($('admin-job-search')) $('admin-job-search').addEventListener('input', renderJobs);

    $('job-cancel-edit').addEventListener('click', resetJobForm);
    $('proj-cancel-edit').addEventListener('click', resetProjectForm);
    $('team-cancel-edit').addEventListener('click', resetTeamForm);
    $('testi-cancel-edit').addEventListener('click', resetTestiForm);

    let health;
    try {
      health = await api('/api/v1/health');
    } catch (_) {
      $('admin-offline-banner').classList.remove('hidden');
      return;
    }

    if (!health.hasAdmin) {
      $('admin-setup-card').classList.remove('hidden');
    } else {
      try {
        const me = await api('/api/v1/auth/me');
        if (me.user && (me.user.role === 'admin' || me.user.role === 'staff')) {
          showWorkspace(me.user);
        } else {
          $('admin-login-card').classList.remove('hidden');
        }
      } catch (_) {
        $('admin-login-card').classList.remove('hidden');
      }
    }

    $('admin-setup-form').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        const data = await api('/api/v1/auth/setup', {
          method: 'POST',
          body: JSON.stringify({ name: $('setup-name').value, email: $('setup-email').value, password: $('setup-password').value })
        });
        toast('Account created! Welcome to Website Manager.', 'success');
        showWorkspace(data.user);
      } catch (err) { toast(err.message, 'error'); }
    });

    $('admin-login-form').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        const data = await api('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: $('login-email').value, password: $('login-password').value })
        });
        toast('Signed in.', 'success');
        showWorkspace(data.user);
      } catch (err) { toast(err.message, 'error'); }
    });

    $('admin-logout-btn').addEventListener('click', async () => {
      try { await api('/api/v1/auth/logout', { method: 'POST' }); } catch (_) {}
      window.location.reload();
    });

    $('admin-job-form').addEventListener('submit', async e => {
      e.preventDefault();
      const item = {
        title: $('job-title').value.trim(),
        reference: $('job-ref').value.trim(),
        department: $('job-dept').value,
        employment_type: $('job-type').value,
        location: $('job-loc').value.trim(),
        experience: $('job-exp').value.trim(),
        summary: $('job-summary').value.trim(),
        skills: $('job-skills').value.split(',').map(s => s.trim()).filter(Boolean),
        status: 'Actively Interviewing',
        date_posted: new Date().toISOString().slice(0, 10),
        published: editing.job >= 0 ? state.jobs[editing.job].published !== false : true
      };
      const next = editing.job >= 0
        ? state.jobs.map((j, i) => i === editing.job ? item : j)
        : [item, ...state.jobs];
      if (await saveCms('jobs', next, 'Job saved to website.')) resetJobForm();
    });

    $('admin-project-form').addEventListener('submit', async e => {
      e.preventDefault();
      const item = {
        title: $('proj-title').value.trim(),
        client: $('proj-client').value.trim(),
        industry: $('proj-industry').value.trim(),
        summary: $('proj-summary').value.trim(),
        outcome: $('proj-outcome').value.trim(),
        services_used: $('proj-services').value.split(',').map(s => s.trim()).filter(Boolean),
        published: editing.project >= 0 ? state.projects[editing.project].published !== false : true
      };
      const next = editing.project >= 0
        ? state.projects.map((p, i) => i === editing.project ? item : p)
        : [item, ...state.projects];
      if (await saveCms('projects', next, 'Project saved.')) resetProjectForm();
    });

    $('admin-team-form').addEventListener('submit', async e => {
      e.preventDefault();
      const item = {
        name: $('team-name').value.trim(),
        role: $('team-role').value.trim(),
        department: $('team-dept').value,
        bio: $('team-bio').value.trim(),
        published: editing.team >= 0 ? state.team[editing.team].published !== false : true
      };
      const next = editing.team >= 0
        ? state.team.map((m, i) => i === editing.team ? item : m)
        : [...state.team, item];
      if (await saveCms('team', next, 'Team member saved.')) resetTeamForm();
    });

    $('admin-testi-form').addEventListener('submit', async e => {
      e.preventDefault();
      const item = {
        quote: $('testi-quote').value.trim(),
        author_name: $('testi-author').value.trim(),
        author_role: $('testi-role').value.trim(),
        company: $('testi-company').value.trim(),
        permission_confirmed: $('testi-perm').checked,
        published: editing.testimonial >= 0 ? state.testimonials[editing.testimonial].published !== false : true
      };
      const next = editing.testimonial >= 0
        ? state.testimonials.map((t, i) => i === editing.testimonial ? item : t)
        : [...state.testimonials, item];
      if (await saveCms('testimonials', next, 'Client quote saved.')) resetTestiForm();
    });
  });
})();
