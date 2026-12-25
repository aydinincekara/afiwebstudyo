// Hazır sitelerdeki çizimlerin ortak araçları. Bütün çizimler AFİ Web Stüdyo için yapıldı; öğrenci dilediği gibi değiştirebilir.
export const y1 = (v) => Math.round(v * 10) / 10;
/** Her çalıştırmada aynı sonucu veren rastgele sayı üreteci. */
export const zar = (tohum) => () => { tohum = (tohum + 0x6D2B79F5) | 0; let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const svg = (w, h, ic, ek = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${ek}>${ic}</svg>`;
export const yol = (d, ek = '') => `<path d="${d}"${ek}/>`;
export const dik = (x, y, w, h, f, ek = '') => `<rect x="${y1(x)}" y="${y1(y)}" width="${y1(w)}" height="${y1(h)}" fill="${f}"${ek}/>`;
export const daire = (x, y, r, f, ek = '') => `<circle cx="${y1(x)}" cy="${y1(y)}" r="${y1(r)}" fill="${f}"${ek}/>`;
export const cok = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
export const nokta = (l) => l.map(([x, y]) => `${y1(x)} ${y1(y)}`).join('L');
/** Noktalardan geçen yumuşak kapalı ya da açık eğri. */
export function egri(l, kapali = false) {
  const n = l.length, al = (i) => (kapali ? l[(i + n) % n] : l[Math.max(0, Math.min(n - 1, i))]); let d = `M${nokta([l[0]])}`;
  for (let i = 0; i < (kapali ? n : n - 1); i++) { const [a, b, c, e] = [al(i - 1), al(i), al(i + 1), al(i + 2)]; d += `C${y1(b[0] + (c[0] - a[0]) / 6)} ${y1(b[1] + (c[1] - a[1]) / 6)} ${y1(c[0] - (e[0] - b[0]) / 6)} ${y1(c[1] - (e[1] - b[1]) / 6)} ${y1(c[0])} ${y1(c[1])}`; }
  return d + (kapali ? 'Z' : '');
}
/** Ucu sivri yaprak: (0,0)'dan sağa doğru uzar. */
export const yaprak = (boy, en, uc = 0.4) => `M0 0C${y1(boy * 0.15)} ${y1(-en)} ${y1(boy * (1 - uc))} ${y1(-en)} ${y1(boy)} 0C${y1(boy * (1 - uc))} ${y1(en)} ${y1(boy * 0.15)} ${y1(en)} 0 0Z`;
/** Piksel çizim: fn(x, y) renk ya da null döndürür; yan yana aynı renkler birleşir. */
export function piksel(w, h, fn, boy = 1) {
  const yollar = new Map();
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) { const r = fn(x, y); let u = 1; while (x + u < w && fn(x + u, y) === r) u++; if (r) yollar.set(r, `${yollar.get(r) || ''}M${x * boy} ${y * boy}h${u * boy}v${boy}h${-u * boy}z`); x += u; }
  return [...yollar].map(([r, d]) => `<path fill="${r}" d="${d}"/>`).join('');
}
