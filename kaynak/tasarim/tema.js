// Sayfa temaları: renk takımı ve yazı tipi. Değerler stil.css içinde CSS değişkeni olur.
export const PALETLER = {
  kobalt: { ad: 'Kobalt', zemin: '#FFFFFF', yuzey: '#F1F3FC', yazi: '#1B1A3D', soluk: '#5A5982', ana: '#3048F0', anaYazi: '#FFFFFF', vurgu: '#FFC53D', cizgi: '#D8DCEB' },
  nar: { ad: 'Nar', zemin: '#FFF7F5', yuzey: '#FFFFFF', yazi: '#3A0D1A', soluk: '#84525F', ana: '#B3123F', anaYazi: '#FFFFFF', vurgu: '#F2A33A', cizgi: '#F0D3D3' },
  cini: { ad: 'Çini', zemin: '#F3FAFB', yuzey: '#FFFFFF', yazi: '#0B2C40', soluk: '#45697C', ana: '#00728A', anaYazi: '#FFFFFF', vurgu: '#E4572E', cizgi: '#CBE1E6' },
  siyanotip: { ad: 'Siyanotip', zemin: '#E8F0F8', yuzey: '#FFFFFF', yazi: '#0B2240', soluk: '#47607F', ana: '#123F7C', anaYazi: '#F3F8FE', vurgu: '#D2E05F', cizgi: '#BFD1E5' },
  zeytin: { ad: 'Zeytin', zemin: '#FAFAF0', yuzey: '#FFFFFF', yazi: '#25290F', soluk: '#626744', ana: '#55631A', anaYazi: '#FFFFFF', vurgu: '#D9A400', cizgi: '#DEDFC5' },
  fistik: { ad: 'Fıstık', zemin: '#E9F3DC', yuzey: '#FFFFFF', yazi: '#1C2A12', soluk: '#51613E', ana: '#35661D', anaYazi: '#FFFFFF', vurgu: '#FF9D73', cizgi: '#C6D9AF' },
  safran: { ad: 'Safran', zemin: '#FFC928', yuzey: '#FFE08A', yazi: '#17130A', soluk: '#5A4704', ana: '#17130A', anaYazi: '#FFC928', vurgu: '#FFFFFF', cizgi: '#17130A' },
  murdum: { ad: 'Mürdüm', zemin: '#FBF4FA', yuzey: '#FFFFFF', yazi: '#2B1030', soluk: '#6F5175', ana: '#7A1F7C', anaYazi: '#FFFFFF', vurgu: '#F6B73C', cizgi: '#E6D1E8' },
  seker: { ad: 'Pamuk şeker', zemin: '#FFEFF6', yuzey: '#FFFFFF', yazi: '#3B0A2A', soluk: '#7F4C6C', ana: '#B8175A', anaYazi: '#FFFFFF', vurgu: '#7BE0D6', cizgi: '#F3C9DD' },
  gazete: { ad: 'Gazete', zemin: '#EFEFEB', yuzey: '#FFFFFF', yazi: '#14181A', soluk: '#53595C', ana: '#005C48', anaYazi: '#FFFFFF', vurgu: '#F5D547', cizgi: '#B4B8B4' },
  kagit: { ad: 'Kâğıt', zemin: '#FFFFFF', yuzey: '#F4F4F4', yazi: '#111111', soluk: '#5C5C5C', ana: '#111111', anaYazi: '#FFFFFF', vurgu: '#FF7468', cizgi: '#D9D9D9' },
  gece: { ad: 'Gece', zemin: '#12122B', yuzey: '#1E1E42', yazi: '#F2F3FF', soluk: '#A9ABD0', ana: '#FFC53D', anaYazi: '#1B1A3D', vurgu: '#6F86FF', cizgi: '#35356A' },
  fener: { ad: 'Fener', zemin: '#07252E', yuzey: '#0F3843', yazi: '#E7F5F4', soluk: '#96BBBE', ana: '#FFD36B', anaYazi: '#07252E', vurgu: '#FF9A76', cizgi: '#24535F' },
  tahta: { ad: 'Kara tahta', zemin: '#1D3A2D', yuzey: '#29493A', yazi: '#F4F7EE', soluk: '#B3C9B9', ana: '#FFE08A', anaYazi: '#1D3A2D', vurgu: '#FFA08C', cizgi: '#476B58' },
};

