import { CATS, MATCH, SUPPORT } from '../data/stadiumConfig.js';
import { MAX, inr, drawCode, ticketHTML, downloadTicket } from './Booking.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];

export function initUI(a) {
  const nav = $('#nav'), seats = a.seating.seats, bk = a.booking, show = (id) => $(id).classList.remove('hidden');
  document.addEventListener('click', (e) => { const m = e.target.closest('[data-close]') || (e.target.classList.contains('modal') ? e.target : null); if (m) (m.closest('.modal') || m).classList.add('hidden'); });
  $('#burger').onclick = () => nav.classList.toggle('open');
  $('#nInfo').onclick = () => { $('#info').classList.toggle('open'); nav.classList.remove('open'); };
  $('#nGuide').onclick = () => { show('#guide'); nav.classList.remove('open'); };
  $('#nTix').onclick = () => { showTickets(bk.list, 'My tickets'); nav.classList.remove('open'); };
  $('#nSupport').onclick = () => { showSupport(); nav.classList.remove('open'); };
  $('#venue').textContent = MATCH.venue; $('#fixture').textContent = `${MATCH.fixture} · ${MATCH.format}`;
  const stats = () => { const free = seats.filter((s) => !s.sold).length; $('#stats').innerHTML = [[seats.length.toLocaleString(), 'Seats'], [free.toLocaleString(), 'Available'], [Object.keys(CATS).length, 'Categories']].map(([b, l]) => `<div><b>${b}</b><span>${l}</span></div>`).join(''); };
  stats();
  $('#cats').innerHTML = ['all', ...Object.keys(CATS)].map((k) => { const c = CATS[k]; return `<button data-cat="${k}" class="${k === 'all' ? 'on' : ''}"><i style="background:${c ? c.color : '#fff'}"></i>${c ? c.label : 'All seats'}<small>${c ? 'from ' + inr(c.price) : ''}</small></button>`; }).join('');
  $$('#cats button').forEach((b) => (b.onclick = () => { $$('#cats button').forEach((x) => x.classList.toggle('on', x === b)); a.seating.setFilter(b.dataset.cat === 'all' ? null : b.dataset.cat); }));
  $$('[data-view]').forEach((b) => (b.onclick = () => { a.goView(b.dataset.view); nav.classList.remove('open'); }));
  $('#zin').onclick = () => a.cam.zoom(0.75); $('#zout').onclick = () => a.cam.zoom(1.33); $('#reset').onclick = a.reset;
  $$('[data-light]').forEach((b) => (b.onclick = () => { $$('[data-light]').forEach((x) => x.classList.toggle('on', x === b)); a.lighting.set(b.dataset.light); }));
  $('#match').onclick = (e) => e.currentTarget.classList.toggle('on', a.toggleMatch());
  $('#snd').classList.toggle('on', a.soundOn); $('#snd').onclick = (e) => e.currentTarget.classList.toggle('on', a.toggleSound());
  $('#gfx').value = a.quality; $('#gfx').onchange = (e) => a.setQuality(e.target.value);
  const fs = $('#fs'); if (!document.fullscreenEnabled) fs.classList.add('hidden');
  fs.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  $('#fpExit').onclick = a.exitFp; $('#fpPrev').onclick = () => a.stepSeat(-1); $('#fpNext').onclick = () => a.stepSeat(1);
  $('#fpBook').onclick = () => { if (a.seating.sel) bk.toggle(a.seating.sel); };

  function showTickets(list, title) {
    $('#tkBody').innerHTML = `<h3>${title}</h3>${list.length ? list.map(ticketHTML).join('') : '<p class="mut">No tickets yet. Select seats in the stadium and press “Book tickets”.</p>'}<button data-close>Close</button>`;
    $$('#tkBody canvas').forEach((c) => drawCode(c, c.dataset.code)); $$('#tkBody .t-dl').forEach((b) => (b.onclick = () => downloadTicket(list[b.dataset.i])));
    $$('#tkBody .ticket').forEach((t) => {
      t.onpointermove = (e) => { const r = t.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5; t.style.transform = `perspective(900px) rotateY(${dx * 14}deg) rotateX(${-dy * 14}deg)`; };
      t.onpointerleave = () => (t.style.transform = '');
    });
    show('#tickets');
  }
  function showSupport() {
    $('#spBody').innerHTML = `<h3>Support CricketVerse 3D</h3><p class="mut">Enjoying this project? You can support its developer by scanning the QR code.</p>
      <div class="spq"><img class="qr" src="${import.meta.env.BASE_URL}${SUPPORT.qr}" alt="Support QR code" onerror="this.outerHTML='<p class=&quot;mut&quot;>QR code coming soon.</p>'">
      <p class="thanks">Thank you for supporting CricketVerse 3D. Every bit of support keeps me building. ♥</p></div>
      ${SUPPORT.upi ? `<p>UPI ID: <b>${SUPPORT.upi}</b></p>` : ''}<a class="btn gold" href="${SUPPORT.url}" target="_blank" rel="noopener">★ Follow @${SUPPORT.github} on GitHub</a><button data-close>Close</button>`;
    show('#support');
  }
  function checkout() {
    $('#coBody').innerHTML = `<h3>Confirm booking</h3><ul class="cl">${bk.cart.map((s) => `<li><span>${s.id} <small>${CATS[s.cat].label}</small></span><b>${inr(s.price)}</b></li>`).join('')}</ul><div class="price">${inr(bk.total())}</div>
      <label>Name on ticket<input id="coName" maxlength="28" placeholder="Your name" autocomplete="off"></label><p class="mut sm">Demo booking: no payment is taken and nothing leaves your browser.</p>
      <div class="row"><button class="gold" id="coOk">Confirm booking</button><button data-close>Cancel</button></div>`;
    show('#checkout');
    $('#coOk').onclick = () => { const b = bk.confirm($('#coName').value); $('#checkout').classList.add('hidden'); stats(); showTickets([b], 'Booking confirmed'); };
  }
  function renderCart() {
    const c = $('#cart'); if (!bk.cart.length) { c.classList.add('hidden'); return; } c.classList.remove('hidden');
    c.innerHTML = `<h4>Your booking · ${bk.cart.length}/${MAX}</h4><ul class="cl">${bk.cart.map((s, i) => `<li><span>${s.id} <small>${CATS[s.cat].label}</small></span><b>${inr(s.price)}</b><button data-rm="${i}" aria-label="Remove seat">✕</button></li>`).join('')}</ul>
      <div class="price">${inr(bk.total())}</div><div class="row"><button class="gold" id="cBook">Book tickets</button><button id="cClear">Clear</button></div>`;
    $$('#cart [data-rm]').forEach((b) => (b.onclick = () => bk.toggle(bk.cart[b.dataset.rm]))); $('#cClear').onclick = () => bk.clear(); $('#cBook').onclick = checkout;
  }
  function fpLabel(s) { const b = $('#fpBook'); b.disabled = s.sold; b.textContent = s.mine ? 'Your seat' : s.sold ? 'Sold' : bk.cart.includes(s) ? 'Remove' : 'Add to booking'; }
  const api = {
    showSeat(s) {
      const c = CATS[s.cat], p = $('#seat'), inCart = bk.cart.includes(s); p.classList.remove('hidden');
      p.innerHTML = `<button class="x" id="sx" aria-label="Close">✕</button><small class="tag" style="--c:${c.color}">${c.label}</small><h3>Seat ${s.id}</h3>
        <dl><div><dt>Section</dt><dd>${s.section}</dd></div><div><dt>Row</dt><dd>${s.row}</dd></div><div><dt>Seat</dt><dd>${s.num}</dd></div><div><dt>Status</dt><dd class="${s.sold && !s.mine ? 'sold' : 'free'}">${s.mine ? 'Your ticket' : s.sold ? 'Sold' : 'Available'}</dd></div></dl>
        <div class="price">${inr(s.price)}<small> simulated price</small></div>
        <button id="sAdd" class="${inCart ? '' : 'gold'}" ${s.sold ? 'disabled' : ''}>${inCart ? 'Remove from booking' : 'Add to booking'}</button><button id="sfp">View from seat</button>`;
      $('#sx').onclick = a.deselect; $('#sfp').onclick = a.enterFp; $('#sAdd').onclick = () => { if (!bk.toggle(s)) $('#sAdd').textContent = `Max ${MAX} seats`; };
    },
    fpInfo(s) { $('#fpInfo').textContent = `Seat ${s.id} · ${s.section} · ${inr(s.price)}`; fpLabel(s); },
    tip(s, x, y) {
      const t = $('#tip'); if (!s) { t.classList.add('hidden'); return; }
      t.textContent = `${s.id} · ${CATS[s.cat].label} · ${inr(s.price)} · ${s.mine ? 'Your ticket' : s.sold ? 'Sold' : 'Available'}`; t.style.left = Math.min(x + 14, innerWidth - 260) + 'px'; t.style.top = y + 16 + 'px'; t.classList.remove('hidden');
    },
    hideSeat() { $('#seat').classList.add('hidden'); },
    refresh() { renderCart(); const s = a.seating.sel; if (s) { if (!$('#seat').classList.contains('hidden')) api.showSeat(s); fpLabel(s); } },
  };
  bk.onChange = api.refresh;
  return api;
}
