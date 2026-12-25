// Hazır projeler ve bölümler için kısa yazım: blokları ve sayfayı iç içe dizilerle anlatır.
import * as M from '../tasarim/model.js';
import { BLOKLAR } from '../blok/tanimlar.js';
import { yuvalar } from '../blok/cevir.js';

/* ------------------------------------------------------------------ blokları kısaca yazmak için
   ['kart_dijital', { PIN: '13', T: 'ac' }]                       alanlar ve yuvalar adlarıyla
   ['poz_olunca', { P: 'tPozu', T: 'olunca' }, [ ...bloklar ]]    olayın altına dizilenler
   değer yuvasına dizi verilirse içine blok takılır, düz değer verilirse silik değer olur. */
const SILIK = { sayi: ['sayi', 'NUM'], metin: ['metin', 'TEXT'], herhangi: ['serbest', 'TEXT'], renk: ['renk', 'C'] };
export function blokKur(degiskenler, on = 's') {
  let n = 0;
  const kimlik = () => `${on}${(++n).toString(36)}`;
  const degisken = (ad) => { let d = degiskenler.find((x) => x.name === ad); if (!d) degiskenler.push(d = { name: ad, id: `d_${ad}` }); return { id: d.id }; };
  const zincir = (l) => { const bl = l.map(yap); bl.forEach((b, i) => { if (bl[i + 1]) b.next = { block: bl[i + 1] }; }); return bl[0]; };
  function yap([tip, d = {}, alt = null]) {
    const t = BLOKLAR[tip]; if (!t) throw new Error(`Şablonda bilinmeyen blok: ${tip}`);
    const b = { type: tip, id: kimlik() }, turler = Object.fromEntries(yuvalar(t.mesaj).map((y) => [y.ad, y]));
    for (const [ad, v] of Object.entries(d)) {
      if (ad === 'ek') { b.extraState = v; continue; }
      if (ad === 'alan') { Object.assign(b.fields ||= {}, v); continue; }
      const tur = turler[ad]?.tur || (/^(DO|ELSE|STACK)/.test(ad) ? 'govde' : /^ADD\d/.test(ad) ? 'herhangi' : 'yuva');
      if (tur === 'govde') { if (v.length) (b.inputs ||= {})[ad] = { block: zincir(v) }; } else if (tur === 'degisken') (b.fields ||= {})[ad] = degisken(v);
      else if (SILIK[tur] || tur === 'mantik' || tur === 'liste' || tur === 'yuva') { const s = SILIK[tur], g = {}; if (s) { const ilk = Array.isArray(v) ? turler[ad]?.ilk ?? '' : v; g.shadow = { type: s[0], id: kimlik(), fields: { [s[1]]: s[0] === 'sayi' ? Number(ilk) || 0 : String(ilk) } }; } if (Array.isArray(v)) g.block = yap(v); (b.inputs ||= {})[ad] = g; } else (b.fields ||= {})[ad] = v;
    }
    // Verilmeyen yuvalara blokların kendi ilk değerleri konur.
    for (const y of Object.values(turler)) if (SILIK[y.tur] && !(b.inputs?.[y.ad]) && y.ilk !== undefined) (b.inputs ||= {})[y.ad] = { shadow: { type: SILIK[y.tur][0], id: kimlik(), fields: { [SILIK[y.tur][1]]: y.tur === 'sayi' ? Number(y.ilk) || 0 : y.ilk } } };
    if (alt?.length) b.next = { block: zincir(alt) };
    return b;
  }
  return yap;
}
/** Bir blok dizisinin yaklaşık yüksekliği (blok çalışma alanı açılmadan bilinemez). */
const boy = (x) => { let t = 0; for (let z = x; z; z = z.next?.block) t += 56 + Object.values(z.inputs || {}).reduce((a, i) => a + (i.block && !BLOKLAR[i.block.type]?.deger ? boy(i.block) + 40 : 0), 0); return t; };
/** Kısaca yazılmış blokları sayfanın bloklarının altına ekler. */
export function bloklariKoy(sayfa, liste) {
  const l = sayfa.bloklar.blocks.blocks, yap = blokKur(sayfa.bloklar.variables, l.length ? `b${Date.now().toString(36)}` : 's');
  let y = l.reduce((a, b) => Math.max(a, (b.y || 0) + boy(b) + 60), 40);
  for (const s of liste) { const b = yap(s); l.push({ ...b, x: 40, y }); y += boy(b) + 60; }
}

/* ------------------------------------------------------------------ sayfayı kısaca yazmak için: [tür, ad, özellikler, görünüm, içindekiler] */
export function koy(kok, liste, ust = 'sayfa') {
  for (const [tur, ad, oz = {}, stil = {}, ic = []] of liste) {
    const { yer, ...o } = oz, d = M.yeni(kok, tur, { oz: o, stil }); if (ad) d.ad = ad; if (yer) d.yer = { ...yer };
    M.ekle(kok, d, ust); if (ic.length) koy(kok, ic, d.ad);
  }
}
