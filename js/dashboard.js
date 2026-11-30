/* Nellys Tech Client Portal Controller
   Wired to window.NellysAPI (js/api.js) for Demo Mode & Live Backend parity.
   Zero innerHTML interpolation for dynamic data.
*/

document.addEventListener('DOMContentLoaded', () => {
  initPortal();
});

async function initPortal() {
  const api = window.NellysAPI;
  if (!api) return;

  const state = {
    projects: [],
    tickets: [],
    projectFilter: 'all',
    ticketFilter: 'all',
  };

  renderModeBanner(api);
  bindTabNavigation();
  bindFilters(state);
  bindTicketForm(api, state);

  setLoading(true);
  try {
    const [projRes, tickRes] = await Promise.all([
      api.projects.list(),
      api.tickets.list(),
    ]);
    state.projects = projRes.data || [];
    state.tickets = tickRes.data || [];
    renderKPIs(api, state);
    renderProjects(state);
    renderTickets(state);
  } catch (err) {
    showPortalError(err && err.message ? err.message : 'Unable to load portal data.');
  } finally {
    setLoading(false);
  }
}

function renderModeBanner(api) {
  const banner = document.getElementById('portal-mode-banner');
  const statusEl = document.getElementById('api-status-text');
  if (banner) {
    banner.classList.remove('hidden');
  }
  if (statusEl) {
    statusEl.textContent = api.isDemoMode
      ? 'Demo Mode (Sample Data via js/api.js — ready for backend connection)'
      : `Connected to ${api.API_BASE_URL}`;
  }
}

function setLoading(isLoading) {
  const loader = document.getElementById('portal-loading');
  if (loader) loader.classList.toggle('hidden', !isLoading);
}

function showPortalError(msg) {
  const box = document.getElementById('portal-error');
  const txt = document.getElementById('portal-error-text');
  if (box && txt) {
    txt.textContent = msg;
    box.classList.remove('hidden');
  }
}

function renderKPIs(api, state) {
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  const openCount = state.tickets.filter(t => t.status === 'open' || t.status === 'in_progress').length;
  const resolvedCount = state.tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length;

  setTxt('kpi-projects', state.projects.length);
  setTxt('kpi-open-tickets', openCount);
  setTxt('kpi-resolved-tickets', resolvedCount);
  setTxt('kpi-mode', api.isDemoMode ? 'Demo' : 'Live');
}

function bindTabNavigation() {
  const btns = document.querySelectorAll('[data-portal-tab]');
  const panels = document.querySelectorAll('[data-portal-panel]');
  if (!btns.length) return;

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.portalTab;
      btns.forEach(b => {
        const active = b === btn;
        b.setAttribute('aria-selected', String(active));
        b.classList.toggle('bg-cyan-500/15', active);
        b.classList.toggle('text-cyan-400', active);
        b.classList.toggle('border-cyan-500/40', active);
      });
      panels.forEach(p => {
        p.classList.toggle('hidden', p.dataset.portalPanel !== target);
      });
    });
  });
}

function bindFilters(state) {
  document.querySelectorAll('[data-proj-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.projectFilter = btn.dataset.projFilter;
      document.querySelectorAll('[data-proj-filter]').forEach(b => b.classList.toggle('active-filter', b === btn));
      renderProjects(state);
    });
  });

  document.querySelectorAll('[data-ticket-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.ticketFilter = btn.dataset.ticketFilter;
      document.querySelectorAll('[data-ticket-filter]').forEach(b => b.classList.toggle('active-filter', b === btn));
      renderTickets(state);
    });
  });
}

function renderProjects(state) {
  const grid = document.getElementById('projects-grid');
  const empty = document.getElementById('projects-empty');
  if (!grid) return;

  grid.textContent = '';
  const list = state.projects.filter(p =>
    state.projectFilter === 'all' || p.serviceCategory === state.projectFilter
  );

  if (empty) empty.classList.toggle('hidden', list.length > 0);

  list.forEach(p => {
    const card = document.createElement('article');
    card.className = 'p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3';

    const top = document.createElement('div');
    top.className = 'flex items-center justify-between gap-2';

    const code = document.createElement('span');
    code.className = 'text-[11px] font-mono font-bold text-cyan-400 uppercase';
    code.textContent = `Service ${p.serviceCode || '--'} · ${p.serviceCategory === 'branding' ? 'Branding' : 'IT & Business'}`;

    const badge = document.createElement('span');
    badge.className = 'text-[11px] px-2.5 py-0.5 rounded-full border border-slate-700 text-slate-300 capitalize';
    badge.textContent = (p.status || 'active').replace('_', ' ');

    top.appendChild(code);
    top.appendChild(badge);

    const title = document.createElement('h3');
    title.className = 'text-base font-bold text-white';
    title.textContent = p.name || 'Untitled Project';

    const meta = document.createElement('p');
    meta.className = 'text-xs text-slate-400';
    meta.textContent = p.targetDate ? `Target milestone: ${p.targetDate}` : 'Ongoing engagement';

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(meta);
    grid.appendChild(card);
  });
}

function renderTickets(state) {
  const tbody = document.getElementById('tickets-tbody');
  const empty = document.getElementById('tickets-empty');
  if (!tbody) return;

  tbody.textContent = '';
  const list = state.tickets.filter(t =>
    state.ticketFilter === 'all' || t.status === state.ticketFilter
  );

  if (empty) empty.classList.toggle('hidden', list.length > 0);

  list.forEach(t => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-800/80';

    const tdSubj = document.createElement('td');
    tdSubj.className = 'py-3 pr-4 text-sm font-medium text-white';
    tdSubj.textContent = t.subject || 'Support Request';

    const tdPrio = document.createElement('td');
    tdPrio.className = 'py-3 pr-4 text-xs text-slate-300 capitalize';
    tdPrio.textContent = t.priority || 'normal';

    const tdStat = document.createElement('td');
    tdStat.className = 'py-3 text-xs text-cyan-400 capitalize font-semibold';
    tdStat.textContent = (t.status || 'open').replace('_', ' ');

    tr.appendChild(tdSubj);
    tr.appendChild(tdPrio);
    tr.appendChild(tdStat);
    tbody.appendChild(tr);
  });
}

function bindTicketForm(api, state) {
  const form = document.getElementById('new-ticket-form');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const subject = (document.getElementById('ticket-subject')?.value || '').trim();
    const priority = document.getElementById('ticket-priority')?.value || 'normal';
    const description = (document.getElementById('ticket-desc')?.value || '').trim();

    if (!subject || !description) return;

    try {
      const res = await api.tickets.create({ subject, priority, description });
      if (res && res.mode === 'demo' && res.mailtoUrl) {
        window.location.href = res.mailtoUrl;
        if (window.showToast) {
          window.showToast('Demo Mode: Opening email client to send ticket to contact@nellystech.in.', 'info');
        }
      } else {
        if (window.showToast) window.showToast('Support ticket created.', 'success');
        const refreshed = await api.tickets.list();
        state.tickets = refreshed.data || [];
        renderKPIs(api, state);
        renderTickets(state);
        form.reset();
      }
    } catch (err) {
      if (window.showToast) {
        window.showToast(err && err.message ? err.message : 'Failed to create ticket.', 'error');
      }
    }
  });
}