/* baslikKalinlik: ailenin elimizdeki kalınlığı. Tarayıcı olmayan kalınlığı şişirerek taklit etmesin. */
export const YAZITIPLERI = {
  sade: { ad: 'Sade', metin: '"Segoe UI", system-ui, sans-serif', baslik: '"Segoe UI", system-ui, sans-serif' },
  teknik: { ad: 'Teknik', metin: 'Barlow, "Segoe UI", sans-serif', baslik: '"Barlow Condensed", Bahnschrift, sans-serif', dosyalar: ['barlow-400', 'barlow-600', 'barlow-condensed-700'] },
  yuvarlak: { ad: 'Yuvarlak', metin: 'Nunito, "Segoe UI", sans-serif', baslik: '"Baloo 2", Nunito, sans-serif', dosyalar: ['nunito-400', 'nunito-700', 'baloo-2-700'] },
  afis: { ad: 'Afiş', metin: 'Archivo, "Segoe UI", sans-serif', baslik: '"Dela Gothic One", Archivo, sans-serif', baslikKalinlik: 400, dosyalar: ['archivo-400', 'archivo-700', 'dela-gothic-one-400'] },
  atolye: { ad: 'Atölye', metin: '"Familjen Grotesk", "Segoe UI", sans-serif', baslik: 'Syne, "Familjen Grotesk", sans-serif', baslikKalinlik: 800, dosyalar: ['familjen-grotesk-400', 'familjen-grotesk-700', 'syne-800'] },
  muze: { ad: 'Müze', metin: '"Familjen Grotesk", "Segoe UI", sans-serif', baslik: '"Young Serif", Georgia, serif', baslikKalinlik: 400, dosyalar: ['familjen-grotesk-400', 'familjen-grotesk-700', 'young-serif-400'] },
  gazete: { ad: 'Gazete', metin: 'Newsreader, Georgia, serif', baslik: '"Alfa Slab One", Rockwell, serif', baslikKalinlik: 400, dosyalar: ['newsreader-400', 'newsreader-700', 'alfa-slab-one-400'] },
  kitap: { ad: 'Kitap', metin: 'Literata, Georgia, serif', baslik: 'Literata, Georgia, serif', dosyalar: ['literata-400', 'literata-700'] },
  elyazisi: { ad: 'El yazısı', metin: '"Patrick Hand", "Segoe Print", sans-serif', baslik: '"Caveat Brush", "Patrick Hand", sans-serif', baslikKalinlik: 400, dosyalar: ['patrick-hand-400', 'caveat-brush-400'] },
  daktilo: { ad: 'Daktilo', metin: '"Courier Prime", "Courier New", monospace', baslik: '"Courier Prime", "Courier New", monospace', dosyalar: ['courier-prime-400', 'courier-prime-700'] },
  piksel: { ad: 'Piksel', metin: 'Barlow, "Segoe UI", sans-serif', baslik: '"Pixelify Sans", Barlow, sans-serif', baslikKalinlik: 600, dosyalar: ['barlow-400', 'barlow-600', 'pixelify-sans-600'] },
};
export const YAZITIPI_AILESI = { archivo: 'Archivo', 'alfa-slab-one': 'Alfa Slab One', barlow: 'Barlow', 'barlow-condensed': 'Barlow Condensed', 'baloo-2': 'Baloo 2', 'caveat-brush': 'Caveat Brush', 'courier-prime': 'Courier Prime', 'dela-gothic-one': 'Dela Gothic One', 'familjen-grotesk': 'Familjen Grotesk', literata: 'Literata', newsreader: 'Newsreader', nunito: 'Nunito', 'patrick-hand': 'Patrick Hand', 'pixelify-sans': 'Pixelify Sans', syne: 'Syne', 'young-serif': 'Young Serif' };

