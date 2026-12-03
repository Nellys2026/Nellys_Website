/* Nellys Technologies — main.js
   Theme driven by [data-theme] attribute on <html>
   Saves to localStorage key: nellys_theme
*/

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initMobileMenu();
  setActiveNavLink();
  initModals();
  initFilters();
  initContactForm();
  initHeroCarousel();
  initLetterReveal();
  initScrollReveal();
  initCopyToClipboard();
  initBackToTop();
  initJobsBoard();
  initDivisionsBoard();
  initTeamBoard();
  initProjectsBoard();
  initTestimonialsBoard();
});

/* ── THEME ───────────────────────────────────────────────── */
function initTheme() {
  const saved = localStorage.getItem('nellys_theme') || document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(saved);

  document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  });
}

function applyTheme(theme) {
  const html = document.documentElement;
  html.setAttribute('data-theme', theme);
  localStorage.setItem('nellys_theme', theme);

  /* Update icon on every toggle button */
  document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
    const icon = btn.querySelector('i');
    if (!icon) return;
    if (theme === 'dark') {
      btn.className = 'theme-toggle-btn w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center transition-all hover:border-amber-400/60 shadow-sm';
      icon.className = 'fas fa-sun text-amber-400 text-base';
      btn.title = 'Switch to Light Theme';
    } else {
      btn.className = 'theme-toggle-btn w-9 h-9 rounded-xl bg-white border border-slate-300 flex items-center justify-center transition-all hover:border-indigo-400 shadow-sm';
      icon.className = 'fas fa-moon text-indigo-600 text-base';
      btn.title = 'Switch to Dark Theme';
    }
  });

  /* Update logo image for optimal light/white vs dark background contrast */
  document.querySelectorAll('img[src*="nellys-logo"]').forEach(img => {
    const rawSrc = img.getAttribute('src') || '';
    const prefix = rawSrc.startsWith('../') ? '../' : '';
    img.src = prefix + (theme === 'light' ? 'nellys-logo-light.svg' : 'nellys-logo-dark.svg');
  });
}

/* ── MOBILE MENU & DRAWER ────────────────────────────────── */
function initMobileMenu() {
  const menuBtn    = document.getElementById('mobile-menu-btn');
  const drawer     = document.getElementById('mobile-drawer');
  const closeBtn   = document.getElementById('close-drawer-btn');

  // Inject backdrop overlay if not already present in DOM
  let backdrop = document.querySelector('.drawer-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop';
    document.body.appendChild(backdrop);
  }

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.remove('translate-x-full');
    drawer.classList.add('translate-x-0');
    drawer.setAttribute('aria-hidden', 'false');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    backdrop.classList.add('active');
    document.body.classList.add('drawer-open');
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.add('translate-x-full');
    drawer.classList.remove('translate-x-0');
    drawer.setAttribute('aria-hidden', 'true');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    backdrop.classList.remove('active');
    document.body.classList.remove('drawer-open');
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openDrawer();
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', closeDrawer);
  }
  backdrop.addEventListener('click', closeDrawer);

  // Close drawer on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) {
      closeDrawer();
    }
  });

  // Close drawer when any drawer nav link is tapped
  if (drawer) {
    drawer.querySelectorAll('nav a').forEach(link => {
      link.addEventListener('click', closeDrawer);
    });
  }
}

/* ── ACTIVE NAV ──────────────────────────────────────────── */
function setActiveNavLink() {
  const normalizePath = (p) => {
    const clean = (p || '').split('#')[0].split('?')[0]
      .replace(/index\.html$/i, '')
      .replace(/\/+$/, '');
    return clean.split('/').pop() || 'home';
  };

  const current = normalizePath(window.location.pathname);

  const resolveLinkSegment = (link) => {
    try {
      const url = new URL(link.getAttribute('href') || '', window.location.href);
      return normalizePath(url.pathname);
    } catch (_) {
      return normalizePath(link.getAttribute('href'));
    }
  };

  document.querySelectorAll('.nav-link').forEach(link => {
    if (resolveLinkSegment(link) === current) {
      link.classList.add('active', 'font-semibold');
    } else {
      link.classList.remove('active');
    }
  });

  // Also highlight active page in mobile drawer
  document.querySelectorAll('#mobile-drawer nav a').forEach(link => {
    if (resolveLinkSegment(link) === current) {
      link.classList.add('text-cyan-400', 'font-bold');
      link.classList.remove('text-slate-300');
    } else {
      link.classList.remove('text-cyan-400', 'font-bold');
      link.classList.add('text-slate-300');
    }
  });
}

