/**
 * Shared UI helpers (window.UI): navbar/footer, icons, formatting, toasts, dialogs, event cards.
 * Loaded on every page after api.js.
 */
(function () {
  'use strict';

  const CONFIG = { currency: 'USD', locale: 'en-US', brand: 'Bookvent', maxTickets: 10 };
  const brandMarkup = (className = '') => `
    <a class="brand ${className}" href="index.html" aria-label="${CONFIG.brand} home">
      <img class="brand-mark" src="images/bookvent-mark.svg" alt="">
      <span class="brand-lockup">
        <span class="brand-wordmark"><span class="brand-book">Book</span><span class="brand-vent">vent</span></span>
        <span class="brand-tagline">Book your event</span>
      </span>
    </a>`;

  /* ---------- Icons (inline SVG, inherit text color) ---------- */
  const ICON_PATHS = {
    calendar: '<path d="M8 2v4M16 2v4M3 10h18"/><rect x="3" y="4" width="18" height="18" rx="2"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    heartFilled: '<path fill="currentColor" d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    facebook: '<path d="M15 3h-2a4 4 0 0 0-4 4v2H7v4h2v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h1z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.8 1.8 0 0 1 1.3-3.1H19a2 2 0 0 0 2-2A9 9 0 0 0 12 3Z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="10" cy="7.5" r=".8"/><circle cx="15" cy="8" r=".8"/>',
    coffee: '<path d="M4 9h14v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM18 11h1a2 2 0 1 1 0 4h-1M7 4v2M12 4v2M17 4v2"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22zM4 5.5v16.5M8 7h8M8 11h8"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.7 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.7 3.6M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.7 6.8-4.4M8.6 13.3l6.8 4.4"/>',
    dollar: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };

  const icon = (name, size = 18, cls = '') =>
    `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;

  /* ---------- Helpers ---------- */
  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const fmtDate = (iso) =>
    new Date(iso).toLocaleDateString(CONFIG.locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const fmtTime = (iso) =>
    new Date(iso).toLocaleTimeString(CONFIG.locale, { hour: 'numeric', minute: '2-digit' });
  const fmtMoney = (n) =>
    Number(n) > 0 ? new Intl.NumberFormat(CONFIG.locale, { style: 'currency', currency: CONFIG.currency }).format(n) : 'Free';

  const param = (key) => new URLSearchParams(location.search).get(key);
  const onReady = (fn) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn());
  const debounce = (fn, ms = 300) => {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  };

  function getFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem('bookvent_favorites') || '[]');
      return Array.isArray(saved) ? saved.map(String) : [];
    } catch {
      return [];
    }
  }

  const isFavorite = (id) => getFavorites().includes(String(id));

  function toggleFavorite(id) {
    const favorites = getFavorites();
    const key = String(id);
    const active = !favorites.includes(key);
    const updated = active ? [...favorites, key] : favorites.filter((item) => item !== key);
    localStorage.setItem('bookvent_favorites', JSON.stringify(updated));
    return active;
  }

  /** Only allows redirects to a page in this site (e.g. "booking.html?event=3"), never to other websites. */
  const safeRedirect = (value) => (value && /^[\w-]+\.html(\?[\w=&%.\-]*)?$/i.test(value) ? value : null);

  const isEnded = (ev) => new Date(ev.event_date) <= new Date();

  const TITLE_IMAGE_RULES = [
    [/\b(jazz|concert|music|band|dj)\b/i, 'music'],
    [/\b(web|technology|data science|coding|developer)\b/i, 'technology'],
    [/\b(startup|founder|entrepreneur|business)\b/i, 'business'],
    [/\b(run|race|fitness|sports)\b/i, 'sports'],
    [/\b(art|gallery|culture)\b/i, 'arts-culture'],
    [/\b(food|drink|cuisine|restaurant)\b/i, 'food-drink'],
    [/\bfestival\b/i, 'festival'],
    [/\b(community|clean-up|cleanup|neighborhood)\b/i, 'festival'],
  ];
  const CATEGORY_IMAGES = {
    'arts & culture': 'arts-culture',
    business: 'business',
    community: 'festival',
    education: 'technology',
    'food & drink': 'food-drink',
    music: 'music',
    sports: 'sports',
    technology: 'technology',
  };

  function eventImageUrl(ev) {
    if (ev.image_url) return ev.image_url;
    const title = String(ev.title || '');
    const titleMatch = TITLE_IMAGE_RULES.find(([pattern]) => pattern.test(title));
    const category = String(ev.category || '').trim().toLowerCase();
    const imageName = (titleMatch && titleMatch[1]) || CATEGORY_IMAGES[category];
    return imageName ? `images/events/${imageName}.jpg` : '';
  }

  function seatsInfo(ev) {
    const left = ev.available_seats;
    if (isEnded(ev)) return { label: 'Ended', cls: 'ended', left };
    if (left <= 0) return { label: 'Sold out', cls: 'sold', left };
    const low = left <= Math.max(5, Math.ceil(ev.capacity * 0.1));
    return { label: low ? `Only ${left} left` : `${left} seats left`, cls: low ? 'low' : 'ok', left };
  }

  /* ---------- Toasts ---------- */
  function toast(message, type = 'info', timeout = 4500) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      wrap.setAttribute('role', 'status');
      wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `${icon(type === 'error' ? 'alert' : 'checkCircle', 20)}<span>${escapeHtml(message)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 300);
    }, timeout);
  }

  /* ---------- Confirm dialog ---------- */
  function confirmDialog({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger = false }) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'modal modal-sm';
      dlg.innerHTML = `
        <div class="modal-body">
          <h2 class="modal-title">${escapeHtml(title)}</h2>
          <p class="muted" style="margin:10px 0 0">${escapeHtml(message)}</p>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-secondary" data-act="cancel">${escapeHtml(cancelText)}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="ok">${escapeHtml(confirmText)}</button>
        </div>`;
      document.body.appendChild(dlg);
      let result = false;
      dlg.addEventListener('click', (e) => {
        const act = e.target.closest('[data-act]');
        if (act && act.dataset.act === 'ok') { result = true; dlg.close(); }
        else if ((act && act.dataset.act === 'cancel') || e.target === dlg) dlg.close();
      });
      dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
      dlg.showModal();
    });
  }

  /* ---------- Quantity stepper ---------- */
  function stepper(root, { min = 1, max = 10, value = 1, onChange } = {}) {
    let maxValue = max;
    let current = Math.min(maxValue, Math.max(min, value));
    root.classList.add('stepper');
    root.innerHTML = `
      <button type="button" class="stepper-btn" data-dir="-1" aria-label="Decrease quantity">${icon('minus', 16)}</button>
      <output class="stepper-value" aria-live="polite"></output>
      <button type="button" class="stepper-btn" data-dir="1" aria-label="Increase quantity">${icon('plus', 16)}</button>`;
    const out = root.querySelector('output');
    const [dec, inc] = root.querySelectorAll('button');
    const paint = () => {
      out.textContent = current;
      dec.disabled = current <= min;
      inc.disabled = current >= maxValue;
    };
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('.stepper-btn');
      if (!btn || btn.disabled) return;
      current = Math.min(maxValue, Math.max(min, current + Number(btn.dataset.dir)));
      paint();
      if (onChange) onChange(current);
    });
    paint();
    return { get: () => current };
  }

  /* ---------- Event card + skeletons ---------- */
  function thumb(ev, cls = '') {
    const imageUrl = eventImageUrl(ev);
    const img = imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';
    return `<div class="thumb ${cls}" data-cat="${escapeHtml(ev.category)}">${icon('ticket', 44, 'thumb-icon')}${img}</div>`;
  }

  function eventCard(ev) {
    const d = new Date(ev.event_date);
    const s = seatsInfo(ev);
    const imageUrl = eventImageUrl(ev);
    const day = d.toLocaleDateString(CONFIG.locale, { day: 'numeric' });
    const mon = d.toLocaleDateString(CONFIG.locale, { month: 'short' });
    const free = Number(ev.price) <= 0;
    const eventUrl = `event-detail.html?id=${encodeURIComponent(String(ev.id))}`;
    const favorite = isFavorite(ev.id);
    return `
      <article class="event-card">
        <div class="event-card-media">
          <a class="event-card-link" href="${eventUrl}" aria-label="${escapeHtml(ev.title)}">
          <div class="thumb event-card-thumb" data-cat="${escapeHtml(ev.category)}">
            ${icon('ticket', 44, 'thumb-icon')}
            ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
            <span class="date-chip"><b>${day}</b><small>${mon}</small></span>
            <span class="badge">${escapeHtml(ev.category)}</span>
          </div>
          </a>
          <button type="button" class="favorite-btn${favorite ? ' active' : ''}" data-favorite="${escapeHtml(ev.id)}" data-title="${escapeHtml(ev.title)}"
            aria-pressed="${favorite}" aria-label="${favorite ? 'Remove' : 'Add'} ${escapeHtml(ev.title)} ${favorite ? 'from' : 'to'} favorites">
            ${icon(favorite ? 'heartFilled' : 'heart', 19)}
          </button>
        </div>
        <a class="event-card-body event-card-link" href="${eventUrl}">
          <h3>${escapeHtml(ev.title)}</h3>
          <p class="meta">${icon('clock', 16)}<span>${fmtDate(ev.event_date)} · ${fmtTime(ev.event_date)}</span></p>
          <p class="meta">${icon('pin', 16)}<span>${escapeHtml(ev.location)}</span></p>
          <div class="event-card-foot">
            <span class="price ${free ? 'free' : ''}">${fmtMoney(ev.price)}</span>
            <span class="seats ${s.cls}">${s.label}</span>
          </div>
        </a>
      </article>`;
  }

  const skeletonCards = (n = 6) =>
    Array.from({ length: n }, () => `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton"></div>
        <div class="lines"><div class="skeleton" style="width:80%"></div><div class="skeleton" style="width:60%"></div><div class="skeleton" style="width:45%"></div></div>
      </div>`).join('');

  const emptyState = ({ iconName = 'search', title, text = '', actionHtml = '' }) => `
    <div class="empty">
      <div class="empty-icon">${icon(iconName, 28)}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(text)}</p>
      ${actionHtml}
    </div>`;

  /* ---------- Header / footer ---------- */
  function renderHeader() {
    const host = document.getElementById('site-header');
    if (!host) return;
    const user = Auth.getUser();
    const logged = Auth.isLoggedIn();
    const page = location.pathname.split('/').pop() || 'index.html';
    const link = (href, label) => {
      const current = page === href
        || (href === 'index.html' && page === '')
        || (href === 'explore.html' && page === 'event-detail.html');
      return `<li><a href="${href}" ${current ? 'aria-current="page"' : ''}>${label}</a></li>`;
    };

    const actions = logged
      ? `<span class="nav-user"><span class="avatar" aria-hidden="true">${escapeHtml((user.name || '?').charAt(0).toUpperCase())}</span><span>${escapeHtml(user.name.split(' ')[0])}</span></span>
         <button type="button" class="btn btn-secondary btn-sm" data-logout>${icon('logout', 16)} Log out</button>`
      : `<a class="btn btn-ghost" href="login.html">Log in</a><a class="btn btn-primary" href="register.html">Sign up</a>`;

    host.className = 'site-header';
    host.innerHTML = `
      <a class="skip-link" href="#main">Skip to content</a>
      <div class="container nav-inner">
        ${brandMarkup()}
        <button type="button" class="nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="nav-menu">${icon('menu', 22)}</button>
        <nav id="nav-menu" class="nav-menu" aria-label="Main">
          <ul class="nav-links">
            ${link('index.html', 'Home')}
            ${link('explore.html', 'Explore')}
            ${link('events.html', 'Events')}
            ${link('about.html', 'About')}
            ${link('contact.html', 'Contact')}
            ${logged ? link('booking.html', 'My bookings') : ''}
            ${Auth.isAdmin() ? link('admin.html', 'Admin') : ''}
          </ul>
          <div class="nav-actions">${actions}</div>
        </nav>
      </div>`;

    const toggle = host.querySelector('.nav-toggle');
    const menu = host.querySelector('.nav-menu');
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.innerHTML = icon(open ? 'x' : 'menu', 22);
    });
  }

  function renderFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;
    host.className = 'site-footer';
    host.innerHTML = `
      <div class="container footer-inner">
        <div>
          ${brandMarkup()}
          <p>Discover great events near you and book your tickets in seconds.</p>
        </div>
        <div><h4>Explore</h4><ul><li><a href="explore.html">Discover events</a></li><li><a href="events.html">All events</a></li><li><a href="booking.html">My bookings</a></li></ul></div>
        <div><h4>Company</h4><ul><li><a href="about.html">About Bookvent</a></li><li><a href="contact.html">Contact</a></li></ul></div>
        <div><h4>Support</h4><ul><li><a href="contact.html">Help center</a></li><li><a href="login.html">Log in</a></li><li><a href="register.html">Create account</a></li></ul></div>
        <div><h4>Follow</h4><div class="social-links">
          <a href="https://www.instagram.com/" aria-label="Instagram">${icon('instagram', 18)}</a>
          <a href="https://www.facebook.com/" aria-label="Facebook">${icon('facebook', 18)}</a>
        </div></div>
      </div>
      <div class="footer-bottom">© ${new Date().getFullYear()} ${CONFIG.brand}. All rights reserved.</div>`;
  }

  /** Redirects to the login page (and back afterwards) when nobody is logged in. */
  function requireAuth() {
    if (Auth.isLoggedIn()) return true;
    const here = location.pathname.split('/').pop() + location.search;
    location.replace(`login.html?redirect=${encodeURIComponent(here)}`);
    return false;
  }

  function init() {
    renderHeader();
    renderFooter();
    document.querySelectorAll('[data-icon]').forEach((el) => {
      el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 18);
    });
    const header = document.querySelector('.site-header');
    let scrollPending = false;
    if (header) {
      window.addEventListener('scroll', () => {
        if (scrollPending) return;
        scrollPending = true;
        requestAnimationFrame(() => {
          header.classList.toggle('is-compact', window.scrollY > 24);
          scrollPending = false;
        });
      }, { passive: true });
    }

    document.addEventListener('click', (e) => {
      const favoriteButton = e.target.closest('[data-favorite]');
      if (!favoriteButton) return;
      e.preventDefault();
      e.stopPropagation();
      try {
        const active = toggleFavorite(favoriteButton.dataset.favorite);
        document.querySelectorAll('[data-favorite]').forEach((button) => {
          if (button.dataset.favorite !== favoriteButton.dataset.favorite) return;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
          button.setAttribute('aria-label', `${active ? 'Remove' : 'Add'} ${button.dataset.title || 'event'} ${active ? 'from' : 'to'} favorites`);
          button.innerHTML = icon(active ? 'heartFilled' : 'heart', 19);
        });
      } catch {
        toast('Favorites could not be saved in this browser.', 'error');
      }
    });

    const goTop = document.createElement('button');
    goTop.type = 'button';
    goTop.className = 'back-to-top';
    goTop.setAttribute('aria-label', 'Back to top');
    goTop.innerHTML = icon('arrowUp', 18);
    document.body.appendChild(goTop);
    const updateTopButton = () => goTop.classList.toggle('visible', window.scrollY > 500);
    window.addEventListener('scroll', updateTopButton, { passive: true });
    updateTopButton();
    goTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12 });
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        el.classList.add('reveal');
        revealObserver.observe(el);
      });
    }
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-logout]')) {
        Auth.clear();
        location.href = 'index.html';
      }
    });
    // If an event image fails to load, drop it so the gradient placeholder shows instead.
    document.addEventListener('error', (e) => {
      if (e.target && e.target.tagName === 'IMG' && e.target.closest('.thumb')) e.target.remove();
    }, true);
  }

  window.UI = {
    CONFIG, icon, escapeHtml, fmtDate, fmtTime, fmtMoney, param, onReady, debounce, safeRedirect,
    isEnded, seatsInfo, toast, confirmDialog, stepper, thumb, eventCard, skeletonCards, emptyState, requireAuth,
    isFavorite,
  };

  onReady(init);
})();
