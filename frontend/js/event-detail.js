/**
 * Event details, calendar export, sharing, similar events, and ticket booking.
 */
(function () {
  'use strict';

  UI.onReady(async () => {
    const root = document.getElementById('event-root');
    const { escapeHtml, icon, fmtDate, fmtTime, fmtMoney } = UI;
    const rawId = UI.param('id');
    const sampleEvent = (window.BOOKVENT_SAMPLE_EVENTS || []).find((event) => event.id === rawId);
    const id = Number(rawId);

    const notFound = () => {
      root.innerHTML = UI.emptyState({
        iconName: 'search',
        title: 'Event not found',
        text: 'This event may have been removed or the link is incorrect.',
        actionHtml: '<a class="btn btn-primary" href="explore.html">Explore events</a>',
      });
    };

    if (!sampleEvent && (!Number.isInteger(id) || id < 1)) return notFound();

    root.innerHTML = `
      <div class="skeleton" style="height:360px;border-radius:22px"></div>
      <div class="detail-layout">
        <div><div class="skeleton" style="height:34px;width:70%;margin-bottom:16px"></div><div class="skeleton" style="height:120px"></div></div>
        <div class="skeleton" style="height:300px;border-radius:22px"></div>
      </div>`;

    let ev;
    if (sampleEvent) {
      ev = sampleEvent;
    } else {
      try {
        ev = (await API.events.get(id)).data;
      } catch (err) {
        if (err.status === 404) return notFound();
        root.innerHTML = UI.emptyState({
          iconName: 'alert',
          title: 'We couldn’t load this event',
          text: err.message,
          actionHtml: '<button type="button" class="btn btn-primary" id="retry-event">Try again</button>',
        });
        document.getElementById('retry-event').addEventListener('click', () => location.reload());
        return;
      }
    }

    document.title = `${ev.title} · Bookvent`;
    const description = String(ev.description || `Discover ${ev.title} on Bookvent.`).replace(/\s+/g, ' ').slice(0, 157);
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.name = 'description';
      document.head.appendChild(metaDescription);
    }
    metaDescription.content = description;

    const seats = UI.seatsInfo(ev);
    const ended = UI.isEnded(ev);
    const soldOut = ev.available_seats <= 0;
    const bookable = !ev.is_sample && !ended && !soldOut;
    const maxQty = Math.min(UI.CONFIG.maxTickets, ev.available_seats);
    const filled = ev.capacity > 0 ? Math.round(((ev.capacity - ev.available_seats) / ev.capacity) * 100) : 0;
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.location)}`;
    const shareUrl = encodeURIComponent(location.href);
    const shareTitle = encodeURIComponent(ev.title);

    root.innerHTML = `
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="explore.html">Explore</a><span>/</span><span>${escapeHtml(ev.category)}</span></nav>
      <section class="detail-hero-wrap">
        ${UI.thumb(ev, 'detail-hero')}
        <div class="detail-hero-shade"></div>
        <div class="detail-hero-copy">
          <span class="badge">${escapeHtml(ev.category)}</span>
          <h1>${escapeHtml(ev.title)}</h1>
          <p>${icon('calendar', 17)} ${fmtDate(ev.event_date)} <span aria-hidden="true">·</span> ${fmtTime(ev.event_date)}</p>
        </div>
      </section>

      <div class="detail-layout">
        <div class="detail-main">
          <div class="detail-badges">
            <span class="badge badge-primary">${escapeHtml(ev.category)}</span>
            <span class="seats ${seats.cls}">${escapeHtml(seats.label)}</span>
          </div>
          <div class="info-grid">
            <div class="info-item"><span class="ico">${icon('calendar', 20)}</span><div><small>Date</small><strong>${fmtDate(ev.event_date)}</strong></div></div>
            <div class="info-item"><span class="ico">${icon('clock', 20)}</span><div><small>Time</small><strong>${fmtTime(ev.event_date)}</strong></div></div>
            <div class="info-item"><span class="ico">${icon('pin', 20)}</span><div><small>Location</small><strong>${escapeHtml(ev.location)}</strong><a href="${mapUrl}" target="_blank" rel="noopener noreferrer">Open map</a></div></div>
            <div class="info-item"><span class="ico">${icon('users', 20)}</span><div><small>Capacity</small><strong>${ev.capacity} guests</strong></div></div>
          </div>

          <section class="organizer-card" aria-labelledby="organizer-title">
            <div class="organizer-avatar">${icon('users', 22)}</div>
            <div><small>Organizer</small><h2 id="organizer-title">Event host</h2><p>Event details are provided by the organizer. Contact Bookvent support if you need help with your booking.</p></div>
          </section>

          <section class="detail-section" aria-labelledby="about-event-title">
            <h2 id="about-event-title">About this event</h2>
            <div class="prose">${escapeHtml(ev.description) || 'The organizer has not added a description yet.'}</div>
          </section>
          <section class="detail-section what-to-expect" aria-labelledby="expect-title">
            <h2 id="expect-title">What to expect</h2>
            <ul>
              <li>${icon('checkCircle', 18)} Clear event and venue details before you book.</li>
              <li>${icon('checkCircle', 18)} Live ticket availability, updated as bookings are made.</li>
              <li>${icon('checkCircle', 18)} A booking reference to keep your plans organized.</li>
            </ul>
          </section>

          <section class="detail-actions" aria-label="Event actions">
            <button type="button" class="btn btn-secondary" id="add-calendar">${icon('calendar', 17)} Add to calendar</button>
            <button type="button" class="btn btn-secondary" id="copy-share">${icon('share', 17)} Copy event link</button>
            <a class="btn btn-ghost" href="https://wa.me/?text=${shareTitle}%20${shareUrl}" target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp">WhatsApp</a>
            <a class="btn btn-ghost" href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook">Facebook</a>
          </section>

          <section class="detail-section event-faq" aria-labelledby="event-faq-title">
            <h2 id="event-faq-title">Frequently asked</h2>
            <details><summary>How do I receive my ticket confirmation?</summary><p>After booking, Bookvent displays a receipt with your booking reference and a QR code. Save or share the receipt link to open it again.</p></details>
            <details><summary>Can I cancel my booking?</summary><p>Confirmed bookings can be cancelled before the event starts from My bookings.</p></details>
            <details><summary>Who can answer questions about event access?</summary><p>Contact Bookvent support and include the event name so we can direct your question to the host.</p></details>
          </section>

          <section class="detail-section similar-section" aria-labelledby="similar-title">
            <div class="section-head"><div><p class="eyebrow">More to explore</p><h2 id="similar-title">Similar events</h2></div><a class="link-arrow" href="explore.html?category=${encodeURIComponent(ev.category)}">See more</a></div>
            <div class="event-grid similar-grid">${(ev.similar_events || []).length
              ? ev.similar_events.map(UI.eventCard).join('')
              : UI.emptyState({ iconName: 'calendar', title: 'No similar events yet', text: 'Explore more events to find your next favorite.' })}</div>
          </section>
        </div>

        <aside class="book-card" aria-label="Book tickets">
          <div class="book-price"><strong>${fmtMoney(ev.price)}</strong>${Number(ev.price) > 0 ? '<span>per ticket</span>' : ''}</div>
          ${seats.cls === 'low' ? `<p class="urgency-badge">${icon('alert', 16)} Only ${ev.available_seats} left at this price</p>` : ''}
          <div class="seat-bar" role="img" aria-label="${filled}% of seats booked"><span style="width:${filled}%"></span></div>
          <small class="muted">${ev.available_seats} of ${ev.capacity} seats available</small>
          ${bookable ? `
            <div class="book-row"><span><strong>Tickets</strong></span><div id="qty"></div></div>
            <div class="book-row"><span>Total</span><span class="book-total" id="total">${fmtMoney(ev.price)}</span></div>
            <a class="btn btn-primary btn-lg btn-block" id="book-btn" href="booking.html?event=${encodeURIComponent(String(ev.id))}&qty=1">Book now</a>
            <p class="book-note">${Auth.isLoggedIn() ? 'You can cancel before the event starts.' : 'You’ll be asked to log in to finish booking.'}</p>
          ` : `
            <div class="book-row"></div>
            <button type="button" class="btn btn-secondary btn-lg btn-block" disabled>${ev.is_sample ? 'Sample event' : ended ? 'This event has ended' : 'Sold out'}</button>
            <p class="book-note">${ev.is_sample ? 'This example can be booked when the event API is connected.' : '<a href="explore.html">Explore other events</a>'}</p>
          `}
        </aside>
      </div>`;

    if (bookable) {
      const total = document.getElementById('total');
      const btn = document.getElementById('book-btn');
      UI.stepper(document.getElementById('qty'), {
        min: 1,
        max: maxQty,
        value: 1,
        onChange: (quantity) => {
          total.textContent = fmtMoney(ev.price * quantity);
          btn.href = `booking.html?event=${encodeURIComponent(String(ev.id))}&qty=${quantity}`;
        },
      });
    }

    document.getElementById('add-calendar').addEventListener('click', () => {
      const start = new Date(ev.event_date);
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
      const toIcsDate = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const escapeIcs = (value) => String(value || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
      const content = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Bookvent//Event//EN',
        'BEGIN:VEVENT',
        `UID:bookvent-${ev.id}-${toIcsDate(start)}@bookvent`,
        `DTSTAMP:${toIcsDate(new Date())}`,
        `DTSTART:${toIcsDate(start)}`,
        `DTEND:${toIcsDate(end)}`,
        `SUMMARY:${escapeIcs(ev.title)}`,
        `DESCRIPTION:${escapeIcs(ev.description)}`,
        `LOCATION:${escapeIcs(ev.location)}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');
      const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${String(ev.title).toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'bookvent-event'}.ics`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    document.getElementById('copy-share').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        UI.toast('Event link copied.', 'success');
      } catch {
        UI.toast('Could not copy the event link. Use one of the share options instead.', 'error');
      }
    });
  });
})();
