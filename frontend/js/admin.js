(function () {
  'use strict';

  const { escapeHtml, icon, fmtDate, fmtTime, fmtMoney } = UI;

  UI.onReady(async () => {
    if (!UI.requireAuth()) return;
    const root = document.getElementById('admin-root');

    if (!Auth.isAdmin()) {
      root.innerHTML = `<div class="denied">${UI.emptyState({
        iconName: 'shield',
        title: 'Admins only',
        text: 'You need an administrator account to view this page.',
        actionHtml: '<a class="btn btn-primary" href="events.html">Back to events</a>',
      })}</div>`;
      return;
    }

    let events = [];
    let bookings = [];
    let messages = [];
    let users = [];
    let categories = [];
    let tab = 'events';
    let activeNav = 'overview';
    let eventQuery = '';
    let bookingQuery = '';
    let messageQuery = '';
    let userQuery = '';

    const confirmed = () => bookings.filter((booking) => booking.status === 'confirmed');
    root.setAttribute('aria-busy', 'true');
    root.innerHTML = '<div class="skeleton" style="height:260px;margin:40px 24px;border-radius:18px" role="status" aria-label="Loading admin dashboard"></div>';

    async function load() {
      root.setAttribute('aria-busy', 'true');
      try {
        const [eventResult, bookingResult, categoryResult, messageResult, userResult] = await Promise.all([
          API.events.manageAll(),
          API.bookings.all(),
          API.events.categories(),
          API.contact.list(),
          API.users.list(),
        ]);
        events = eventResult.data;
        bookings = bookingResult.data;
        categories = categoryResult.data;
        messages = messageResult.data;
        users = userResult.data;
        render();
      } catch (error) {
        root.setAttribute('aria-busy', 'false');
        root.innerHTML = UI.emptyState({
          iconName: 'alert',
          title: 'We couldn’t load the dashboard',
          text: error.message,
          actionHtml: '<button type="button" class="btn btn-primary" id="retry">Try again</button>',
        });
      }
    }

    /* Track initial counter run so typing in search won't re-zero KPIs */
    let hasAnimatedStats = false;

    function statsHtml() {
      const upcoming = events.filter((e) => !UI.isEnded(e)).length;
      const tickets = confirmed().reduce((sum, b) => sum + b.quantity, 0);
      const revenue = confirmed().reduce((sum, b) => sum + (Number(b.total_price) || 0), 0);
      const customers = users.filter((u) => u.role === 'user').length;

      const stat = (ico, rawValue, displayValue, label, note, type = 'int') => `
        <div class="stat">
          <span class="ico">${icon(ico, 20)}</span>
          <div>
            <span class="stat-label">${label}</span>
            <strong data-count-to="${rawValue}" data-count-type="${type}">${displayValue}</strong>
            <small>${note}</small>
          </div>
        </div>`;

      return `<div class="stats">
        ${stat('calendar', events.length, events.length, 'Total events', `${upcoming} upcoming`)}
        ${stat('ticket', bookings.length, bookings.length, 'Total bookings', `${confirmed().length} confirmed`)}
        ${stat('checkCircle', tickets, tickets, 'Tickets sold', 'From confirmed bookings')}
        ${stat('dollar', revenue, revenue > 0 ? fmtMoney(revenue) : '$0.00', 'Confirmed revenue', 'From confirmed bookings', 'money')}
        ${stat('users', users.length, users.length, 'Registered users', `${customers} customer accounts`)}
      </div>`;
    }

    function buildSmoothPath(pts) {
      if (pts.length < 2) return '';
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      }
      return d;
    }

    function analyticsHtml() {
      const months = Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - 5 + i);
        return {
          key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          revenue: 0,
          bookings: 0,
        };
      });

      bookings.forEach((b) => {
        const key = String(b.created_at || '').slice(0, 7);
        const month = months.find((m) => m.key === key);
        if (month) {
          month.bookings += 1;
          if (b.status === 'confirmed') month.revenue += Number(b.total_price) || 0;
        }
      });

      const maxRev = Math.max(1, ...months.map((m) => m.revenue));
      const maxBookings = Math.max(1, ...months.map((m) => m.bookings));
      const totalConfirmedRev = confirmed().reduce((s, b) => s + (Number(b.total_price) || 0), 0);

      const pts = months.map((m, i) => ({
        x: 24 + i * 70.4,
        y: 128 - (m.revenue / maxRev) * 98,
        ...m,
      }));
      const linePath = buildSmoothPath(pts);
      const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} 144 L ${pts[0].x.toFixed(1)} 144 Z`;

      const categoryCounts = categories
        .map((c) => ({ name: c, count: events.filter((e) => e.category === c).length }))
        .filter((x) => x.count)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      const totalEvents = Math.max(events.length, 1);
      const recent = [...bookings].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 4);

      return `<section class="analytics-grid" aria-label="Dashboard analytics">
        <article class="dash-card revenue-card">
          <div class="card-heading">
            <div><span class="eyebrow">PERFORMANCE</span><h2>Revenue analytics</h2></div>
            <span class="period-label">Last 6 months</span>
          </div>
          ${bookings.length ? `
            <div class="chart-summary">
              <strong>${totalConfirmedRev > 0 ? fmtMoney(totalConfirmedRev) : '$0.00'}</strong>
              <span>confirmed revenue</span>
            </div>
            <div class="line-chart" data-revenue-chart>
              <div class="chart-tooltip" role="tooltip"></div>
              <svg viewBox="0 0 400 154" role="img" aria-label="Monthly confirmed revenue trend">
                <defs>
                  <linearGradient id="bv-line-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#2563eb"/>
                    <stop offset="100%" stop-color="#6366f1"/>
                  </linearGradient>
                  <linearGradient id="bv-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#2563eb" stop-opacity="0.22"/>
                    <stop offset="100%" stop-color="#2563eb" stop-opacity="0.0"/>
                  </linearGradient>
                </defs>
                <g class="chart-grid">
                  <line x1="24" y1="30" x2="376" y2="30"/>
                  <line x1="24" y1="79" x2="376" y2="79"/>
                  <line x1="24" y1="128" x2="376" y2="128"/>
                </g>
                <line class="chart-guide" x1="0" y1="22" x2="0" y2="144"/>
                <path class="chart-fill" d="${areaPath}" fill="url(#bv-area-grad)"/>
                <path class="chart-line" d="${linePath}"/>
                ${pts.map((p) => `
                  <circle class="chart-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5"
                    data-label="${p.label}"
                    data-revenue="${p.revenue.toFixed(2)}"
                    data-bookings="${p.bookings}"
                    data-x="${(p.x / 400) * 100}"/>`).join('')}
              </svg>
              <div class="chart-labels">${months.map((m) => `<span>${m.label}</span>`).join('')}</div>
            </div>
          ` : `
            <div class="chart-empty">
              <span class="chart-empty-ico">${icon('dollar', 18)}</span>
              <strong>No revenue data yet</strong>
              <span>Revenue trends will appear automatically when bookings come in.</span>
            </div>
          `}
        </article>

        <article class="dash-card category-card">
          <div class="card-heading">
            <div><span class="eyebrow">EVENT MIX</span><h2>Event categories</h2></div>
          </div>
          ${categoryCounts.length ? `
            <div class="category-list">
              ${categoryCounts.map((c, i) => `
                <div class="category-row">
                  <div>
                    <i class="category-dot dot-${i}"></i>
                    <span>${escapeHtml(c.name)}</span>
                    <b>${Math.round((c.count / totalEvents) * 100)}%</b>
                  </div>
                  <div class="category-track">
                    <span class="dot-${i}" style="width:${(c.count / totalEvents) * 100}%"></span>
                  </div>
                </div>`).join('')}
            </div>
          ` : `
            <div class="chart-empty">
              <span class="chart-empty-ico">${icon('calendar', 18)}</span>
              <strong>No categories yet</strong>
              <span>Add your first event to visualize your category breakdown.</span>
            </div>
          `}
        </article>

        <article class="dash-card booking-card">
          <div class="card-heading">
            <div><span class="eyebrow">BOOKING HEALTH</span><h2>Booking overview</h2></div>
            <button type="button" class="text-link" data-tab="bookings">View bookings ${icon('arrowRight', 14)}</button>
          </div>
          <div class="booking-breakdown">
            ${[
              ['Confirmed', bookings.filter((b) => b.status === 'confirmed').length, 'success'],
              ['Cancelled', bookings.filter((b) => b.status !== 'confirmed').length, 'danger'],
            ].map(([label, count, cls]) => `<div><span class="status-dot ${cls}"></span><span>${label}</span><strong>${count}</strong></div>`).join('')}
          </div>
          <div class="mini-bars">
            ${months.map((m) => `
              <div title="${m.bookings} bookings in ${m.label}">
                <span style="height:${Math.max(8, (m.bookings / maxBookings) * 100)}%"></span>
                <small>${m.label}</small>
              </div>`).join('')}
          </div>
        </article>

        <article class="dash-card activity-card">
          <div class="card-heading">
            <div><span class="eyebrow">LATEST UPDATES</span><h2>Recent activity</h2></div>
          </div>
          ${recent.length ? `
            <div class="activity-list">
              ${recent.map((b) => `
                <div class="activity-item">
                  <span class="activity-icon">${icon(b.status === 'confirmed' ? 'check' : 'ticket', 15)}</span>
                  <div>
                    <p><strong>${escapeHtml(b.customer_name)}</strong> ${b.status === 'confirmed' ? 'booked tickets for' : 'updated a booking for'} <strong>${escapeHtml(b.title)}</strong></p>
                    <small>${fmtDate(b.created_at)} · ${fmtTime(b.created_at)}</small>
                  </div>
                </div>`).join('')}
            </div>
          ` : `
            <div class="chart-empty">
              <span class="chart-empty-ico">${icon('checkCircle', 18)}</span>
              <strong>All quiet for now</strong>
              <span>Recent ticket bookings and updates will stream in here.</span>
            </div>
          `}
        </article>
      </section>`;
    }

    function eventsTable() {
      const query = eventQuery.toLowerCase();
      const rows = events.filter((event) =>
        !query || `${event.title} ${event.category} ${event.location}`.toLowerCase().includes(query)
      );
      if (!rows.length) {
        return UI.emptyState({
          iconName: 'calendar',
          title: events.length ? 'No events match your search' : 'No events yet',
          text: events.length ? 'Try another keyword.' : 'Create your first event to get started.',
        });
      }

      return `<div class="table-wrap"><table class="data">
        <thead><tr><th>Event</th><th>Date</th><th>Price</th><th>Seats</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${rows.map((event) => {
          const booked = Math.max(0, Number(event.capacity) - Number(event.available_seats));
          const percent = event.capacity ? Math.min(100, Math.round((booked / event.capacity) * 100)) : 0;
          return `<tr>
            <td><div class="cell-title">${escapeHtml(event.title)} ${event.is_featured ? '<span class="badge badge-primary">Featured</span>' : ''}</div><div class="cell-sub">${escapeHtml(event.category)} · ${escapeHtml(event.location)}</div></td>
            <td>${fmtDate(event.event_date)}<div class="cell-sub">${fmtTime(event.event_date)}${UI.isEnded(event) ? ' · <span class="badge">Ended</span>' : ''}</div></td>
            <td>${fmtMoney(event.price)}</td>
            <td><div class="seat-mini"><strong>${booked}</strong> / ${event.capacity} booked<div class="seat-bar"><span style="width:${percent}%"></span></div></div></td>
            <td><div class="cell-actions">
              <a class="btn btn-ghost btn-sm" href="event-detail.html?id=${encodeURIComponent(String(event.id))}" target="_blank" rel="noopener noreferrer" aria-label="Open public event page for ${escapeHtml(event.title)}">Open event</a>
              <button type="button" class="btn btn-secondary btn-sm" data-share-event="${event.id}" aria-label="Copy public booking link for ${escapeHtml(event.title)}">${icon('share', 15)} Copy link</button>
              <button type="button" class="btn btn-secondary btn-sm" data-edit="${event.id}" aria-label="Edit ${escapeHtml(event.title)}">${icon('edit', 15)} Edit</button>
              <button type="button" class="btn btn-ghost btn-sm" data-delete="${event.id}" aria-label="Delete ${escapeHtml(event.title)}" style="color:var(--danger)">${icon('trash', 15)}</button>
            </div></td>
          </tr>`;
        }).join('')}</tbody></table></div>`;
    }

    function bookingsTable() {
      const query = bookingQuery.toLowerCase();
      const rows = bookings.filter((booking) =>
        !query || `${booking.booking_ref} ${booking.title} ${booking.customer_name} ${booking.customer_email}`.toLowerCase().includes(query)
      );
      if (!rows.length) {
        return UI.emptyState({
          iconName: 'ticket',
          title: bookings.length ? 'No bookings match your search' : 'No bookings yet',
          text: bookings.length ? 'Try another keyword.' : 'Bookings will appear here as soon as people start booking.',
        });
      }

      return `<div class="table-wrap"><table class="data">
        <thead><tr><th>Reference</th><th>Event</th><th>Customer</th><th>Tickets</th><th>Total</th><th>Status</th><th>Booked on</th></tr></thead>
        <tbody>${rows.map((booking) => `<tr>
          <td><strong>${escapeHtml(booking.booking_ref)}</strong></td>
          <td><div class="cell-title">${escapeHtml(booking.title)}</div><div class="cell-sub">${fmtDate(booking.event_date)}</div></td>
          <td><div class="cell-title">${escapeHtml(booking.customer_name)}</div><div class="cell-sub">${escapeHtml(booking.customer_email)}</div></td>
          <td>${booking.quantity}</td>
          <td>${fmtMoney(booking.total_price)}</td>
          <td>${booking.status === 'confirmed' ? '<span class="badge badge-success">Confirmed</span>' : '<span class="badge badge-danger">Cancelled</span>'}</td>
          <td>${fmtDate(booking.created_at)}<div class="cell-sub">${fmtTime(booking.created_at)}</div></td>
        </tr>`).join('')}</tbody></table></div>`;
    }

    function usersTable() {
      const query = userQuery.toLowerCase();
      const rows = users.filter((user) =>
        !query || `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query)
      );
      if (!rows.length) {
        return UI.emptyState({
          iconName: 'users',
          title: users.length ? 'No users match your search' : 'No users yet',
          text: users.length ? 'Try another name, email or role.' : 'Registered accounts will appear here.',
        });
      }
      const currentUserId = Number((Auth.getUser() || {}).id);

      return `<div class="table-wrap"><table class="data user-data">
        <thead><tr><th>User</th><th>Role</th><th>Joined</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${rows.map((user) => `<tr>
          <td><div class="user-cell"><span class="user-avatar">${escapeHtml((user.name || 'U').slice(0, 1).toUpperCase())}</span><div><div class="cell-title">${escapeHtml(user.name)}</div><div class="cell-sub">${escapeHtml(user.email)}</div></div></div></td>
          <td><span class="role-pill ${user.role === 'admin' ? 'role-admin' : ''}">${user.role === 'admin' ? 'Administrator' : 'User'}</span></td>
          <td>${fmtDate(user.created_at)}</td>
          <td><div class="cell-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-user-edit="${user.id}" aria-label="Edit ${escapeHtml(user.name)}">${icon('edit', 14)} Edit</button>
            ${Number(user.id) === currentUserId ? '<span class="cell-sub self-label">You</span>' : `<button type="button" class="btn btn-ghost btn-sm" data-user-delete="${user.id}" aria-label="Delete ${escapeHtml(user.name)}" style="color:var(--danger)">${icon('trash', 14)}</button>`}
          </div></td>
        </tr>`).join('')}</tbody></table></div>`;
    }

    function messagesTable() {
      const query = messageQuery.toLowerCase();
      const rows = messages.filter((message) =>
        !query || `${message.name} ${message.email} ${message.subject} ${message.message}`.toLowerCase().includes(query)
      );
      if (!rows.length) {
        return UI.emptyState({
          iconName: 'mail',
          title: messages.length ? 'No messages match your search' : 'No messages yet',
          text: messages.length ? 'Try another keyword.' : 'Contact form submissions will appear here.',
        });
      }

      return `<div class="table-wrap"><table class="data">
        <thead><tr><th>From</th><th>Subject</th><th>Message</th><th>Received</th><th>Status</th></tr></thead>
        <tbody>${rows.map((message) => `<tr>
          <td><div class="cell-title">${escapeHtml(message.name)}</div><div class="cell-sub">${escapeHtml(message.email)}</div></td>
          <td>${escapeHtml(message.subject)}</td>
          <td class="message-preview">${escapeHtml(message.message)}</td>
          <td>${fmtDate(message.created_at)}<div class="cell-sub">${fmtTime(message.created_at)}</div></td>
          <td>${message.status === 'unread'
            ? `<button type="button" class="btn btn-secondary btn-sm" data-read="${message.id}">Mark read</button>`
            : '<span class="badge badge-success">Read</span>'}</td>
        </tr>`).join('')}</tbody></table></div>`;
    }

    function render() {
      const user = Auth.getUser() || {};
      const titles = { events: 'Events', bookings: 'Bookings', messages: 'Contact messages', users: 'Users' };
      const placeholders = {
        events: 'Search events',
        bookings: 'Search bookings, customers or references',
        messages: 'Search messages',
        users: 'Search users by name, email or role',
      };
      const queries = { events: eventQuery, bookings: bookingQuery, messages: messageQuery, users: userQuery };
      const tables = { events: eventsTable, bookings: bookingsTable, messages: messagesTable, users: usersTable };
      const unreadCount = messages.filter((message) => message.status === 'unread').length;
      const avatar = escapeHtml((user.name || 'A').slice(0, 1).toUpperCase());

      root.innerHTML = `<div class="admin-layout">
        <aside class="admin-sidebar" id="admin-sidebar">
          <a class="admin-brand" href="index.html"><img src="images/bookvent-mark.svg" alt=""><span>Bookvent<small>ADMIN CONSOLE</small></span></a>
          <div class="side-caption">WORKSPACE</div>
          <nav class="side-nav" aria-label="Admin navigation">
            <button type="button" class="side-link ${activeNav === 'overview' ? 'active' : ''}" data-home><span>${icon('grid', 18)}</span>Overview</button>
            <button type="button" class="side-link ${activeNav === 'events' ? 'active' : ''}" data-tab="events"><span>${icon('calendar', 18)}</span>Events <b>${events.length}</b></button>
            <button type="button" class="side-link ${activeNav === 'bookings' ? 'active' : ''}" data-tab="bookings"><span>${icon('ticket', 18)}</span>Bookings <b>${bookings.length}</b></button>
            <button type="button" class="side-link ${activeNav === 'users' ? 'active' : ''}" data-tab="users"><span>${icon('users', 18)}</span>Users <b>${users.length}</b></button>
            <button type="button" class="side-link ${activeNav === 'messages' ? 'active' : ''}" data-tab="messages"><span>${icon('mail', 18)}</span>Messages ${unreadCount ? `<i>${unreadCount}</i>` : ''}</button>
          </nav>
          <div class="side-caption side-caption-bottom">ACCOUNT</div>
          <button type="button" class="side-link" data-logout><span>${icon('logout', 18)}</span>Sign out</button>
          <div class="sidebar-user"><span class="user-avatar">${avatar}</span><span><strong>${escapeHtml(user.name || 'Administrator')}</strong><small>Administrator</small></span></div>
        </aside>
        <div class="admin-main">
          <header class="admin-topbar">
            <button type="button" class="mobile-menu" data-menu aria-label="Toggle navigation" aria-expanded="false">${icon('menu', 20)}</button>
            <div class="crumb">Workspace <span>/</span> <strong>${activeNav === 'overview' ? 'Overview' : escapeHtml(titles[activeNav])}</strong></div>
            <div class="topbar-right"><button class="topbar-action" type="button" data-notifications aria-label="${unreadCount ? `${unreadCount} unread messages` : 'Contact messages'}">${icon('mail', 18)}${unreadCount ? '<i></i>' : ''}</button><span class="topbar-avatar">${avatar}</span></div>
          </header>
          <div class="admin-content">
            <div class="admin-head"><div><span class="eyebrow">YOUR EVENT BUSINESS AT A GLANCE</span><h1>Welcome back, ${escapeHtml((user.name || 'Admin').split(' ')[0])}!</h1><p>Here’s what’s happening across your events today.</p></div><button type="button" class="btn btn-primary" id="new-event">${icon('plus', 16)} Create event</button></div>
            ${statsHtml()}${analyticsHtml()}
            <section class="management-card" id="management" aria-label="Manage workspace">
              <div class="management-heading">
                <div><span class="eyebrow">MANAGE YOUR WORKSPACE</span><h2>${escapeHtml(titles[tab])}</h2></div>
                <div class="tabs" role="tablist" aria-label="Workspace sections">
                  <button type="button" role="tab" class="tab" data-tab="events" aria-selected="${tab === 'events'}">Events <span class="count">${events.length}</span></button>
                  <button type="button" role="tab" class="tab" data-tab="bookings" aria-selected="${tab === 'bookings'}">Bookings <span class="count">${bookings.length}</span></button>
                  <button type="button" role="tab" class="tab" data-tab="users" aria-selected="${tab === 'users'}">Users <span class="count">${users.length}</span></button>
                  <button type="button" role="tab" class="tab" data-tab="messages" aria-selected="${tab === 'messages'}">Messages <span class="count">${unreadCount}</span></button>
                </div>
              </div>
              <div class="admin-toolbar"><div class="search-box">${icon('search', 18)}<label class="sr-only" for="admin-search">Search ${escapeHtml(titles[tab].toLowerCase())}</label><input type="search" id="admin-search" placeholder="${escapeHtml(placeholders[tab])}" value="${escapeHtml(queries[tab])}"></div></div>
              <div id="table-host">${tables[tab]()}</div>
            </section>
          </div>
        </div>
      </div>`;
      root.setAttribute('aria-busy', 'false');
      enhanceAdminMotion();
    }

    function renderTableOnly() {
      const tables = { events: eventsTable, bookings: bookingsTable, messages: messagesTable, users: usersTable };
      const host = root.querySelector('#table-host');
      if (host) host.innerHTML = tables[tab]();
    }

    function localDateTime(value) {
      if (!value) return '';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }

    function fieldError(form, name, message) {
      const field = form.querySelector(`[data-field="${name}"]`);
      if (!field) return false;
      field.classList.add('error');
      const error = field.querySelector('.field-error');
      if (error) error.textContent = message;
      return true;
    }

    function showFormError(form, message, errors) {
      const alert = form.querySelector('[data-form-alert]');
      let shownFieldError = false;
      if (errors) {
        Object.entries(errors).forEach(([name, text]) => {
          shownFieldError = fieldError(form, name, text) || shownFieldError;
        });
      }
      if (!shownFieldError && alert) {
        alert.textContent = message;
        alert.hidden = false;
      }
      const firstInvalid = form.querySelector('.field.error input, .field.error select, .field.error textarea');
      if (firstInvalid) firstInvalid.focus();
    }

    function attachDialog(dialog, form) {
      document.body.appendChild(dialog);
      dialog.addEventListener('click', (event) => {
        if (event.target.closest('[data-close]') || event.target === dialog) dialog.close();
      });
      dialog.addEventListener('close', () => dialog.remove());
      form.addEventListener('input', (event) => {
        const field = event.target.closest('.field');
        if (field) {
          field.classList.remove('error');
          const error = field.querySelector('.field-error');
          if (error) error.textContent = '';
        }
        const alert = form.querySelector('[data-form-alert]');
        if (alert) alert.hidden = true;
      });
      dialog.showModal();
      const firstInput = form.querySelector('input:not([type="file"]), select, textarea');
      if (firstInput) firstInput.focus();
    }

    function openEventForm(existing) {
      const isEdit = Boolean(existing);
      const categoryOptions = [...new Set([...categories, ...(existing ? [existing.category] : [])])];
      const dialog = document.createElement('dialog');
      dialog.className = 'modal modal-lg';
      dialog.innerHTML = `<form novalidate>
        <div class="modal-head"><h2 class="modal-title">${isEdit ? 'Edit event' : 'Create event'}</h2><button type="button" class="icon-btn" data-close aria-label="Close">${icon('x', 20)}</button></div>
        <div class="modal-body">
          <div class="alert alert-error" data-form-alert role="alert" hidden></div>
          <div class="form-grid">
            <div class="field full" data-field="title"><label for="event-title">Event title</label><input id="event-title" name="title" maxlength="150" value="${escapeHtml(existing ? existing.title : '')}" required><p class="field-error"></p></div>
            <div class="field" data-field="category"><label for="event-category">Category</label><select id="event-category" name="category" required><option value="">Choose category</option>${categoryOptions.map((category) => `<option value="${escapeHtml(category)}" ${existing && existing.category === category ? 'selected' : ''}>${escapeHtml(category)}</option>`).join('')}</select><p class="field-error"></p></div>
            <div class="field" data-field="location"><label for="event-location">Location</label><input id="event-location" name="location" maxlength="200" value="${escapeHtml(existing ? existing.location : '')}" required><p class="field-error"></p></div>
            <div class="field" data-field="event_date"><label for="event-date">Date and time</label><input id="event-date" name="event_date" type="datetime-local" value="${localDateTime(existing && existing.event_date)}" required><p class="field-error"></p></div>
            <div class="field" data-field="price"><label for="event-price">Price (USD)</label><input id="event-price" name="price" type="number" min="0" max="100000" step="0.01" value="${existing ? escapeHtml(existing.price) : '0'}" required><p class="field-error"></p></div>
            <div class="field" data-field="capacity"><label for="event-capacity">Ticket capacity</label><input id="event-capacity" name="capacity" type="number" min="1" max="100000" step="1" value="${existing ? escapeHtml(existing.capacity) : '100'}" required><p class="field-error"></p></div>
            <div class="field full" data-field="image_url"><label for="event-image-url">Image URL <span class="optional">(optional)</span></label><input id="event-image-url" name="image_url" type="url" value="${escapeHtml(existing ? existing.image_url || '' : '')}" placeholder="https://example.com/image.jpg"><p class="field-error"></p></div>
            <div class="field full" data-field="image"><label for="event-image-file">Or upload an image <span class="optional">(JPG, PNG, WebP; up to 3 MB)</span></label><input id="event-image-file" name="image" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"><p class="field-error"></p></div>
            <div class="field full" data-field="description"><label for="event-description">Description <span class="optional">(optional)</span></label><textarea id="event-description" name="description" rows="4" maxlength="5000">${escapeHtml(existing ? existing.description || '' : '')}</textarea><p class="field-error"></p></div>
            <label class="checkbox-field full"><input name="is_featured" type="checkbox" ${existing && existing.is_featured ? 'checked' : ''}> Feature this event</label>
          </div>
        </div>
        <div class="modal-foot"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">${isEdit ? 'Save changes' : 'Create event'}</button></div>
      </form>`;
      const form = dialog.querySelector('form');
      attachDialog(dialog, form);

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        form.querySelectorAll('.field.error').forEach((field) => field.classList.remove('error'));
        const alert = form.querySelector('[data-form-alert]');
        alert.hidden = true;
        const submit = form.querySelector('[type="submit"]');
        const fields = Object.fromEntries(new FormData(form).entries());
        const image = fields.image;
        delete fields.image;
        fields.is_featured = form.elements.is_featured.checked;
        let payload = fields;
        if (image && image.size) {
          const multipart = new FormData();
          Object.entries(fields).forEach(([name, value]) => multipart.append(name, value));
          multipart.append('image', image);
          payload = multipart;
        }

        submit.disabled = true;
        try {
          if (isEdit) await API.events.update(existing.id, payload);
          else await API.events.create(payload);
          dialog.close();
          UI.toast(isEdit ? 'Event updated.' : 'Event created.', 'success');
          await load();
        } catch (error) {
          submit.disabled = false;
          showFormError(form, error.message, error.errors);
        }
      });
    }

    function openUserForm(existing) {
      const dialog = document.createElement('dialog');
      dialog.className = 'modal';
      dialog.innerHTML = `<form novalidate>
        <div class="modal-head"><h2 class="modal-title">Edit user</h2><button type="button" class="icon-btn" data-close aria-label="Close">${icon('x', 20)}</button></div>
        <div class="modal-body">
          <div class="alert alert-error" data-form-alert role="alert" hidden></div>
          <div class="field" data-field="name"><label for="user-edit-name">Name</label><input id="user-edit-name" name="name" type="text" maxlength="100" value="${escapeHtml(existing.name)}" required><p class="field-error"></p></div>
          <div class="field" data-field="email"><label for="user-edit-email">Email</label><input id="user-edit-email" name="email" type="email" maxlength="255" value="${escapeHtml(existing.email)}" required><p class="field-error"></p></div>
          <p class="user-edit-note">User roles and passwords are managed separately.</p>
        </div>
        <div class="modal-foot"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save user</button></div>
      </form>`;
      const form = dialog.querySelector('form');
      attachDialog(dialog, form);

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        form.querySelectorAll('.field.error').forEach((field) => field.classList.remove('error'));
        const alert = form.querySelector('[data-form-alert]');
        alert.hidden = true;
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try {
          await API.users.update(existing.id, Object.fromEntries(new FormData(form).entries()));
          dialog.close();
          UI.toast('User updated.', 'success');
          await load();
        } catch (error) {
          submit.disabled = false;
          showFormError(form, error.message, error.errors);
        }
      });
    }

    /* Call enhanceAdminMotion() at the end of your existing render() function */
    function enhanceAdminMotion() {
      // 1. Smooth count-up animation for KPI numbers (runs once on initial load)
      if (!hasAnimatedStats && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        hasAnimatedStats = true;
        root.querySelectorAll('[data-count-to]').forEach((el) => {
          const target = Number(el.dataset.countTo) || 0;
          const isMoney = el.dataset.countType === 'money';
          if (target === 0) return;
          const start = performance.now();
          const duration = 750;
          const step = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
            const val = target * eased;
            el.textContent = isMoney
              ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : Math.round(val).toLocaleString('en-US');
            if (t < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      }

      // 2. Interactive hover tooltip + crosshair guide on Revenue SVG chart
      const chart = root.querySelector('[data-revenue-chart]');
      if (chart) {
        const tooltip = chart.querySelector('.chart-tooltip');
        const guide = chart.querySelector('.chart-guide');
        const dots = chart.querySelectorAll('.chart-dot');

        dots.forEach((dot) => {
          const show = () => {
            dots.forEach((d) => d.classList.remove('is-active'));
            dot.classList.add('is-active');
            const xPct = Number(dot.dataset.x);
            const rev = Number(dot.dataset.revenue) || 0;
            const bks = Number(dot.dataset.bookings) || 0;
            tooltip.innerHTML = `<strong>$${rev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong><span>${dot.dataset.label} · ${bks} booking${bks === 1 ? '' : 's'}</span>`;
            tooltip.style.left = `${Math.min(86, Math.max(14, xPct))}%`;
            tooltip.classList.add('is-visible');
            guide.setAttribute('x1', dot.getAttribute('cx'));
            guide.setAttribute('x2', dot.getAttribute('cx'));
            guide.style.opacity = '1';
          };
          const hide = () => {
            dot.classList.remove('is-active');
            tooltip.classList.remove('is-visible');
            guide.style.opacity = '0';
          };
          dot.addEventListener('mouseenter', show);
          dot.addEventListener('focus', show);
          dot.addEventListener('mouseleave', hide);
          dot.addEventListener('blur', hide);
        });
      }

      // 3. Mobile sidebar backdrop overlay (auto-syncs with .is-open)
      const sidebar = root.querySelector('.admin-sidebar');
      const mobileBtn = root.querySelector('.mobile-menu');
      if (sidebar && mobileBtn) {
        let backdrop = root.querySelector('.sidebar-backdrop');
        if (!backdrop) {
          backdrop = document.createElement('div');
          backdrop.className = 'sidebar-backdrop';
          sidebar.after(backdrop);
        }
        const syncBackdrop = () => backdrop.classList.toggle('is-open', sidebar.classList.contains('is-open'));
        mobileBtn.addEventListener('click', () => requestAnimationFrame(() => {
          syncBackdrop();
          mobileBtn.setAttribute('aria-expanded', String(sidebar.classList.contains('is-open')));
        }));
        backdrop.addEventListener('click', () => {
          sidebar.classList.remove('is-open');
          syncBackdrop();
          mobileBtn.setAttribute('aria-expanded', 'false');
        });
      }
    }

    root.addEventListener('click', async (event) => {
      if (event.target.closest('#retry')) {
        await load();
        return;
      }
      if (event.target.closest('#new-event')) {
        openEventForm(null);
        return;
      }

      const selectedTab = event.target.closest('[data-tab]');
      if (selectedTab) {
        tab = selectedTab.dataset.tab;
        activeNav = tab;
        render();
        root.querySelector('#management').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (event.target.closest('[data-home]')) {
        activeNav = 'overview';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (event.target.closest('[data-menu]')) {
        const sidebar = root.querySelector('#admin-sidebar');
        const button = event.target.closest('[data-menu]');
        const isOpen = sidebar.classList.toggle('is-open');
        button.setAttribute('aria-expanded', String(isOpen));
        return;
      }
      if (event.target.closest('[data-logout]')) {
        Auth.clear();
        location.href = 'login.html';
        return;
      }
      if (event.target.closest('[data-notifications]')) {
        tab = 'messages';
        activeNav = 'messages';
        render();
        root.querySelector('#management').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const editButton = event.target.closest('[data-edit]');
      if (editButton) {
        const eventToEdit = events.find((item) => Number(item.id) === Number(editButton.dataset.edit));
        if (eventToEdit) openEventForm(eventToEdit);
        return;
      }

      const shareEventButton = event.target.closest('[data-share-event]');
      if (shareEventButton) {
        const eventId = shareEventButton.dataset.shareEvent;
        const eventLink = new URL(`event-detail.html?id=${encodeURIComponent(eventId)}`, location.href).href;
        try {
          await navigator.clipboard.writeText(eventLink);
          UI.toast('Public event and booking link copied.', 'success');
        } catch {
          UI.toast('Could not copy the event link. Open the event page and copy its address.', 'error');
        }
        return;
      }

      const deleteButton = event.target.closest('[data-delete]');
      if (deleteButton) {
        const eventToDelete = events.find((item) => Number(item.id) === Number(deleteButton.dataset.delete));
        if (!eventToDelete) return;
        const confirmedDelete = await UI.confirmDialog({
          title: 'Delete this event?',
          message: `“${eventToDelete.title}” will be removed permanently. Events that already have bookings can’t be deleted.`,
          confirmText: 'Delete event',
          danger: true,
        });
        if (!confirmedDelete) return;
        try {
          await API.events.remove(eventToDelete.id);
          UI.toast('Event deleted.', 'success');
          await load();
        } catch (error) {
          UI.toast(error.message, 'error');
        }
        return;
      }

      const editUserButton = event.target.closest('[data-user-edit]');
      if (editUserButton) {
        const user = users.find((item) => Number(item.id) === Number(editUserButton.dataset.userEdit));
        if (user) openUserForm(user);
        return;
      }

      const deleteUserButton = event.target.closest('[data-user-delete]');
      if (deleteUserButton) {
        const user = users.find((item) => Number(item.id) === Number(deleteUserButton.dataset.userDelete));
        if (!user) return;
        const confirmedDelete = await UI.confirmDialog({
          title: 'Delete this user?',
          message: `Delete ${user.name} and their account? Their bookings will also be deleted permanently.`,
          confirmText: 'Delete user',
          danger: true,
        });
        if (!confirmedDelete) return;
        try {
          await API.users.remove(user.id);
          users = users.filter((item) => Number(item.id) !== Number(user.id));
          UI.toast('User deleted.', 'success');
          render();
        } catch (error) {
          UI.toast(error.message, 'error');
        }
        return;
      }

      const markReadButton = event.target.closest('[data-read]');
      if (markReadButton) {
        markReadButton.disabled = true;
        try {
          const updated = (await API.contact.markRead(markReadButton.dataset.read)).data;
          messages = messages.map((message) => Number(message.id) === Number(updated.id) ? updated : message);
          render();
        } catch (error) {
          markReadButton.disabled = false;
          UI.toast(error.message, 'error');
        }
      }
    });

    root.addEventListener('input', (event) => {
      if (event.target.id !== 'admin-search') return;
      if (tab === 'events') eventQuery = event.target.value.trim();
      else if (tab === 'bookings') bookingQuery = event.target.value.trim();
      else if (tab === 'messages') messageQuery = event.target.value.trim();
      else userQuery = event.target.value.trim();
      renderTableOnly();
    });

    load();
  });
})();