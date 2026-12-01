export const GROUND = { rx: 72, rz: 62 };
export const ROWS = 18, SECTIONS = 16, LOWER = 9;
export const CATS = {
  general: { label: 'General', color: '#2f64b5', price: 1800 },
  premium: { label: 'Premium', color: '#1e8f6a', price: 4800 },
  pavilion: { label: 'Pavilion', color: '#c8892a', price: 9500 },
  vip: { label: 'VIP Box', color: '#8e3b5e', price: 22000 },
};
export const SOLD = '#4a4e57';
export const MATCH = { venue: 'CricketVerse International', fixture: 'IND v AUS', format: 'ODI · Day/Night' };
export const rowGeom = (r) => { const u = r >= LOWER ? 1 : 0; return { off: 9 + r * 0.95 + u * 5, y: 0.6 + r * 0.55 + u * 3 }; };
export const VIEWS = {
  overview: { p: [0, 105, 150], t: [0, 0, 0] },
  aerial: { p: [0, 240, 30], t: [0, 0, 0] },
  pavilion: { p: [0, 9, 40], t: [0, 20, -94] },
  bowler: { p: [-17, 3.2, 0], t: [40, 1.5, 0] },
  pitch: { p: [15, 1.8, 7], t: [0, 0.7, 0] },
};
export const SUPPORT = { github: 'Shuvajit-Ghosh', url: 'https://github.com/Shuvajit-Ghosh', qr: 'support-qr.png', upi: '' };
