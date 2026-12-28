(function () {
  'use strict';

  UI.onReady(() => {
    const filterForm = document.getElementById('explore-filters');
    const filterSheet = document.getElementById('filter-sheet');
    const backdrop = document.getElementById('filter-backdrop');
    const openFilters = document.getElementById('open-filters');
    const closeFilters = document.getElementById('close-filters');
    const results = document.getElementById('explore-results');
    const info = document.getElementById('explore-results-info');
    const more = document.getElementById('explore-more');
    const categorySelect = document.getElementById('filter-category');
    const searchInput = document.getElementById('explore-keyword');
    const sortSelect = document.getElementById('explore-sort');
    const viewButtons = document.querySelectorAll('[data-view]');
    const { escapeHtml, eventCard, skeletonCards, emptyState, icon } = UI;
    const state = {
      search: UI.param('search') || '',
      category: UI.param('category') || '',
      dateFrom: UI.param('dateFrom') || '',
      dateTo: UI.param('dateTo') || '',
      minPrice: UI.param('minPrice') || '',
      maxPrice: UI.param('maxPrice') || '',
      location: UI.param('location') || '',
      free: UI.param('free') === 'true',
      sort: UI.param('sort') || 'date_asc',
      page: 1,
      view: 'grid',
    };
    const limit = 9;
    let requestId = 0;

    function syncFields() {
      searchInput.value = state.search;
      categorySelect.value = state.category;
      filterForm.elements.dateFrom.value = state.dateFrom;
      filterForm.elements.dateTo.value = state.dateTo;
      filterForm.elements.minPrice.value = state.minPrice;
      filterForm.elements.maxPrice.value = state.maxPrice;
      filterForm.elements.location.value = state.location;
      filterForm.elements.free.checked = state.free;
      sortSelect.value = state.sort;
    }

    function setSheetOpen(open) {
      filterSheet.classList.toggle('is-open', open);
      backdrop.hidden = !open;
      openFilters.setAttribute('aria-expanded', String(open));
      if (open) {
        filterSheet.setAttribute('role', 'dialog');
        filterSheet.setAttribute('aria-modal', 'true');
        closeFilters.focus();
      } else {
        filterSheet.removeAttribute('role');
        filterSheet.removeAttribute('aria-modal');
        if (openFilters) openFilters.focus();
      }
    }

    function filterValues() {
      return {
        search: state.search,
        category: state.category,
        dateFrom: state.dateFrom,
        dateTo: state.dateTo,
        minPrice: state.minPrice,
        maxPrice: state.maxPrice,
        location: state.location,
        free: state.free ? 'true' : '',
        sort: state.sort,
      };
    }

    function syncUrl() {
      const params = new URLSearchParams();
      Object.entries(filterValues()).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });
      const query = params.toString();
      history.replaceState(null, '', query ? `?${query}` : location.pathname);
    }

    async function loadResults({ append = false, scroll = false } = {}) {
      const currentRequest = ++requestId;
      syncUrl();
      if (!append) {
        results.innerHTML = skeletonCards(6);
        info.textContent = 'Loading events…';
      }
      more.disabled = true;
      try {
        const response = await API.events.list({ ...filterValues(), page: state.page, limit });
        if (currentRequest !== requestId) return;
        const { data, meta } = response;
        if (!data.length && !append) {
          results.innerHTML = `<div class="explore-empty">${emptyState({
            iconName: 'search',
            title: 'No events found',
            text: 'Try adjusting your filters or search for something else.',
          })}</div>`;
          info.textContent = 'No results';
          more.hidden = true;
          return;
        }
        if (append) results.insertAdjacentHTML('beforeend', data.map(eventCard).join(''));
        else results.innerHTML = data.map(eventCard).join('');
        info.textContent = `Showing ${Math.min(meta.page * meta.limit, meta.total)} of ${meta.total} event${meta.total === 1 ? '' : 's'}`;
        more.hidden = meta.page >= meta.totalPages;
        more.disabled = false;
        if (scroll) document.getElementById('all-events').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        if (currentRequest !== requestId) return;
        results.innerHTML = `<div class="explore-empty">${emptyState({
          iconName: 'alert',
          title: 'We couldn’t load events',
          text: err.message,
          actionHtml: '<button type="button" class="btn btn-primary" id="retry-results">Try again</button>',
        })}</div>`;
        info.textContent = '';
        more.hidden = true;
        const retry = document.getElementById('retry-results');
        if (retry) retry.addEventListener('click', () => loadResults({ append }));
      }
    }

    function renderEvents(hostId, items, title) {
      const host = document.getElementById(hostId);
      host.innerHTML = items.length
        ? items.map(eventCard).join('')
        : `<div class="explore-empty">${emptyState({ iconName: 'calendar', title, text: 'Check back soon as new events are added.' })}</div>`;
    }

    function renderCategories(categories, counts) {
      const countByName = new Map(counts.map((item) => [item.category, item.count]));
      const iconByName = {
        Music: 'music',
        Technology: 'monitor',
        Business: 'briefcase',
        Sports: 'activity',
        'Arts & Culture': 'palette',
        'Food & Drink': 'coffee',
        Education: 'book',
        Community: 'users',
      };
      document.getElementById('explore-categories').innerHTML = categories.map((category) => `
        <a class="category-tile" href="explore.html?category=${encodeURIComponent(category)}">
          <span class="category-icon">${icon(iconByName[category] || 'ticket', 22)}</span>
          <span class="category-name">${escapeHtml(category)}</span>
          <span class="category-count">${countByName.get(category) || 0} upcoming</span>
        </a>`).join('');
      categorySelect.innerHTML = '<option value="">All categories</option>';
      categorySelect.insertAdjacentHTML('beforeend', categories.map((category) =>
        `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
      ).join(''));
      categorySelect.value = state.category;
    }

    async function loadCurated() {
      ['explore-featured', 'explore-trending', 'explore-week', 'explore-free'].forEach((id) => {
        document.getElementById(id).innerHTML = skeletonCards(3);
      });
      try {
        const [curated, categoryResponse, freeResponse] = await Promise.all([
          API.events.explore(),
          API.events.categories(),
          API.events.list({ free: 'true', limit: 6, sort: 'date_asc' }),
        ]);
        renderEvents('explore-featured', curated.data.featured, 'No featured events yet');
        renderEvents('explore-trending', curated.data.trending, 'Nothing trending just yet');
        renderEvents('explore-week', curated.data.thisWeek, 'No events scheduled this week');
        renderEvents('explore-free', freeResponse.data, 'No free events coming up');
        renderCategories(categoryResponse.data, curated.data.categoryCounts);
      } catch (err) {
        const retryHtml = '<button type="button" class="btn btn-primary" data-retry-curated>Try again</button>';
        ['explore-featured', 'explore-trending', 'explore-week', 'explore-free', 'explore-categories'].forEach((id) => {
          document.getElementById(id).innerHTML = emptyState({ iconName: 'alert', title: 'Couldn’t load recommendations', text: err.message, actionHtml: retryHtml });
        });
      }
    }

    document.addEventListener('click', (event) => {
      const retry = event.target.closest('[data-retry-curated]');
      if (retry) loadCurated();
      const quick = event.target.closest('[data-quick], [data-category]');
      if (!quick) return;
      state.page = 1;
      if (quick.dataset.quick === 'free') {
        state.free = true;
        state.minPrice = '';
        state.maxPrice = '';
      } else if (quick.dataset.quick === 'today') {
        const today = new Date();
        const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        state.dateFrom = date;
        state.dateTo = date;
      } else if (quick.dataset.quick === 'weekend') {
        const today = new Date();
        const saturday = new Date(today);
        saturday.setDate(today.getDate() + (today.getDay() === 0 ? 0 : (6 - today.getDay() + 7) % 7));
        const sunday = new Date(saturday);
        if (today.getDay() !== 0) sunday.setDate(saturday.getDate() + 1);
        const fmt = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        state.dateFrom = fmt(saturday);
        state.dateTo = fmt(sunday);
      } else if (quick.dataset.category) {
        state.category = quick.dataset.category;
      }
      syncFields();
      loadResults({ scroll: true });
    });

    document.getElementById('explore-search').addEventListener('submit', (event) => {
      event.preventDefault();
      state.search = searchInput.value.trim();
      state.page = 1;
      loadResults({ scroll: true });
    });
    filterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      state.category = categorySelect.value;
      state.dateFrom = filterForm.elements.dateFrom.value;
      state.dateTo = filterForm.elements.dateTo.value;
      state.minPrice = filterForm.elements.minPrice.value;
      state.maxPrice = filterForm.elements.maxPrice.value;
      state.location = filterForm.elements.location.value.trim();
      state.free = filterForm.elements.free.checked;
      state.page = 1;
      setSheetOpen(false);
      loadResults({ scroll: true });
    });
    document.getElementById('reset-filters').addEventListener('click', () => {
      state.category = '';
      state.dateFrom = '';
      state.dateTo = '';
      state.minPrice = '';
      state.maxPrice = '';
      state.location = '';
      state.free = false;
      state.page = 1;
      syncFields();
      loadResults();
    });
    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      state.page = 1;
      loadResults();
    });
    more.addEventListener('click', () => {
      state.page += 1;
      loadResults({ append: true });
    });
    viewButtons.forEach((button) => button.addEventListener('click', () => {
      state.view = button.dataset.view;
      viewButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      results.classList.toggle('event-list-view', state.view === 'list');
    }));
    openFilters.addEventListener('click', () => setSheetOpen(true));
    closeFilters.addEventListener('click', () => setSheetOpen(false));
    backdrop.addEventListener('click', () => setSheetOpen(false));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && filterSheet.classList.contains('is-open')) setSheetOpen(false);
      if (event.key !== 'Tab' || !filterSheet.classList.contains('is-open')) return;
      const focusable = filterSheet.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled])');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    syncFields();
    loadCurated();
    loadResults();
  });
})();
