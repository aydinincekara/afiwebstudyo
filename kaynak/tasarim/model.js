// Sayfa ağacı: { ad, tur, oz: {özellikler}, stil: {görünüm}, cocuklar: [], yer: {x,y,w,h} yalnız sahnede }
import { turBul, varsayilanlar } from './katalog.js';
import { bosAd } from './ad.js';

export const kokYap = () => ({ ad: 'sayfa', tur: 'sayfa', oz: {}, stil: {}, cocuklar: [] });

export function* gez(dugum, ust = null) { yield [dugum, ust]; for (const c of dugum.cocuklar || []) yield* gez(c, dugum); }
export const bul = (kok, ad) => { for (const [d] of gez(kok)) if (d.ad === ad) return d; return null; };
export const ustBul = (kok, ad) => { for (const [d, u] of gez(kok)) if (d.ad === ad) return u; return null; };
export const adlar = (kok) => new Set([...gez(kok)].map(([d]) => d.ad));
export const icinde = (dugum, ad) => [...gez(dugum)].some(([d]) => d.ad === ad);
export const kapMi = (d) => d.tur === 'sayfa' || !!turBul(d.tur).kap;

const SAHNE_BOYU = { dugme: [18, 12], yazi: [24, 8], baslik: [30, 12], simge: [10, 16], resim: [16, 24], kamera: [36, 48], gosterge: [20, 24], kutu: [24, 30], tuval: [40, 50], kaydirici: [28, 12], ilerleme: [30, 6], grafik: [36, 34] };

/** Yeni bileşen: adı ve ilk özellikleri hazır gelir. */
export function yeni(kok, tur, ek = {}, dolu = adlar(kok)) {
  const t = turBul(tur), ad = bosAd(t.tur, dolu);
  return { ad, tur, oz: { ...varsayilanlar(tur), ...ek.oz }, stil: { ...t.vs, ...ek.stil }, ...(t.kap ? { cocuklar: [] } : {}) };
}

/** Bir parçayı (hazır bölüm, kopyalanan bileşen) ağaca uygun adlarla çoğaltır. */
export function cogalt(kok, parca, dolu = adlar(kok)) {
  const d = structuredClone(parca);
  for (const [n] of gez(d)) { const on = n.ad?.replace(/\d+$/, '') || turBul(n.tur).tur; n.ad = !n.ad || dolu.has(n.ad) ? bosAd(on, dolu) : n.ad; dolu.add(n.ad); n.oz = { ...varsayilanlar(n.tur), ...n.oz }; n.stil ||= {}; if (turBul(n.tur).kap) n.cocuklar ||= []; }
  return d;
}

/** Konabileceği en yakın kabı ve sırayı düzeltir: bölümler yalnızca sayfanın kendisine konur. */
export function uygunYer(kok, dugum, ust, sira) {
  if (turBul(dugum.tur).yalnizKok && ust !== kok) {
    let a = ust;
    while (ustBul(kok, a.ad) && ustBul(kok, a.ad) !== kok) a = ustBul(kok, a.ad);
    return [kok, kok.cocuklar.indexOf(a) + 1];
  }
  return [ust, sira];
}

export function ekle(kok, dugum, ustAd = 'sayfa', sira = Infinity, yer = null) {
  let ust = bul(kok, ustAd) || kok;
  if (!kapMi(ust)) { const u = ustBul(kok, ust.ad); sira = u.cocuklar.indexOf(ust) + 1; ust = u; }
  [ust, sira] = uygunYer(kok, dugum, ust, sira);
  sahneYeri(ust, dugum, yer);
  ust.cocuklar.splice(Math.min(sira, ust.cocuklar.length), 0, dugum);
  return dugum;
}

function sahneYeri(ust, d, yer) {
  if (ust.tur === 'sahne') {
    const [w, h] = SAHNE_BOYU[d.tur] || [24, 14];
    d.yer = { w, h, x: 50 - w / 2, y: 50 - h / 2, ...d.yer, ...yer };
    d.yer.x = sinirla(d.yer.x, 0, 100 - Math.min(100, d.yer.w)); d.yer.y = sinirla(d.yer.y, 0, 100 - Math.min(100, d.yer.h));
  } else delete d.yer;
}
export const sinirla = (v, en, cok) => Math.min(cok, Math.max(en, v));

export function sil(kok, ad) { const u = ustBul(kok, ad); if (!u) return null; const i = u.cocuklar.findIndex((c) => c.ad === ad); return u.cocuklar.splice(i, 1)[0]; }

export function tasi(kok, ad, ustAd, sira, yer = null) {
  const d = bul(kok, ad), eski = ustBul(kok, ad), yeniUst = bul(kok, ustAd);
  if (!d || !eski || !yeniUst || icinde(d, ustAd)) return false;
  const i = eski.cocuklar.indexOf(d);
  eski.cocuklar.splice(i, 1);
  if (eski === yeniUst && i < sira) sira--;
  let [ust, s] = uygunYer(kok, d, yeniUst, sira);
  sahneYeri(ust, d, yer);
  ust.cocuklar.splice(Math.min(s, ust.cocuklar.length), 0, d);
  return true;
}

/** Aynı kap içinde bir öne ya da arkaya alır. */
export function kaydir(kok, ad, yon) {
  const u = ustBul(kok, ad); if (!u) return false;
  const i = u.cocuklar.findIndex((c) => c.ad === ad), j = i + yon;
  if (j < 0 || j >= u.cocuklar.length) return false;
  [u.cocuklar[i], u.cocuklar[j]] = [u.cocuklar[j], u.cocuklar[i]];
  return true;
}