/* ── MODALS ──────────────────────────────────────────────── */
function initModals() {
  window.openModal = (modalId, serviceName) => {
    const m = document.getElementById(modalId);
    if (!m) return;
    if (serviceName) {
      const sel = m.querySelector('select[name="Service"]');
      if (sel) {
        const match = Array.from(sel.options).find(opt =>
          opt.text.toLowerCase().includes(serviceName.toLowerCase()) ||
          opt.value.toLowerCase().includes(serviceName.toLowerCase())
        );
        if (match) sel.value = match.value;
      }
    }
    m.classList.remove('hidden');
    m.classList.add('flex');
    document.body.style.overflow = 'hidden';
  };

  window.closeModal = modalId => {
    const m = document.getElementById(modalId);
    if (!m) return;
    m.classList.add('hidden');
    m.classList.remove('flex');
    document.body.style.overflow = '';
  };

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.addEventListener('click', e => {
      if (e.target === overlay) {
        overlay.classList.add('hidden');
        overlay.classList.remove('flex');
        document.body.style.overflow = '';
      }
    });
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.modal-overlay.flex').forEach(m => {
      m.classList.add('hidden');
      m.classList.remove('flex');
      document.body.style.overflow = '';
    });
  });
}

/* ── FILTERS ─────────────────────────────────────────────── */
function initFilters() {
  const btns  = document.querySelectorAll('.filter-btn');
  const items = document.querySelectorAll('.filter-item');
  if (!btns.length) return;

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active-filter'));
      btn.classList.add('active-filter');
      const cat = btn.dataset.filter;
      items.forEach(item => {
        item.style.display = (cat === 'all' || item.dataset.category === cat) ? '' : 'none';
      });
      ['branding', 'tech'].forEach(sectionId => {
        const sec = document.getElementById(sectionId);
        if (!sec) return;
        const visibleCount = Array.from(sec.querySelectorAll('.filter-item')).filter(el => el.style.display !== 'none').length;
        sec.style.display = visibleCount ? '' : 'none';
      });
    });
  });
}

/* ── CONTACT FORM ────────────────────────────────────────── */
function initContactForm() {
  document.querySelectorAll('form').forEach(form => {
    if (form.dataset.apiHandled === 'true') return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const formName = form.dataset.formName || 'Website Inquiry';
      const lines = [];
      form.querySelectorAll('input, select, textarea').forEach(el => {
        if (el.type === 'submit' || el.type === 'button' || el.type === 'file') return;
        const val = (el.value || '').trim();
        if (!val) return;
        const label = el.name || el.id || el.placeholder || 'Field';
        lines.push(`${label}: ${val}`);
      });

      const subject = encodeURIComponent(`[Nellys Tech] ${formName}`);
      const body = encodeURIComponent(lines.join('\n') || 'Hello Nellys Tech team,');
      window.location.href = `mailto:contact@nellystech.in?subject=${subject}&body=${body}`;

      showToast(`Opening your email client for contact@nellystech.in. If no mail app opens, email us directly at contact@nellystech.in.`, 'info');
      const modal = form.closest('.modal-overlay');
      if (modal) closeModal(modal.id);
    });
  });
}

/* ── TOAST ───────────────────────────────────────────────── */
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('role', 'status');
    container.className = 'fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm';
    document.body.appendChild(container);
  }

  const colors = { success: 'bg-emerald-600', error: 'bg-rose-600', info: 'bg-cyan-600' };
  const icons  = { success: 'fa-circle-check', error: 'fa-triangle-exclamation', info: 'fa-circle-info' };

  const toast = document.createElement('div');
  toast.className = `${colors[type] || colors.info} text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-sm font-medium transition-all duration-300 translate-y-4 opacity-0`;
  const iconEl = document.createElement('i');
  iconEl.className = `fas ${icons[type] || icons.info} text-lg`;
  const textEl = document.createElement('span');
  textEl.textContent = message;
  toast.appendChild(iconEl);
  toast.appendChild(textEl);
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-4', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-4');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/* ── HERO BACKGROUND CAROUSEL (ALL PAGES) ───────────────── */
function initHeroCarousel() {
  if (window.__heroCarouselInitialized) return;
  const slidesEl = document.getElementById('slides');
  if (!slidesEl) return;
  const total = slidesEl.children.length;
  if (!total) return;

  window.__heroCarouselInitialized = true;
  let idx = 0;
  const interval = 6000;
  let timer;

  const updateDots = () => {
    const dots = document.querySelectorAll('#heroDots .dot, .dot');
    dots.forEach((d, i) => {
      if (i === idx) {
        d.classList.add('bg-cyan-500');
        d.classList.remove('bg-slate-300', 'dark:bg-slate-600');
      } else {
        d.classList.remove('bg-cyan-500');
        d.classList.add('bg-slate-300', 'dark:bg-slate-600');
      }
    });
  };

  const update = (i) => {
    idx = (i + total) % total;
    slidesEl.style.transform = `translateX(-${idx * 100}%)`;
    updateDots();
    resetTimer();
  };

  const next = () => update(idx + 1);
  const prev = () => update(idx - 1);

  const resetTimer = () => {
    clearInterval(timer);
    if (total > 1) {
      timer = setInterval(next, interval);
    }
  };

  const nextBtn = document.getElementById('nextBtn');
  const prevBtn = document.getElementById('prevBtn');
  if (nextBtn) nextBtn.onclick = (e) => { e.preventDefault(); next(); };
  if (prevBtn) prevBtn.onclick = (e) => { e.preventDefault(); prev(); };

  const dots = document.querySelectorAll('#heroDots .dot, .dot');
  dots.forEach(d => {
    d.onclick = () => {
      const targetIdx = Number(d.dataset.index);
      if (!isNaN(targetIdx)) update(targetIdx);
    };
  });

  const heroSection = document.getElementById('hero') || slidesEl.closest('section');
  if (heroSection) {
    heroSection.onmouseenter = () => clearInterval(timer);
    heroSection.onmouseleave = resetTimer;

    let touchStartX = 0;
    let touchEndX = 0;

    heroSection.addEventListener('touchstart', e => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    heroSection.addEventListener('touchend', e => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchEndX - touchStartX;
      if (Math.abs(diff) > 40) {
        if (diff < 0) next();
        else prev();
        resetTimer();
      }
    }, { passive: true });
  }

  updateDots();
  resetTimer();
}

