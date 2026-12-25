// Gökyüzü yarışmasının piksel çizimleri.
import { zar, svg, piksel } from './temel.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Işık alan küre: renkler koyudan açığa; bant verilirse gaz devleri gibi çizgili olur. */
const kure = (cx, cy, r, renkler, bant = null) => (x, y) => { const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / r, k = dx * dx + dy * dy; if (k > 1) return null; const z = Math.sqrt(1 - k), isik = Math.max(0, -dx * 0.62 - dy * 0.5 + z * 0.6), esik = BAYER[(y % 4) * 4 + (x % 4)] / 16 * 0.16 - 0.08, n = isik + esik; const t = n < 0.2 ? 0 : n < 0.52 ? 1 : n < 0.9 ? 2 : 3; const l = bant ? bant(dx, dy, renkler) : renkler; return l[Math.min(t, l.length - 1)]; };
const kat = (...l) => (x, y) => { for (const f of l) { const r = f(x, y); if (r) return r; } return null; };

export const gezegenler = () => { const W = 240, H = 110, r = zar(77), yildiz = new Map();
  for (let i = 0; i < 95; i++) yildiz.set(`${Math.floor(r() * W)},${Math.floor(r() * H)}`, r() > 0.75 ? '#FFC53D' : r() > 0.4 ? '#F2F3FF' : '#6F86FF');
  for (const [x, y] of [[30, 22], [150, 14], [96, 84], [222, 92]]) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) yildiz.set(`${x + a},${y + b}`, '#F2F3FF');
  const SX = 176, SY = 54, halka = (on) => (x, y) => { const c = Math.cos(-0.32), s = Math.sin(-0.32), dx = x + 0.5 - SX, dy = y + 0.5 - SY, u = dx * c + dy * s, v = -dx * s + dy * c, k = Math.sqrt((u / 56) ** 2 + (v / 13) ** 2); if (k > 1 || k < 0.66 || (on ? v <= 0 : v > 0)) return null; return k > 0.93 ? '#8E6BE8' : k > 0.86 ? '#12122B' : k > 0.76 ? '#C9B4FF' : '#8E6BE8'; };
  const saturn = kure(SX, SY, 31, null, (dx, dy) => { const v = dy + dx * 0.32; return Math.abs(v) < 0.14 ? ['#7A3B12', '#C86A1E', '#F49B3B', '#FFD08A'] : v > 0.42 || v < -0.62 ? ['#6B2F1A', '#B4552A', '#E07B45', '#F9B07A'] : ['#7E4A12', '#D98A1F', '#FFC53D', '#FFE9A8']; });
  const dunya = kure(62, 64, 17, null, (dx, dy) => (Math.sin(dx * 5.2 + 1.2) + Math.cos(dy * 6.1 + dx * 3) > 0.62 ? ['#0E4B3B', '#1F7A55', '#39B27A', '#8FE0A8'] : Math.abs(dy) > 0.86 ? ['#8FA4D8', '#C9D6F7', '#FFFFFF', '#FFFFFF'] : ['#15215C', '#2A45B8', '#4F74F2', '#9CB8FF']));
  const mars = kure(110, 24, 9, ['#5E1A1A', '#A8322A', '#E4572E', '#FF9A76']), ay = kure(90, 46, 5, ['#4A4C78', '#8486B8', '#C6C8EC', '#F2F3FF']);
  const kuyruklu = (x, y) => { const t = (x - 12) / 34, m = 96 - t * 14; if (t < 0 || t > 1) return null; const g = 0.4 + t * 2.2; return Math.abs(y - m) <= g ? (t > 0.86 ? '#FFFFFF' : t > 0.55 ? '#FFE9A8' : (x + y) % 2 ? '#FFC53D' : null) : null; };
  return svg(W, H, piksel(W, H, kat(halka(true), saturn, halka(false), ay, dunya, mars, kuyruklu, (x, y) => yildiz.get(`${x},${y}`) || null)), ' shape-rendering="crispEdges"'); };
const harita = (satirlar, renk) => svg(satirlar[0].length, satirlar.length, piksel(satirlar[0].length, satirlar.length, (x, y) => renk[satirlar[y][x]] || null), ' shape-rendering="crispEdges"');
export const kupa = () => harita([
  '....................', '...kkkkkkkkkkkkkk...', '...kaassssssssook...', '.kkkkassssssssokkkk.', 'kaak.kasssssssok.kok', 'kak..kaswssssook..ok', 'kak..kaswwsssook..ok', 'kaak.kasswsssook.kok', '.kaakkassssssookkok.', '..kkkkasssssskkkkk..', '.....kasssssook.....', '......kasssook......', '.......kkssokk......', '.........kok........', '.........kok........', '........kassok......', '.......kkkkkkkk.....', '......kmmmmmmmmk....', '......kmmffffmmk....', '......kmmmmmmmmk....', '......kkkkkkkkkk....', '....................',
], { k: '#1B1230', a: '#FFF1B8', s: '#FFC53D', o: '#D98A1F', w: '#FFFFFF', m: '#6F86FF', f: '#F2F3FF' });
export const roket = () => harita([
  '.......kk.......', '......kwwk......', '.....kwwwwk.....', '.....kwwwgk.....', '....kwwwwggk....', '....kwbbwwgk....', '....kbccbwgk....', '....kbccbwgk....', '....kwbbwwgk....', '....kwwwwwgk....', '...kkwwwwwgkk...', '..krkwwwwwgkrk..', '.krrkwwwwwgkrrk.', '.krrkwwwwggkrrk.', '.krkkkkkkkkkkrk.', '.kk..koookk..kk.', '.....oyyyo......', '......yyy.......', '......oyo.......', '.......y........',
], { k: '#1B1230', w: '#F2F3FF', g: '#A9ABD0', b: '#3048F0', c: '#9CB8FF', r: '#E4572E', o: '#FF9A3D', y: '#FFE28A' });
export const hepsi = () => ({ genis_gezegenler: gezegenler(), kupa: kupa(), roket: roket() });
