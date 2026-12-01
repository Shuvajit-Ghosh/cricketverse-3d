import { CATS, MATCH } from '../data/stadiumConfig.js';
export const MAX = 6, KEY = 'cv3d.bookings';
export const inr = (n) => '₹' + n.toLocaleString('en-IN');
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = (b) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* storage unavailable */ } };
const matchDay = (b) => new Date(b.date + 7 * 864e5).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const gate = (s) => 'Gate ' + 'ABCD'[(s.id.charCodeAt(0) - 65) % 4];

// Demo booking: cart of up to 6 seats, stored only in this browser. No payment, no server.
export class Booking {
  constructor(seating) {
    this.seating = seating; this.cart = []; this.list = load(); this.onChange = () => { };
    const byId = new Map(seating.seats.map((s) => [s.id, s]));
    for (const b of this.list) for (const x of b.seats) { const s = byId.get(x.id); if (s) { s.sold = true; s.mine = true; } }
    seating.paint();
  }
  sync() { this.seating.cart = new Set(this.cart); this.seating.paint(); this.onChange(); }
  toggle(s) { if (s.sold) return false; const i = this.cart.indexOf(s); if (i >= 0) this.cart.splice(i, 1); else if (this.cart.length < MAX) this.cart.push(s); else return false; this.sync(); return true; }
  total() { return this.cart.reduce((a, s) => a + s.price, 0); }
  clear() { this.cart = []; this.sync(); }
  confirm(name) {
    const b = {
      id: 'CV-' + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 90 + 10), name: name.trim() || 'Guest', date: Date.now(), total: this.total(),
      seats: this.cart.map(({ id, section, row, num, price, cat }) => ({ id, section, row, num, price, cat }))
    };
    this.cart.forEach((s) => { s.sold = true; s.mine = true; }); this.list.unshift(b); save(this.list); this.clear(); return b;
  }
}

const hash = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// Decorative ticket pattern (not a scannable QR code)
export function drawCode(cv, text) {
  const x = cv.getContext('2d'), n = 21, m = cv.width / n; let h = hash(text);
  x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#0a1224';
  const finder = (ox, oy) => { x.fillRect(ox * m, oy * m, 7 * m, 7 * m); x.fillStyle = '#fff'; x.fillRect((ox + 1) * m, (oy + 1) * m, 5 * m, 5 * m); x.fillStyle = '#0a1224'; x.fillRect((ox + 2) * m, (oy + 2) * m, 3 * m, 3 * m); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { h = Math.imul(h ^ (i * 31 + j), 2654435761) >>> 0; if ((i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12)) continue; if (h & 0x100) x.fillRect(i * m, j * m, m, m); }
  finder(0, 0); finder(14, 0); finder(0, 14);
}
export const ticketHTML = (b, i) => `<div class="tk"><div class="ticket"><div class="t-main"><small>${MATCH.format} · ${matchDay(b)}</small><h3>${MATCH.fixture}</h3><small>${MATCH.venue}</small>
<div class="t-seats">${b.seats.map((s) => `<span>${s.id}<i>${CATS[s.cat].label} · ${gate(s)}</i></span>`).join('')}</div>
<div class="t-foot"><div><small>Name</small>${b.name}</div><div><small>Booking</small>${b.id}</div><div><small>Total</small>${inr(b.total)}</div></div></div>
<div class="t-stub"><canvas width="126" height="126" data-code="${b.id}"></canvas><small>Demo · not valid</small></div></div><button class="t-dl" data-i="${i}">Download ticket (PNG)</button></div>`;
export function downloadTicket(b) {
  const c = document.createElement('canvas'); c.width = 900; c.height = 360; const x = c.getContext('2d');
  x.fillStyle = '#f3ecdc'; x.fillRect(0, 0, 900, 360); x.fillStyle = '#c8322f'; x.fillRect(0, 0, 900, 12); x.fillStyle = '#b9ae95'; for (let y = 20; y < 350; y += 14) x.fillRect(622, y, 2, 7);
  x.fillStyle = '#c8322f'; x.font = '700 18px sans-serif'; x.fillText('CRICKETVERSE 3D · DEMO TICKET', 36, 50);
  x.fillStyle = '#1b1b1b'; x.font = '800 46px sans-serif'; x.fillText(MATCH.fixture, 36, 110); x.font = '500 20px sans-serif'; x.fillStyle = '#5d584d'; x.fillText(`${MATCH.venue} · ${MATCH.format} · ${matchDay(b)}`, 36, 142, 580);
  x.fillStyle = '#1b1b1b'; x.font = '600 24px sans-serif'; x.fillText(b.seats.map((s) => s.id).join('   '), 36, 205, 580);
  x.fillStyle = '#5d584d'; x.font = '500 18px sans-serif'; x.fillText(`Name: ${b.name}    Booking: ${b.id}`, 36, 260, 580); x.fillText(`Total: ${inr(b.total)} (simulated)`, 36, 292);
  const q = document.createElement('canvas'); q.width = q.height = 210; drawCode(q, b.id); x.drawImage(q, 650, 60, 200, 200); x.fillText('Not a valid entry ticket', 650, 300);
  c.toBlob((bl) => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = `${b.id}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
}