/* ── LETTER-BY-LETTER HERO HEADLINE ANIMATION (ATTICUBE-STYLE) ── */
function initLetterReveal() {
  if (window.__letterRevealInitialized) return;
  window.__letterRevealInitialized = true;

  const candidateHeadings = Array.from(document.querySelectorAll(
    '#hero h1, .hero-heading, .letter-reveal, [data-letter-reveal], main > section:first-of-type h1, h1, h2, h3'
  ));

  const targetPhrases = [
    'one partner',
    'when one',
    'two strength',
    'is this you',
    'simple. honest',
    'simple honest',
    'six promise',
    'built around',
    'next chapter',
    'next step',
    'why choose',
    'industries we',
    'our unified',
    'how our team',
    'work with our',
    'calculate co-working',
    'why lease',
    'co-working workspace',
    'ready to move',
    'executed project',
    'ready to build',
    'official contact',
    'send us a direct',
    'digital branding',
    'it & business solutions',
    'need a tailored',
    'engineering tomorrow',
    'executive visibility & digital growth',
    '360 degree it'
  ];

  const targetHeadings = candidateHeadings.filter(el => {
    // Keep letter-by-letter animation strictly for explicitly opted-in limited text (e.g. hero display title)
    return el.hasAttribute('data-letter-reveal') || (el.closest('#hero') && el.tagName === 'H1');
  });

  if (!targetHeadings.length) return;

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  targetHeadings.forEach(heading => {
    if (heading.dataset.lettersSplit) return;
    heading.dataset.lettersSplit = 'true';
    heading.classList.add('letter-reveal');
    heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());

    let charIndex = 0;

    function processNode(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text) return null;

        const fragment = document.createDocumentFragment();
        const tokens = text.split(/(\s+)/);

        tokens.forEach(token => {
          if (!token) return;
          if (/^\s+$/.test(token)) {
            fragment.appendChild(document.createTextNode(token));
          } else {
            const wordSpan = document.createElement('span');
            wordSpan.className = 'split-word';
            wordSpan.setAttribute('aria-hidden', 'true');
            for (let i = 0; i < token.length; i++) {
              const charSpan = document.createElement('span');
              charSpan.className = 'split-char';
              charSpan.textContent = token[i];
              charSpan.style.setProperty('--char-idx', charIndex);
              charIndex++;
              wordSpan.appendChild(charSpan);
            }
            fragment.appendChild(wordSpan);
          }
        });
        return fragment;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName.toLowerCase() === 'br') {
          return node.cloneNode(true);
        }
        const clone = node.cloneNode(false);
        Array.from(node.childNodes).forEach(child => {
          const res = processNode(child);
          if (res) clone.appendChild(res);
        });
        return clone;
      }
      return null;
    }

    const fragment = document.createDocumentFragment();
    Array.from(heading.childNodes).forEach(child => {
      const res = processNode(child);
      if (res) fragment.appendChild(res);
    });

    heading.innerHTML = '';
    heading.appendChild(fragment);

    if (prefersReducedMotion) {
      heading.classList.add('char-revealed');
      return;
    }

    // Reveal once when intersecting (no repetitive re-splitting/resetting on scroll)
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            heading.classList.add('char-revealed');
            obs.unobserve(heading);
          }
        });
      }, {
        threshold: 0.15,
        rootMargin: '0px 0px -10px 0px'
      });
      observer.observe(heading);
    } else {
      heading.classList.add('char-revealed');
    }
  });
}