/** Bir temanın @font-face kuralları; yol: yazı tipi dosyalarının klasörü. */
export function yaziTipiKurallari(anahtar, yol) {
  const kurallar = [];
  for (const d of YAZITIPLERI[anahtar]?.dosyalar || []) {
    const i = d.lastIndexOf('-'), aile = d.slice(0, i), kalinlik = d.slice(i + 1);
    for (const [alt, aralik] of [['latin-ext', 'U+0100-02BA,U+1E00-1E9F,U+20A0-20C0'], ['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122']]) {
      kurallar.push(`@font-face { font-family: "${YAZITIPI_AILESI[aile]}"; font-weight: ${kalinlik}; font-display: swap; src: url("${yol}${d}-${alt}.woff2") format("woff2"); unicode-range: ${aralik}; }`);
    }
  }
  return kurallar.join('\n');
}
export const yaziTipiDosyalari = (anahtar) => (YAZITIPLERI[anahtar]?.dosyalar || []).flatMap((d) => [`${d}-latin.woff2`, `${d}-latin-ext.woff2`]);

/* ------------------------------------------------------------------ renk hesapları */
const coz = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const yaz = (r) => `#${r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
/** a rengine t kadar (0-1) b karıştırır. */
export const karistir = (a, b, t) => { const x = coz(a), y = coz(b); return yaz(x.map((v, i) => v + (y[i] - v) * t)); };
const isik = (h) => { const r = coz(h); if (!r) return null; const k = r.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
/** İki rengin karşıtlık oranı (WCAG). */
export function karsitlik(a, b) { const x = isik(a), y = isik(b); return x === null || y === null ? null : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const ustYazi = (zemin, koyu = '#1B1A3D') => (karsitlik(koyu, zemin) >= karsitlik('#FFFFFF', zemin) ? koyu : '#FFFFFF');
/** Rengi, zeminde okunana kadar en az değiştirerek koyultur ya da açar. */
export function okunurYap(renk, zemin, oran = 4.5) {
  if (karsitlik(renk, zemin) >= oran) return renk;
  const uc = isik(zemin) > 0.18 ? '#000000' : '#FFFFFF';
  for (let t = 0.02; t <= 1; t += 0.02) { const y = karistir(renk, uc, t); if (karsitlik(y, zemin) >= oran) return y; }
  return uc;
}

/* Kendi renklerin: dört renk seçilir, ötekiler onlardan türetilir. */
export const OZEL_ILK = { zemin: '#FFFFFF', yazi: '#1B1A3D', ana: '#3048F0', vurgu: '#FFC53D' };
function ozelPalet(r) {
  const { zemin, yazi, ana, vurgu } = { ...OZEL_ILK, ...r }, acik = isik(zemin) > 0.18;
  const yuzey = acik ? (karsitlik(zemin, '#FFFFFF') < 1.03 ? karistir(zemin, yazi, 0.045) : karistir(zemin, '#FFFFFF', 0.72)) : karistir(zemin, '#FFFFFF', 0.08);
  let soluk = yazi; for (let t = 0.4; t > 0; t -= 0.04) { const y = karistir(yazi, zemin, t); if (karsitlik(y, zemin) >= 4.6 && karsitlik(y, yuzey) >= 4.6) { soluk = y; break; } }
  return { ad: 'Kendi renklerin', zemin, yuzey, yazi, soluk, ana, anaYazi: ustYazi(ana, acik ? '#1B1A3D' : zemin), vurgu, cizgi: karistir(zemin, yazi, 0.17) };
}
/** Projenin renkleri: hazır takım ya da kendi seçtiği renkler. */
export function paletAl(tema = {}) {
  const p = tema.palet === 'ozel' ? ozelPalet(tema.renkler) : PALETLER[tema.palet] || PALETLER.kobalt;
  return { ...p, vurguYazi: ustYazi(p.vurgu) };
}
/** Kendi renklerinde okunmayan çiftler: [{ ne, oran, renk: düzeltilecek alan, onerilen }] */
export function okunmayanlar(tema) {
  const p = paletAl(tema);
  return [['yazi', 'Yazı', p.yazi, p.zemin], ['ana', 'Bağlantı', p.ana, p.zemin]].map(([renk, ne, a, b]) => ({ ne, renk, oran: karsitlik(a, b), onerilen: okunurYap(a, b) })).filter((x) => x.oran < 4.5);
}
