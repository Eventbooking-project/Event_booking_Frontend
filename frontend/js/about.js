(function () {
  'use strict';

  UI.onReady(async () => {
    const host = document.getElementById('about-stats');
    const note = document.getElementById('about-stats-note');
    try {
      const { stats } = (await API.events.explore()).data;
      const values = [
        [stats.events_hosted, 'Events listed'],
        [stats.tickets_booked, 'Tickets booked'],
        [stats.members, 'Community members'],
      ];
      host.innerHTML = values.map(([value, label]) => `
        <div class="number-card"><strong>${new Intl.NumberFormat(UI.CONFIG.locale).format(value)}</strong><span>${label}</span></div>
      `).join('');
    } catch {
      note.textContent = 'Live community figures are temporarily unavailable.';
    }
  });
})();