/* ── SCROLL-TRIGGERED REVEAL ANIMATIONS (ALL PAGES - BIDIRECTIONAL) ──────── */
function initScrollReveal() {
  if (window.__scrollRevealInitialized) return;
  window.__scrollRevealInitialized = true;

  // Reduced motion preference check
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Auto-enrich data-reveal-group children with reveal classes and staggered delays
  document.querySelectorAll('[data-reveal-group]').forEach(group => {
    const children = group.querySelectorAll(
      ':scope > div, :scope > article, :scope > .stat-box, :scope > a, :scope > li'
    );
    children.forEach((child, i) => {
      const hasRevealClass = child.classList.contains('reveal-on-scroll') ||
                             child.classList.contains('reveal-from-left') ||
                             child.classList.contains('reveal-from-right') ||
                             child.classList.contains('reveal-scale');
      if (!hasRevealClass) {
        child.classList.add('reveal-on-scroll');
      }
      if (!child.style.transitionDelay && !child.className.includes('reveal-delay-')) {
        child.style.transitionDelay = `${(i % 8) * 80}ms`;
      }
    });
  });

  const revealTargets = Array.from(document.querySelectorAll(
    '[data-observe], .reveal-on-scroll, .reveal-from-left, .reveal-from-right, .reveal-scale, [data-reveal-group]'
  ));

  if (!revealTargets.length) return;

  function revealElement(target) {
    if (!target) return;
    if (target.classList.contains('is-revealed')) return;

    target.classList.add('is-revealed');

    if (target.hasAttribute('data-observe')) {
      target.classList.add('opacity-100', 'translate-y-0');
      target.classList.remove('opacity-0', 'translate-y-10');
    }

    // Stagger child cards if container is a reveal group
    if (target.hasAttribute('data-reveal-group')) {
      const childCards = target.querySelectorAll(
        ':scope > .reveal-on-scroll, :scope > .reveal-from-left, :scope > .reveal-from-right, :scope > .reveal-scale, :scope > div, :scope > article'
      );
      childCards.forEach((child, i) => {
        if (!child.style.transitionDelay && !child.className.includes('reveal-delay-')) {
          child.style.transitionDelay = `${(i % 8) * 80}ms`;
        }
        child.classList.add('is-revealed');
      });
    }

    // Special heading word-by-word blur reveal (engineer-heading)
    const words = target.querySelectorAll('#engineer-heading span');
    if (words.length) {
      words.forEach((w, i) => {
        w.style.transition = `all 400ms ease ${i * 100}ms`;
        w.classList.remove('blur-sm', 'opacity-0', 'translate-y-4');
        w.classList.add('blur-0', 'opacity-100', 'translate-y-0');
      });
    }

    // Paragraph inside engineer-section or data-observe
    const p = target.querySelector('#engineer-section p, [data-observe] p');
    if (p) {
      p.style.transition = 'opacity 350ms ease 450ms, transform 350ms ease 450ms';
      p.classList.remove('opacity-0', 'translate-y-4');
      p.classList.add('opacity-100', 'translate-y-0');
    }
  }

  function hideElement(target) {
    if (!target || !target.classList.contains('is-revealed')) return;

    // Reset offscreen cleanly with transitions disabled to prevent reverse animation glitches
    target.style.transition = 'none';
    target.classList.remove('is-revealed');

    if (target.hasAttribute('data-observe')) {
      target.classList.remove('opacity-100', 'translate-y-0');
      target.classList.add('opacity-0', 'translate-y-10');
    }

    if (target.hasAttribute('data-reveal-group')) {
      const childCards = target.querySelectorAll(
        ':scope > .reveal-on-scroll, :scope > .reveal-from-left, :scope > .reveal-from-right, :scope > .reveal-scale, :scope > div, :scope > article'
      );
      childCards.forEach(child => {
        child.style.transition = 'none';
        child.classList.remove('is-revealed');
        void child.offsetHeight;
        child.style.transition = '';
      });
    }

    const words = target.querySelectorAll('#engineer-heading span');
    if (words.length) {
      words.forEach(w => {
        w.style.transition = 'none';
        w.classList.remove('blur-0', 'opacity-100', 'translate-y-0');
        w.classList.add('blur-sm', 'opacity-0', 'translate-y-4');
        void w.offsetHeight;
        w.style.transition = '';
      });
    }

    const p = target.querySelector('#engineer-section p, [data-observe] p');
    if (p) {
      p.style.transition = 'none';
      p.classList.remove('opacity-100', 'translate-y-0');
      p.classList.add('opacity-0', 'translate-y-4');
      void p.offsetHeight;
      p.style.transition = '';
    }

    void target.offsetHeight;
    target.style.transition = '';
  }

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach(el => revealElement(el));
    return;
  }

  const revealObserver = new IntersectionObserver((entries) => {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    entries.forEach(entry => {
      const el = entry.target;
      if (entry.isIntersecting) {
        revealElement(el);
      } else {
        const rect = el.getBoundingClientRect();
        // Only reset if completely offscreen (either scrolled past top or below bottom)
        if (rect.bottom < 40 || rect.top > vh - 20) {
          hideElement(el);
        }
      }
    });
  }, {
    threshold: 0.05,
    rootMargin: '0px 0px -20px 0px'
  });

  revealTargets.forEach(el => revealObserver.observe(el));

  // Check elements already in the initial viewport
  function checkInitialViewport() {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    revealTargets.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh - 20 && r.bottom > 10) {
        revealElement(el);
      }
    });
  }

  checkInitialViewport();
}

