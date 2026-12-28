/**
 * Booking page.
 *   booking.html?event=ID[&qty=N]  -> checkout for that event
 *   booking.html                   -> "My bookings" (upcoming / past / cancelled)
 */
(function () {
  'use strict';

  const { escapeHtml, icon, fmtDate, fmtTime, fmtMoney } = UI;

  UI.onReady(() => {
    const root = document.getElementById('booking-root');
    const receiptPayload = new URLSearchParams(location.hash.slice(1)).get('receipt');
    if (receiptPayload !== null) {
      openReceiptFromHash(root, receiptPayload);
      return;
    }
    if (!UI.requireAuth()) return;
    const eventId = Number(UI.param('event'));
    if (UI.param('event') !== null) {
      Number.isInteger(eventId) && eventId > 0 ? initCheckout(root, eventId) : checkoutNotFound(root);
    } else {
      initMyBookings(root);
    }
  });

  function checkoutNotFound(root) {
    root.innerHTML = UI.emptyState({
      iconName: 'search',
      title: 'Event not found',
      text: 'We couldn’t find the event you’re trying to book.',
      actionHtml: '<a class="btn btn-primary" href="events.html">Browse events</a>',
    });
  }

  /* ============================== Checkout ============================== */
  async function initCheckout(root, eventId) {
    document.title = 'Checkout · Bookvent';
    root.innerHTML = '<div class="skeleton" style="height:360px;border-radius:22px"></div>';

    let ev;
    try {
      ev = (await API.events.get(eventId)).data;
    } catch (err) {
      if (err.status === 404) return checkoutNotFound(root);
      root.innerHTML = UI.emptyState({ iconName: 'alert', title: 'We couldn’t load this event', text: err.message,
        actionHtml: '<button type="button" class="btn btn-primary" id="retry">Try again</button>' });
      document.getElementById('retry').addEventListener('click', () => location.reload());
      return;
    }

    const unavailable = UI.isEnded(ev) ? 'This event has already started.' : ev.available_seats <= 0 ? 'Sorry, this event is sold out.' : '';
    if (unavailable) {
      root.innerHTML = UI.emptyState({
        iconName: 'alert', title: 'Booking isn’t available', text: unavailable,
        actionHtml: `<a class="btn btn-primary" href="event-detail.html?id=${ev.id}">Back to event</a>`,
      });
      return;
    }

    const user = Auth.getUser();
    const maxQty = Math.min(UI.CONFIG.maxTickets, ev.available_seats);
    const startQty = Math.min(maxQty, Math.max(1, parseInt(UI.param('qty'), 10) || 1));

    root.innerHTML = `
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="events.html">Events</a><span>/</span><a href="event-detail.html?id=${ev.id}">${escapeHtml(ev.title)}</a><span>/</span><span>Checkout</span></nav>
      <h1 style="font-size:2rem;margin-bottom:0">Confirm your booking</h1>

      <div class="checkout">
        <section class="panel" aria-labelledby="h-details">
          <h2 id="h-details">Your details</h2>
          <div class="field"><label for="attendee-name">Full name</label><input id="attendee-name" type="text" value="${escapeHtml(user.name)}" autocomplete="name" readonly></div>
          <div class="field"><label for="attendee-email">Email</label><input id="attendee-email" type="email" value="${escapeHtml(user.email)}" autocomplete="email" readonly></div>
          <p class="hint">These details come from your signed-in account.</p>
          <div class="field">
            <label>Number of tickets</label>
            <div id="qty"></div>
            <p class="hint">Up to ${maxQty} ticket${maxQty === 1 ? '' : 's'} available for this booking.</p>
          </div>
          <div id="form-alert" class="alert alert-error" role="alert" hidden></div>
          <button type="button" class="btn btn-primary btn-lg btn-block" id="confirm-btn">Confirm booking</button>
        </section>

        <aside class="panel" aria-labelledby="h-summary">
          <h2 id="h-summary">Order summary</h2>
          <div class="summary-event">
            ${UI.thumb(ev)}
            <div>
              <h3>${escapeHtml(ev.title)}</h3>
              <p class="meta">${icon('calendar', 15)}<span>${fmtDate(ev.event_date)} · ${fmtTime(ev.event_date)}</span></p>
              <p class="meta">${icon('pin', 15)}<span>${escapeHtml(ev.location)}</span></p>
            </div>
          </div>
          <div class="summary-line"><span>Price per ticket</span><span>${fmtMoney(ev.price)}</span></div>
          <div class="summary-line"><span>Tickets</span><span id="sum-qty">${startQty}</span></div>
          <div class="summary-line total"><span>Total</span><span id="sum-total">${fmtMoney(ev.price * startQty)}</span></div>
        </aside>
      </div>`;

    const sumQty = document.getElementById('sum-qty');
    const sumTotal = document.getElementById('sum-total');
    const qty = UI.stepper(document.getElementById('qty'), {
      min: 1, max: maxQty, value: startQty,
      onChange: (n) => { sumQty.textContent = n; sumTotal.textContent = fmtMoney(ev.price * n); },
    });

    const btn = document.getElementById('confirm-btn');
    const alertBox = document.getElementById('form-alert');
    btn.addEventListener('click', async () => {
      alertBox.hidden = true;
      btn.classList.add('loading');
      try {
        const res = await API.bookings.create({ eventId: ev.id, quantity: qty.get() });
        showSuccess(root, res.data, user);
      } catch (err) {
        btn.classList.remove('loading');
        alertBox.textContent = (err.errors && Object.values(err.errors)[0]) || err.message;
        alertBox.hidden = false;
      }
    });
  }

  function encodeReceipt(receipt) {
    // Demo-only: base64url is not encryption or a signature; production receipts need server verification.
    const bytes = new TextEncoder().encode(JSON.stringify(receipt));
    let binary = '';
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function decodeReceipt(encoded) {
    if (!/^[\w-]+$/.test(encoded) || encoded.length > 8000) throw new Error('This receipt link is invalid.');
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function validReceipt(receipt) {
    return receipt
      && receipt.version === 1
      && typeof receipt.bookingRef === 'string'
      && typeof receipt.title === 'string'
      && typeof receipt.eventDate === 'string'
      && !Number.isNaN(new Date(receipt.eventDate).getTime())
      && typeof receipt.location === 'string'
      && typeof receipt.attendeeName === 'string'
      && typeof receipt.attendeeEmail === 'string'
      && Number.isInteger(receipt.quantity)
      && receipt.quantity > 0
      && Number.isFinite(receipt.total)
      && receipt.total >= 0;
  }

  function saveReceipt(receipt) {
    try {
      const receipts = JSON.parse(localStorage.getItem('bookvent_receipts') || '{}');
      if (!receipts || typeof receipts !== 'object' || Array.isArray(receipts)) {
        throw new Error('Saved receipts are not in the expected format.');
      }
      receipts[receipt.bookingRef] = receipt;
      const refs = Object.keys(receipts);
      while (refs.length > 50) delete receipts[refs.shift()];
      localStorage.setItem('bookvent_receipts', JSON.stringify(receipts));
      return true;
    } catch {
      return false;
    }
  }

  function receiptUrl(receipt) {
    const url = new URL('booking.html', location.href);
    url.hash = `receipt=${encodeReceipt(receipt)}`;
    return url.href;
  }

  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function receiptHtml(receipt, qrCodeDataUrl) {
    const details = [
      ['Booking ID', receipt.bookingRef],
      ['Event', receipt.title],
      ['Date and time', `${fmtDate(receipt.eventDate)} · ${fmtTime(receipt.eventDate)}`],
      ['Location', receipt.location],
      ['Attendee', receipt.attendeeName],
      ['Email', receipt.attendeeEmail],
      ['Tickets', receipt.quantity],
      ['Total', fmtMoney(receipt.total)],
    ];
    const qr = qrCodeDataUrl
      ? `<section><h2>Check-in QR code</h2><img src="${escapeHtml(qrCodeDataUrl)}" alt="Booking QR code"></section>`
      : '';
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Bookvent receipt ${escapeHtml(receipt.bookingRef)}</title>
  <style>
    body{margin:0;padding:32px;background:#f4f5fb;color:#20213b;font:16px/1.5 Arial,sans-serif}
    main{max-width:680px;margin:auto;padding:28px;background:#fff;border:1px solid #e2e4ef;border-radius:16px}
    h1{margin-top:0}dl{margin:24px 0}dl div{display:flex;justify-content:space-between;gap:20px;padding:12px 0;border-bottom:1px solid #e7e8f0}
    dt{color:#62657d}dd{margin:0;text-align:right;font-weight:600;overflow-wrap:anywhere}
    img{display:block;width:240px;max-width:100%;height:auto}p{color:#62657d;font-size:13px}
    @media print{body{padding:0;background:#fff}main{border:0;border-radius:0}}
  </style>
</head>
<body>
  <main>
    <h1>Booking receipt</h1>
    <dl>${details.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>
    ${qr}
    <p>This booking is confirmed; no payment was processed by this demo.</p>
  </main>
</body>
</html>`;
  }

  function openReceiptFromHash(root, payload) {
    try {
      const receipt = decodeReceipt(payload);
      if (!validReceipt(receipt)) throw new Error('This receipt link is invalid.');
      renderReceipt(root, receipt);
    } catch (err) {
      root.innerHTML = UI.emptyState({
        iconName: 'alert',
        title: 'Receipt unavailable',
        text: err.message,
        actionHtml: '<a class="btn btn-primary" href="events.html">Browse events</a>',
      });
    }
  }

  function showSuccess(root, booking, user) {
    const receipt = receiptFromBooking(booking, user);
    const localCopySaved = saveReceipt(receipt);
    renderReceipt(root, receipt, { bookingId: booking.id, localCopySaved });
  }

  function receiptFromBooking(booking, user) {
    return {
      version: 1,
      bookingRef: booking.booking_ref,
      title: booking.title,
      eventDate: booking.event_date,
      location: booking.location,
      attendeeName: user.name,
      attendeeEmail: user.email,
      quantity: booking.quantity,
      total: Number(booking.total_price),
    };
  }

  function renderReceipt(root, receipt, { bookingId, localCopySaved } = {}) {
    document.title = 'Booking receipt · Bookvent';
    const link = receiptUrl(receipt);
    if (bookingId && location.protocol !== 'file:') history.replaceState(null, '', link);
    root.innerHTML = `
      <dialog class="modal receipt-dialog" aria-labelledby="receipt-title">
        <div class="modal-head">
          <h1 class="modal-title" id="receipt-title">Booking receipt</h1>
          <button type="button" class="btn btn-ghost btn-sm" data-receipt-close aria-label="Close receipt">Close</button>
        </div>
        <div class="modal-body">
          <div class="receipt-ref"><span>Booking ID</span><strong>${escapeHtml(receipt.bookingRef)}</strong></div>
          <div class="receipt-layout">
            <div class="receipt-details">
              <div class="summary-line"><span>Event</span><strong>${escapeHtml(receipt.title)}</strong></div>
              <div class="summary-line"><span>Date and time</span><span>${fmtDate(receipt.eventDate)} · ${fmtTime(receipt.eventDate)}</span></div>
              <div class="summary-line"><span>Location</span><span>${escapeHtml(receipt.location)}</span></div>
              <div class="summary-line"><span>Attendee</span><span>${escapeHtml(receipt.attendeeName)}</span></div>
              <div class="summary-line"><span>Email</span><span>${escapeHtml(receipt.attendeeEmail)}</span></div>
              <div class="summary-line"><span>Tickets</span><span>${receipt.quantity}</span></div>
              <div class="summary-line total"><span>Total</span><span>${fmtMoney(receipt.total)}</span></div>
            </div>
            <div class="receipt-code">
              <div id="receipt-qr" class="receipt-qr" aria-live="polite">
                <p class="muted">Preparing your QR code…</p>
              </div>
              <p class="receipt-security">This demo receipt link includes attendee details and is not encrypted or signed. Keep it private. Production receipts should be fetched from the API and verified with a server signature.</p>
            </div>
          </div>
          ${localCopySaved === false ? '<p class="alert alert-error" role="alert">Your booking is confirmed, but this browser could not save a local receipt copy.</p>' : ''}
          <p class="receipt-demo-note">This app records the booking, but does not process a payment.</p>
        </div>
        <div class="modal-foot receipt-actions">
          <button type="button" class="btn btn-secondary" data-download-receipt>Download receipt</button>
          <button type="button" class="btn btn-secondary" data-download-qr disabled>Download QR code</button>
          <button type="button" class="btn btn-secondary" data-copy-receipt>Copy receipt link</button>
          <a class="btn btn-ghost" href="events.html">Browse events</a>
          <a class="btn btn-primary" href="booking.html">My bookings</a>
        </div>
      </dialog>`;

    const dialog = root.querySelector('.receipt-dialog');
    const qrHost = document.getElementById('receipt-qr');
    const downloadQrButton = dialog.querySelector('[data-download-qr]');
    let qrCodeDataUrl = '';
    const goBack = () => { location.href = Auth.isLoggedIn() ? 'booking.html' : 'events.html'; };
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog || event.target.closest('[data-receipt-close]')) dialog.close();
      if (event.target.closest('[data-download-receipt]')) {
        const filename = `bookvent-receipt-${receipt.bookingRef.replace(/[^a-z0-9-]/gi, '')}.html`;
        downloadBlob(filename, new Blob([receiptHtml(receipt, qrCodeDataUrl)], { type: 'text/html;charset=utf-8' }));
        return;
      }
      if (event.target.closest('[data-download-qr]')) {
        try {
          const binary = atob(qrCodeDataUrl.split(',')[1]);
          const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
          const filename = `bookvent-qr-${receipt.bookingRef.replace(/[^a-z0-9-]/gi, '')}.png`;
          downloadBlob(filename, new Blob([bytes], { type: 'image/png' }));
        } catch {
          UI.toast('The QR code is not ready to download.', 'error');
        }
        return;
      }
      if (event.target.closest('[data-copy-receipt]')) {
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
          UI.toast('Clipboard access is unavailable in this browser.', 'error');
          return;
        }
        navigator.clipboard.writeText(link).then(
          () => UI.toast('Receipt link copied.', 'success'),
          () => UI.toast('Could not copy the receipt link.', 'error')
        );
      }
    });
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      dialog.close();
    });
    dialog.addEventListener('close', goBack);
    dialog.showModal();

    if (!bookingId || !Auth.isLoggedIn()) {
      qrHost.innerHTML = '<p class="muted">This receipt was opened from its QR link.</p>';
      return;
    }

    const generateQr = async () => {
      qrHost.innerHTML = '<p class="muted">Preparing your QR code…</p>';
      try {
        const result = await API.bookings.qr(bookingId, link);
        qrCodeDataUrl = result.data.qr_code;
        downloadQrButton.disabled = false;
        qrHost.innerHTML = `<img src="${escapeHtml(qrCodeDataUrl)}" alt="QR code for booking ${escapeHtml(receipt.bookingRef)}">`;
      } catch (err) {
        qrHost.innerHTML = `
          <p class="receipt-qr-error" role="alert">${escapeHtml(err.message)}</p>
          <button type="button" class="btn btn-secondary btn-sm" id="retry-receipt-qr">Retry QR code</button>`;
        document.getElementById('retry-receipt-qr').addEventListener('click', generateQr);
      }
    };
    generateQr();
  }

  /* ============================= My bookings ============================= */
  async function initMyBookings(root) {
    document.title = 'My bookings · Bookvent';
    root.innerHTML = `
      <div class="page-header" style="padding-top:0"><h1>My bookings</h1><p>Everything you’ve booked, in one place.</p></div>
      <div class="booking-list">${[1, 2].map(() => '<div class="skeleton" style="height:132px;border-radius:14px"></div>').join('')}</div>`;

    let bookings = [];
    let tab = 'upcoming';

    const groups = () => ({
      upcoming: bookings.filter((b) => b.status === 'confirmed' && !UI.isEnded(b)),
      past: bookings.filter((b) => b.status === 'confirmed' && UI.isEnded(b)),
      cancelled: bookings.filter((b) => b.status === 'cancelled'),
    });

    const card = (b) => {
      const cancellable = b.status === 'confirmed' && !UI.isEnded(b);
      const badge = b.status === 'cancelled'
        ? '<span class="badge badge-danger">Cancelled</span>'
        : UI.isEnded(b) ? '<span class="badge">Attended</span>' : '<span class="badge badge-success">Confirmed</span>';
      return `
        <article class="booking-card">
          ${UI.thumb(b)}
          <div>
            <div class="booking-top"><a class="booking-title" href="event-detail.html?id=${b.event_id}">${escapeHtml(b.title)}</a>${badge}</div>
            <p class="meta">${icon('calendar', 16)}<span>${fmtDate(b.event_date)} · ${fmtTime(b.event_date)}</span></p>
            <p class="meta">${icon('pin', 16)}<span>${escapeHtml(b.location)}</span></p>
            <p class="meta">${icon('ticket', 16)}<span>${b.quantity} ticket${b.quantity === 1 ? '' : 's'} · ${fmtMoney(b.total_price)}</span></p>
          </div>
          <div class="booking-side">
            <span class="ref">${escapeHtml(b.booking_ref)}</span>
            <div class="booking-actions">
              ${b.status === 'confirmed' ? `<button type="button" class="btn btn-secondary btn-sm" data-receipt="${b.id}" aria-label="View receipt for ${escapeHtml(b.title)}">View receipt</button>` : ''}
              ${cancellable ? `<button type="button" class="btn btn-secondary btn-sm" data-cancel="${b.id}">Cancel booking</button>` : ''}
            </div>
          </div>
        </article>`;
    };

    const emptyFor = {
      upcoming: { title: 'No upcoming bookings', text: 'Find an event you love and book your first ticket.', cta: true },
      past: { title: 'No past bookings', text: 'Events you’ve attended will show up here.' },
      cancelled: { title: 'No cancelled bookings', text: 'Bookings you cancel will be listed here.' },
    };

    function render() {
      const g = groups();
      const tabs = [['upcoming', 'Upcoming'], ['past', 'Past'], ['cancelled', 'Cancelled']]
        .map(([key, label]) => `<button type="button" role="tab" class="tab" data-tab="${key}" aria-selected="${tab === key}">${label}<span class="count">${g[key].length}</span></button>`)
        .join('');
      const list = g[tab];
      const e = emptyFor[tab];
      root.innerHTML = `
        <div class="page-header" style="padding-top:0"><h1>My bookings</h1><p>Everything you’ve booked, in one place.</p></div>
        <div class="tabs" role="tablist" aria-label="Booking status">${tabs}</div>
        ${list.length
          ? `<div class="booking-list">${list.map(card).join('')}</div>`
          : UI.emptyState({ iconName: 'ticket', title: e.title, text: e.text, actionHtml: e.cta ? '<a class="btn btn-primary" href="events.html">Browse events</a>' : '' })}`;
    }

    async function load() {
      try {
        bookings = (await API.bookings.mine()).data;
        // Open the first tab that has something in it.
        const g = groups();
        if (!g[tab].length) tab = ['upcoming', 'past', 'cancelled'].find((k) => g[k].length) || 'upcoming';
        render();
      } catch (err) {
        root.innerHTML = UI.emptyState({
          iconName: 'alert', title: 'We couldn’t load your bookings', text: err.message,
          actionHtml: '<button type="button" class="btn btn-primary" id="retry">Try again</button>',
        });
        document.getElementById('retry').addEventListener('click', load);
      }
    }

    root.addEventListener('click', async (e) => {
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) { tab = tabBtn.dataset.tab; render(); return; }

      const receiptBtn = e.target.closest('[data-receipt]');
      if (receiptBtn) {
        const booking = bookings.find((item) => String(item.id) === receiptBtn.dataset.receipt);
        if (!booking) {
          UI.toast('That booking could not be found.', 'error');
          return;
        }
        const user = Auth.getUser();
        if (!user) {
          UI.toast('Log in again to view this receipt.', 'error');
          return;
        }
        const receipt = receiptFromBooking(booking, user);
        renderReceipt(root, receipt, { bookingId: booking.id, localCopySaved: saveReceipt(receipt) });
        return;
      }

      const cancelBtn = e.target.closest('[data-cancel]');
      if (!cancelBtn) return;
      const ok = await UI.confirmDialog({
        title: 'Cancel this booking?',
        message: 'Your seats will be released for other people. This can’t be undone.',
        confirmText: 'Yes, cancel booking',
        cancelText: 'Keep booking',
        danger: true,
      });
      if (!ok) return;
      cancelBtn.classList.add('loading');
      try {
        await API.bookings.cancel(cancelBtn.dataset.cancel);
        UI.toast('Your booking was cancelled.', 'success');
        await load();
      } catch (err) {
        cancelBtn.classList.remove('loading');
        UI.toast(err.message, 'error');
      }
    });

    load();
  }
})();
