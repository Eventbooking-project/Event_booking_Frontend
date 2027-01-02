/**
 * Home page (featured events + category chips) and Events page (search, filter, sort, paging).
 */
(function () {
  'use strict';

  const page = document.body.dataset.page;
  if (page !== 'home' && page !== 'events') return;

  const { escapeHtml, eventCard, skeletonCards, emptyState, icon } = UI;

  const errorState = (retryId) =>
    emptyState({
      iconName: 'alert',
      title: 'We couldn’t load events',
      text: 'Please check your connection and make sure the server is running.',
      actionHtml: `<button type="button" class="btn btn-primary" id="${retryId}">Try again</button>`,
    });

  /* ------------------------------ Home ------------------------------ */
  async function initHome() {
    const grid = document.getElementById('featured-events');
    const chips = document.getElementById('category-chips');

    if (Auth.isLoggedIn()) {
      const cta = document.getElementById('cta-btn');
      if (cta) { cta.textContent = 'Browse events'; cta.href = 'events.html'; }
    }

    API.events.categories()
      .then((res) => {
        chips.innerHTML = res.data
          .map((c) => `<a class="chip" href="events.html?category=${encodeURIComponent(c)}">${escapeHtml(c)}</a>`)
          .join('');
      })
      .catch(() => { chips.innerHTML = ''; });

    const load = async () => {
      grid.innerHTML = skeletonCards(6);
      try {
        const res = await API.events.explore();
        grid.innerHTML = res.data.featured.length
          ? res.data.featured.map(eventCard).join('')
          : `<div style="grid-column:1/-1">${emptyState({ iconName: 'calendar', title: 'No upcoming events yet', text: 'Check back soon. New events are added regularly.' })}</div>`;
        if (grid.dataset.sliderBound) return;
        grid.dataset.sliderBound = 'true';
        const scrollCards = (direction) => {
          const card = grid.querySelector('.event-card');
          if (card) grid.scrollBy({ left: direction * (card.getBoundingClientRect().width + 24), behavior: 'smooth' });
        };
        document.getElementById('featured-prev').addEventListener('click', () => scrollCards(-1));
        document.getElementById('featured-next').addEventListener('click', () => scrollCards(1));
      } catch (err) {
        grid.innerHTML = `<div style="grid-column:1/-1">${errorState('retry-home')}</div>`;
        document.getElementById('retry-home').addEventListener('click', load);
      }
    };
    load();

  }

  /* ----------------------------- Events ----------------------------- */
  async function initEvents() {
    const grid = document.getElementById('event-grid');
    const info = document.getElementById('results-info');
    const pager = document.getElementById('pagination');
    const fSearch = document.getElementById('f-search');
    const fCategory = document.getElementById('f-category');
    const fSort = document.getElementById('f-sort');
    const fClear = document.getElementById('f-clear');
    const sampleEvents = window.BOOKVENT_SAMPLE_EVENTS || [];

    const state = {
      search: UI.param('search') || '',
      category: UI.param('category') || '',
      sort: UI.param('sort') || 'date_asc',
      page: Math.max(1, parseInt(UI.param('page'), 10) || 1),
    };
    const LIMIT = 9;
    let requestId = 0;

    fSearch.value = state.search;
    fSort.value = state.sort;
    document.getElementById('filters').addEventListener('submit', (e) => e.preventDefault());

    try {
      const cats = await API.events.categories();
      fCategory.insertAdjacentHTML(
        'beforeend',
        cats.data.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')
      );
      fCategory.value = state.category;
    } catch {
      const categories = [...new Set(sampleEvents.map((event) => event.category))].sort();
      fCategory.insertAdjacentHTML(
        'beforeend',
        categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('')
      );
      fCategory.value = state.category;
    }

    const syncUrl = () => {
      const q = new URLSearchParams();
      if (state.search) q.set('search', state.search);
      if (state.category) q.set('category', state.category);
      if (state.sort !== 'date_asc') q.set('sort', state.sort);
      if (state.page > 1) q.set('page', state.page);
      const qs = q.toString();
      history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    };

    const hasFilters = () => Boolean(state.search || state.category);

    function renderPager(meta) {
      if (meta.totalPages <= 1) { pager.innerHTML = ''; return; }
      const pages = [];
      const start = Math.max(1, Math.min(meta.page - 2, meta.totalPages - 4));
      const end = Math.min(meta.totalPages, start + 4);
      for (let p = start; p <= end; p++) {
        pages.push(`<button type="button" class="page-btn" data-page="${p}" ${p === meta.page ? 'aria-current="page"' : ''} aria-label="Page ${p}">${p}</button>`);
      }
      pager.innerHTML = `
        <button type="button" class="page-btn" data-page="${meta.page - 1}" ${meta.page <= 1 ? 'disabled' : ''}>${icon('arrowLeft', 16)} Prev</button>
        ${pages.join('')}
        <button type="button" class="page-btn" data-page="${meta.page + 1}" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next ${icon('arrowRight', 16)}</button>`;
    }

    function loadSampleEvents() {
      const term = state.search.toLowerCase();
      const filtered = sampleEvents.filter((event) => {
        const matchesCategory = !state.category || event.category === state.category;
        const matchesTerm = !term || `${event.title} ${event.description} ${event.location}`.toLowerCase().includes(term);
        return matchesCategory && matchesTerm;
      });
      const compareDate = (a, b) => new Date(a.event_date) - new Date(b.event_date);
      filtered.sort((a, b) => {
        if (state.sort === 'date_desc') return compareDate(b, a);
        if (state.sort === 'price_asc') return a.price - b.price || compareDate(a, b);
        if (state.sort === 'price_desc') return b.price - a.price || compareDate(a, b);
        return compareDate(a, b);
      });

      const totalPages = Math.max(1, Math.ceil(filtered.length / LIMIT));
      state.page = Math.min(state.page, totalPages);
      const fromIndex = (state.page - 1) * LIMIT;
      const events = filtered.slice(fromIndex, fromIndex + LIMIT);
      info.textContent = filtered.length
        ? `Showing ${fromIndex + 1}–${fromIndex + events.length} of ${filtered.length} sample events. Start the backend to book tickets.`
        : '';
      grid.innerHTML = events.length
        ? events.map(eventCard).join('')
        : `<div style="grid-column:1/-1">${emptyState({ iconName: 'search', title: 'No events match your search', text: 'Try another keyword or clear the filters.' })}</div>`;
      renderPager({ page: state.page, totalPages });
    }

    async function load({ scroll = false } = {}) {
      const myRequest = ++requestId;
      syncUrl();
      fClear.hidden = !hasFilters();
      grid.innerHTML = skeletonCards(6);
      pager.innerHTML = '';
      info.textContent = 'Loading events…';

      try {
        const res = await API.events.list({ ...state, limit: LIMIT });
        if (myRequest !== requestId) return; // a newer search replaced this one

        const { meta } = res;
        if (state.page > meta.totalPages) { state.page = meta.totalPages; return load(); }

        if (!res.data.length) {
          info.textContent = '';
          grid.innerHTML = `<div style="grid-column:1/-1">${emptyState({
            iconName: 'search',
            title: hasFilters() ? 'No events match your search' : 'No upcoming events yet',
            text: hasFilters() ? 'Try a different keyword or clear the filters.' : 'Please check back soon.',
            actionHtml: hasFilters() ? '<button type="button" class="btn btn-primary" id="empty-clear">Clear filters</button>' : '',
          })}</div>`;
          const btn = document.getElementById('empty-clear');
          if (btn) btn.addEventListener('click', clearFilters);
          return;
        }

        const from = (meta.page - 1) * meta.limit + 1;
        info.textContent = `Showing ${from}–${from + res.data.length - 1} of ${meta.total} event${meta.total === 1 ? '' : 's'}`;
        grid.innerHTML = res.data.map(eventCard).join('');
        renderPager(meta);
        if (scroll) document.querySelector('.toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        if (myRequest !== requestId) return;
        if (sampleEvents.length) {
          loadSampleEvents();
        } else {
          info.textContent = '';
          grid.innerHTML = `<div style="grid-column:1/-1">${errorState('retry-events')}</div>`;
          document.getElementById('retry-events').addEventListener('click', () => load());
        }
      }
    }

    function clearFilters() {
      state.search = '';
      state.category = '';
      state.page = 1;
      fSearch.value = '';
      fCategory.value = '';
      load();
    }

    fSearch.addEventListener('input', UI.debounce(() => {
      state.search = fSearch.value.trim();
      state.page = 1;
      load();
    }, 350));
    fCategory.addEventListener('change', () => { state.category = fCategory.value; state.page = 1; load(); });
    fSort.addEventListener('change', () => { state.sort = fSort.value; state.page = 1; load(); });
    fClear.addEventListener('click', clearFilters);
    pager.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-page]');
      if (!btn || btn.disabled) return;
      state.page = Number(btn.dataset.page);
      load({ scroll: true });
    });

    load();
  }

  UI.onReady(page === 'home' ? initHome : initEvents);
})();