/* ── ONE-CLICK COPY TO CLIPBOARD ─────────────────────────── */
function initCopyToClipboard() {
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-copy]');
    if (!btn || !navigator.clipboard) return;
    const val = btn.dataset.copy;
    if (!val) return;
    navigator.clipboard.writeText(val).then(() => {
      const icon = btn.querySelector('i');
      if (icon) {
        const orig = icon.className;
        icon.className = 'fas fa-check text-emerald-400';
        setTimeout(() => { icon.className = orig; }, 1800);
      }
      showToast(`Copied to clipboard: ${val}`, 'success');
    }).catch(() => {});
  });
}

/* ── FLOATING BACK-TO-TOP PILL ───────────────────────────── */
function initBackToTop() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'back-to-top';
  btn.className = 'back-to-top-btn';
  btn.setAttribute('aria-label', 'Back to top');
  btn.innerHTML = '<i class="fas fa-arrow-up text-xs"></i>';
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.body.appendChild(btn);

  window.addEventListener('scroll', () => {
    btn.classList.toggle('is-visible', window.scrollY > 500);
  }, { passive: true });
}


/* ── JOBS BOARD (careers page) ───────────────────────────────
   Jobs live in data/jobs.json and are edited by staff through the
   content editor (.pages.yml / docs/CONTENT.md). This builds the job
   cards, department counts, the "Active Openings" number and Google
   JobPosting structured data. All text is inserted with textContent,
   never innerHTML, so editor input cannot inject markup.
   ──────────────────────────────────────────────────────────── */
const JOB_DEPARTMENTS = {
  engineering: { label: 'Engineering & Cloud',         icon: 'fa-code',         color: 'cyan' },
  branding:    { label: 'Brand & Creative Studio',     icon: 'fa-palette',      color: 'indigo' },
  growth:      { label: 'Digital Growth & SEO',        icon: 'fa-chart-line',   color: 'purple' },
  security:    { label: 'Cybersecurity & Support',     icon: 'fa-shield-halved', color: 'emerald' }
};

const JOB_EMPLOYMENT_TYPES = {
  'Full-Time': 'FULL_TIME',
  'Part-Time': 'PART_TIME',
  'Contract': 'CONTRACTOR',
  'Internship': 'INTERN'
};

function jobEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function jobIcon(classes) {
  const i = jobEl('i', classes);
  i.setAttribute('aria-hidden', 'true');
  return i;
}

/* A job is shown when it is published, not closed, and its closing date
   (if any) has not passed. The closing date itself is still shown. */
function isJobLive(job, today) {
  if (!job || job.published === false) return false;
  if (!job.title) return false;
  if ((job.status || '').toLowerCase() === 'closed') return false;
  if (job.closing_date) {
    const close = new Date(`${job.closing_date}T23:59:59`);
    if (!isNaN(close) && close < today) return false;
  }
  return true;
}

function buildJobCard(job) {
  const dept = JOB_DEPARTMENTS[job.department] || { label: 'Nellys Tech', icon: 'fa-briefcase', color: 'cyan' };
  const c = dept.color;
  const reference = job.reference ? ` (${job.reference})` : '';

  const card = jobEl('article', `job-card glass-panel p-6 sm:p-7 rounded-3xl border border-slate-800 hover:border-${c}-500/40 transition-all flex flex-col justify-between gap-5`);
  card.dataset.dept = job.department || '';

  const top = jobEl('div', 'space-y-4');

  const metaRow = jobEl('div', 'flex flex-wrap items-center justify-between gap-2');
  const badge = jobEl('span', `px-3 py-1 rounded-full text-[11px] font-bold bg-${c}-500/10 text-${c}-400 border border-${c}-500/20`);
  badge.append(jobIcon(`fas ${dept.icon} mr-1`), document.createTextNode(` ${dept.label}`));
  const ref = jobEl('span', 'text-xs font-mono text-slate-400', [job.reference, job.employment_type].filter(Boolean).join(' • '));
  metaRow.append(badge, ref);

  const heading = jobEl('div');
  heading.append(jobEl('h3', 'text-xl font-extrabold text-white', job.title));
  const facts = jobEl('p', 'text-xs text-slate-400 mt-1');
  if (job.location) facts.append(jobIcon('fas fa-location-dot text-cyan-400 mr-1'), document.createTextNode(` ${job.location}`));
  if (job.location && job.experience) facts.append(document.createTextNode('  •  '));
  if (job.experience) facts.append(jobIcon('fas fa-briefcase text-indigo-400 mr-1'), document.createTextNode(` ${job.experience}`));
  heading.append(facts);

  top.append(metaRow, heading);
  if (job.summary) top.append(jobEl('p', 'text-xs text-slate-300 leading-relaxed', job.summary));

  const skills = Array.isArray(job.skills) ? job.skills.filter(Boolean) : [];
  if (skills.length) {
    const tags = jobEl('div', 'flex flex-wrap gap-1.5 pt-1');
    skills.forEach(s => tags.append(jobEl('span', 'px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300', s)));
    top.append(tags);
  }

  const footer = jobEl('div', 'pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4');
  const statusWrap = jobEl('div', 'space-y-1');
  const status = jobEl('span', 'text-xs text-emerald-400 font-semibold block');
  status.append(jobIcon('fas fa-circle text-[8px] mr-1.5'), document.createTextNode(job.status || 'Accepting Applications'));
  statusWrap.append(status);
  if (job.closing_date) {
    const d = new Date(`${job.closing_date}T00:00:00`);
    if (!isNaN(d)) {
      statusWrap.append(jobEl('span', 'text-[11px] text-slate-400 block',
        `Apply by ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`));
    }
  }
  const apply = jobEl('button', 'px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs shadow-md transition-all', 'Apply for Role →');
  apply.type = 'button';
  apply.addEventListener('click', () => {
    if (typeof window.openApplyModal === 'function') window.openApplyModal(`${job.title}${reference}`);
  });
  footer.append(statusWrap, apply);

  card.append(top, footer);
  return card;
}

/* Google only accepts JobPosting data with a real posting date, so jobs
   without date_posted are simply left out of the structured data. */
function buildJobPostingLd(job) {
  if (!job.date_posted) return null;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: [job.summary, job.skills && job.skills.length ? `Skills: ${job.skills.join(', ')}` : '']
      .filter(Boolean).join(' '),
    datePosted: job.date_posted,
    hiringOrganization: { '@type': 'Organization', name: 'Nellys Tech Pvt. Ltd.', sameAs: 'https://nellystech.in' },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'J-1A, TC 9/479(1) 23/2773, Jawahar Nagar, Kowdiar',
        addressLocality: 'Thiruvananthapuram',
        addressRegion: 'Kerala',
        postalCode: '695003',
        addressCountry: 'IN'
      }
    }
  };
  if (job.reference) ld.identifier = { '@type': 'PropertyValue', name: 'Nellys Tech', value: job.reference };
  if (JOB_EMPLOYMENT_TYPES[job.employment_type]) ld.employmentType = JOB_EMPLOYMENT_TYPES[job.employment_type];
  if (job.closing_date) ld.validThrough = `${job.closing_date}T23:59:59+05:30`;
  return ld;
}

async function initJobsBoard() {
  const grid = document.querySelector('[data-jobs-source]');
  if (!grid) return;

  const setStatus = (message, withApply) => {
    grid.replaceChildren();
    const box = jobEl('div', 'lg:col-span-2 text-center py-12 glass-panel rounded-3xl border border-slate-800');
    box.append(jobEl('p', 'text-sm text-slate-300 mb-4', message));
    if (withApply) {
      const btn = jobEl('button', 'px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs', 'Submit an Open Application');
      btn.type = 'button';
      btn.addEventListener('click', () => window.openApplyModal && window.openApplyModal('General / Open Application'));
      box.append(btn);
    }
    grid.append(box);
    grid.setAttribute('aria-busy', 'false');
  };

  let jobs;
  try {
    // no-cache: always revalidate so edits made in the content editor show up on the next visit
    const res = await fetch(grid.dataset.jobsSource, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    jobs = await res.json();
    if (!Array.isArray(jobs)) throw new Error('jobs.json must contain a list');
  } catch (err) {
    console.error('Could not load jobs:', err);
    setStatus('We could not load the job list right now. Please refresh, or email your CV to contact@nellystech.in.', true);
    return;
  }

  const today = new Date();
  const live = jobs.filter(job => isJobLive(job, today));

  // Counts: hero stat, "All" pill and each department pill (empty departments are hidden)
  document.querySelectorAll('[data-jobs-count]').forEach(n => { n.textContent = String(live.length); });
  document.querySelectorAll('[data-dept-count]').forEach(n => {
    const key = n.dataset.deptCount;
    const count = key === 'all' ? live.length : live.filter(j => j.department === key).length;
    n.textContent = `(${count})`;
    const btn = n.closest('[data-dept-btn]');
    if (btn && key !== 'all') btn.hidden = count === 0;
  });

  if (!live.length) {
    setStatus('There are no open positions right now. We still read every open application.', true);
    return;
  }

  grid.replaceChildren(...live.map(buildJobCard));
  grid.setAttribute('aria-busy', 'false');

  live.map(buildJobPostingLd).filter(Boolean).forEach(ld => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
    document.head.appendChild(script);
  });

  // Re-apply any search text or department filter the visitor already chose
  if (typeof window.filterJobs === 'function') window.filterJobs();
}


/* ── SAFE URL HELPER FOR CMS-MANAGED LINKS & IMAGES ─────────── */
function safeCmsUrl(raw, allowRelative = true) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (allowRelative && (trimmed.startsWith('/') || trimmed.startsWith('assets/') || trimmed.startsWith('../assets/'))) {
    return trimmed;
  }
  return '';
}

async function fetchCmsJson(sourceUrl) {
  const res = await fetch(sourceUrl, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Expected a JSON array');
  return data;
}

/* ── DIVISIONS BOARD (leadership page) ─────────────────────── */
async function initDivisionsBoard() {
  const grid = document.querySelector('[data-divisions-source]');
  if (!grid) return;

  let items;
  try {
    items = await fetchCmsJson(grid.dataset.divisionsSource);
  } catch (err) {
    console.error('Could not load divisions:', err);
    return;
  }

  const live = items.filter(d => d && d.published !== false && d.title);
  if (!live.length) return;

  const allowedAccents = new Set(['cyan', 'indigo', 'emerald', 'amber', 'purple', 'rose']);
  const cards = live.map((div, idx) => {
    const c = allowedAccents.has(div.accent) ? div.accent : 'cyan';
    const card = jobEl('div', `p-7 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4 hover:border-${c}-500/50 transition-all reveal-on-scroll is-revealed`);
    card.style.transitionDelay = `${(idx % 4) * 80}ms`;

    const topRow = jobEl('div', 'flex items-center justify-between');
    const iconBox = jobEl('div', `w-11 h-11 rounded-xl bg-${c}-500/10 text-${c}-400 flex items-center justify-center text-lg`);
    const iconCls = /^fa-[a-z0-9-]+$/i.test(div.icon || '') ? div.icon : 'fa-layer-group';
    iconBox.append(jobIcon(`fas ${iconCls}`));
    topRow.append(iconBox);
    if (div.services_range) {
      topRow.append(jobEl('span', `text-[11px] font-mono text-${c}-400 uppercase tracking-wider`, div.services_range));
    }

    card.append(topRow, jobEl('h3', 'text-xl font-bold text-white', div.title));
    if (div.description) card.append(jobEl('p', 'text-xs text-slate-300 leading-relaxed', div.description));
    if (div.highlights) {
      card.append(jobEl('div', `pt-3 border-t border-slate-800 text-[11px] text-${c}-400 font-semibold`, div.highlights));
    }
    return card;
  });

  grid.replaceChildren(...cards);
}

/* ── TEAM MEMBERS BOARD (leadership page) ──────────────────── */
async function initTeamBoard() {
  const grid = document.querySelector('[data-team-source]');
  if (!grid) return;

  let items;
  try {
    items = await fetchCmsJson(grid.dataset.teamSource);
  } catch (err) {
    console.error('Could not load team members:', err);
    return;
  }

  const live = items.filter(m => m && m.published !== false && m.name && m.role);
  const section = grid.closest('section');
  if (!live.length) {
    if (section) section.hidden = true;
    return;
  }

  const cards = live.map((m, idx) => {
    const card = jobEl('article', 'glass-panel p-6 rounded-2xl border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between gap-4 reveal-on-scroll is-revealed');
    card.style.transitionDelay = `${(idx % 6) * 80}ms`;

    const header = jobEl('div', 'flex items-center gap-4');
    const photoUrl = safeCmsUrl(m.photo);
    if (photoUrl) {
      const img = document.createElement('img');
      const isNestedPage = !!document.querySelector('script[src*="../js/global.js"]');
      img.src = photoUrl.startsWith('/') && isNestedPage ? `..${photoUrl}` : photoUrl;
      img.alt = m.name;
      img.loading = 'lazy';
      img.className = 'w-14 h-14 rounded-2xl object-cover border border-slate-700 shrink-0';
      header.append(img);
    } else {
      const avatar = jobEl('div', 'w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-bold text-lg shrink-0',
        m.name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase());
      header.append(avatar);
    }

    const titleWrap = jobEl('div');
    titleWrap.append(jobEl('h3', 'text-lg font-bold text-white leading-snug', m.name));
    titleWrap.append(jobEl('p', 'text-xs font-semibold text-cyan-400', m.role));
    if (m.department) titleWrap.append(jobEl('p', 'text-[11px] text-slate-400 mt-0.5', m.department));
    header.append(titleWrap);

    card.append(header);
    if (m.bio) card.append(jobEl('p', 'text-xs text-slate-300 leading-relaxed', m.bio));

    const linkedinUrl = safeCmsUrl(m.linkedin, false);
    if (linkedinUrl) {
      const link = jobEl('a', 'inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 pt-2 border-t border-slate-800/80', 'LinkedIn Profile →');
      link.href = linkedinUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      card.append(link);
    }
    return card;
  });

  grid.replaceChildren(...cards);
  if (section) section.hidden = false;
}

/* ── PROJECTS / CASE STUDIES BOARD (home page) ─────────────── */
async function initProjectsBoard() {
  const grid = document.querySelector('[data-projects-source]');
  if (!grid) return;

  let items;
  try {
    items = await fetchCmsJson(grid.dataset.projectsSource);
  } catch (err) {
    console.error('Could not load projects:', err);
    return;
  }

  const live = items.filter(p => p && p.published !== false && p.title);
  const section = grid.closest('section');
  if (!live.length) {
    if (section) section.hidden = true;
    return;
  }

  const cards = live.map((proj, idx) => {
    const card = jobEl('article', 'glass-panel rounded-3xl border border-slate-800 hover:border-cyan-500/40 transition-all overflow-hidden flex flex-col justify-between reveal-on-scroll is-revealed');
    card.style.transitionDelay = `${(idx % 6) * 80}ms`;

    const coverUrl = safeCmsUrl(proj.cover_image);
    if (coverUrl) {
      const img = document.createElement('img');
      img.src = coverUrl.startsWith('/') ? coverUrl.slice(1) : coverUrl;
      img.alt = proj.title;
      img.loading = 'lazy';
      img.className = 'w-full h-44 object-cover border-b border-slate-800';
      card.append(img);
    }

    const body = jobEl('div', 'p-6 space-y-3 flex-1 flex flex-col justify-between');
    const top = jobEl('div', 'space-y-2.5');
    const meta = jobEl('div', 'flex flex-wrap items-center justify-between gap-2');
    if (proj.industry) {
      meta.append(jobEl('span', 'px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20', proj.industry));
    }
    if (proj.completed_date) {
      meta.append(jobEl('span', 'text-[11px] font-mono text-slate-400', proj.completed_date));
    }
    top.append(meta, jobEl('h3', 'text-xl font-bold text-white', proj.title));
    if (proj.client) top.append(jobEl('p', 'text-xs font-semibold text-indigo-400', `Client: ${proj.client}`));
    if (proj.summary) top.append(jobEl('p', 'text-xs text-slate-300 leading-relaxed', proj.summary));
    if (proj.outcome) {
      const outBox = jobEl('div', 'p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-emerald-400 font-semibold');
      outBox.append(jobIcon('fas fa-chart-line mr-1.5'), document.createTextNode(proj.outcome));
      top.append(outBox);
    }

    body.append(top);

    const services = Array.isArray(proj.services_used) ? proj.services_used.filter(Boolean) : [];
    const liveUrl = safeCmsUrl(proj.live_url, false);
    if (services.length || liveUrl) {
      const footer = jobEl('div', 'pt-4 mt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2');
      if (services.length) {
        const pills = jobEl('div', 'flex flex-wrap gap-1.5');
        services.slice(0, 3).forEach(s => pills.append(jobEl('span', 'px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300', s)));
        footer.append(pills);
      }
      if (liveUrl) {
        const a = jobEl('a', 'text-xs font-semibold text-cyan-400 hover:text-cyan-300', 'View Case Study →');
        a.href = liveUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        footer.append(a);
      }
      body.append(footer);
    }

    card.append(body);
    return card;
  });

  grid.replaceChildren(...cards);
  if (section) section.hidden = false;
}

/* ── TESTIMONIALS BOARD (home page) ────────────────────────── */
async function initTestimonialsBoard() {
  const grid = document.querySelector('[data-testimonials-source]');
  if (!grid) return;

  let items;
  try {
    items = await fetchCmsJson(grid.dataset.testimonialsSource);
  } catch (err) {
    console.error('Could not load testimonials:', err);
    return;
  }

  // Only render testimonials that are published AND have explicit client permission confirmed
  const live = items.filter(t => t && t.published !== false && t.permission_confirmed === true && t.quote && t.author_name);
  const section = grid.closest('section');
  if (!live.length) {
    if (section) section.hidden = true;
    return;
  }

  const cards = live.map((t, idx) => {
    const card = jobEl('figure', 'glass-panel p-6 sm:p-7 rounded-3xl border border-slate-800 flex flex-col justify-between gap-5 reveal-on-scroll is-revealed');
    card.style.transitionDelay = `${(idx % 6) * 80}ms`;

    const quoteWrap = jobEl('blockquote', 'text-sm text-slate-200 leading-relaxed');
    quoteWrap.append(jobIcon('fas fa-quote-left text-cyan-400 mr-2'), document.createTextNode(t.quote));

    const cap = jobEl('figcaption', 'pt-4 border-t border-slate-800/80 flex items-center gap-3');
    const photoUrl = safeCmsUrl(t.author_photo);
    if (photoUrl) {
      const img = document.createElement('img');
      img.src = photoUrl.startsWith('/') ? photoUrl.slice(1) : photoUrl;
      img.alt = t.author_name;
      img.loading = 'lazy';
      img.className = 'w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0';
      cap.append(img);
    }
    const info = jobEl('div');
    info.append(jobEl('div', 'text-sm font-bold text-white', t.author_name));
    const roleLine = [t.author_role, t.company].filter(Boolean).join(', ');
    if (roleLine) info.append(jobEl('div', 'text-xs text-slate-400', roleLine));
    cap.append(info);

    card.append(quoteWrap, cap);
    return card;
  });

  grid.replaceChildren(...cards);
  if (section) section.hidden = false;
}
