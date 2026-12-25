// Sayfa ağacından okunur HTML ve CSS üretir. Tasarım yüzeyi, önizleme ve zip aynı çıktıyı kullanır.
import { turBul, STILLER, varsayilanlar } from './katalog.js';
import { paletAl, YAZITIPLERI } from './tema.js';
import { gez } from './model.js';

const girintile = (s, n) => s.split('\n').map((x) => (x ? ' '.repeat(n) + x : x)).join('\n');

/** Bir bileşenin HTML'i. isaret: tasarım yüzeyinde bileşenleri bulmak için data-ad eklenir. */
export function dugumHtml(d, isaret = false) {
  const t = turBul(d.tur);
  const cocuk = (d.cocuklar || []).map((c) => dugumHtml(c, isaret)).join('\n');
  const sinif = (...ek) => [t.sinif, ...ek].filter(Boolean).join(' ') || undefined;
  return t.html({
    ad: d.ad, isaret, oz: { ...varsayilanlar(d.tur), ...d.oz }, sinif,
    a: { id: d.ad, class: sinif(), hidden: d.oz?.gizli && !isaret, 'data-ad': isaret && d.ad },
    cocukHtml: cocuk ? `\n${girintile(cocuk, 2)}\n` : '',
  });
}
export const govdeHtml = (kok, isaret = false) => kok.cocuklar.map((c) => dugumHtml(c, isaret)).join('\n');

/** Sayfada kullanılan bileşenlere göre gereken dosyalar. */
export function gerekenler(kok) {
  const g = { afi: false, kamera: false };
  for (const [d] of gez(kok)) { if (d.tur === 'sayfa') continue; const t = turBul(d.tur); if (t.afi) g.afi = true; if (t.kamera) g.kamera = true; }
  return g;
}

/** Tarayıcı sekmesinde görünen küçük simge: bir emoji ya da harf. */
const sekmeSimgesi = (s) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${s.replace(/[<&]/g, '')}</text></svg>`)}`;

/** Birden çok sayfada aynı adı taşıyan bileşenler birbirinin görünümünü almasın diye her sayfanın gövdesi kendi sınıfını taşır. */
export const sayfaSinifi = (sayfa) => `s-${sayfa.dosya.replace(/\.html$/, '')}`;

export function sayfaHtml(sayfa, { betikler = [], stiller = ['stil.css'], proje = '', sinif = '', simge = '' } = {}) {
  const kacis = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const govde = govdeHtml(sayfa.tasarim);
  return `<!doctype html>
<html lang="tr"${proje ? ` data-afi-proje="${kacis(proje)}"` : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${kacis(sayfa.baslik)}</title>${simge ? `\n  <link rel="icon" href="${kacis(sekmeSimgesi(simge))}">` : ''}${sayfa.aciklama ? `\n  <meta name="description" content="${kacis(sayfa.aciklama)}">` : ''}
${stiller.map((s) => `  <link rel="stylesheet" href="${s}">`).join('\n')}
</head>
<body${sinif ? ` class="${sinif}"` : ''}>
  <main class="sayfa">${govde ? `\n${girintile(govde, 4)}\n  ` : ''}</main>
${betikler.map((b) => `  <script src="${b}"></script>`).join('\n')}${betikler.length ? '\n' : ''}</body>
</html>
`;
}

/* ------------------------------------------------------------------ CSS */

const TEMEL = `* { box-sizing: border-box; }
body { margin: 0; background: var(--zemin); color: var(--yazi); font: 17px/1.6 var(--yazitipi); }
[hidden] { display: none !important; }
.sayfa { display: flex; flex-direction: column; padding-block: 24px; }
.sayfa > :not(.bolum) { margin: 8px max(20px, calc((100% - var(--genislik)) / 2)); }
h1, h2, h3 { margin: 0; font-family: var(--baslik-yazitipi); font-weight: var(--baslik-kalinlik); line-height: 1.15; text-wrap: balance; }
h1 { font-size: clamp(34px, 6vw, 60px); }
h2 { font-size: clamp(26px, 4vw, 38px); }
h3 { font-size: 22px; }
p { margin: 0; max-width: 70ch; }
:focus-visible { outline: 3px solid var(--vurgu); outline-offset: 2px; }`;

const TUR_CSS = {
  bolum: `.bolum { display: flex; flex-direction: column; gap: 18px; padding: 56px max(20px, calc((100% - var(--genislik)) / 2)); }
.sayfa:has(> .bolum:first-child) { padding-top: 0; }
.sayfa:has(> .bolum:last-child) { padding-bottom: 0; }`,
  sabit: `.sabit { position: sticky; z-index: 10; top: 0; }`,
  kutu: `.kutu { display: flex; flex-direction: column; gap: 14px; }
.cerceveli { padding: 22px; background: var(--yuzey); border: 1px solid var(--cizgi); border-radius: var(--kose); }`,
  yanyana: `.yanyana { flex-direction: row; flex-wrap: wrap; align-items: center; }`,
  izgara: `.izgara { display: grid; grid-template-columns: repeat(var(--sutun, 3), minmax(0, 1fr)); align-items: start; }
@media (max-width: 720px) { .izgara { grid-template-columns: minmax(0, 1fr); } .izgara.dar-iki { grid-template-columns: repeat(2, minmax(0, 1fr)); } .izgara > * { grid-column: auto !important; } }`,
  sahne: `.sahne { position: relative; overflow: hidden; background: var(--yuzey); border-radius: var(--kose); container-type: inline-size; touch-action: manipulation; }
.sahne > * { position: absolute; margin: 0; }
.sahne > .dugme, .sahne > .simge { display: grid; place-items: center; padding: 0; }
.sahne > .simge { font-size: 8cqw; }`,
  dugme: `.dugme { font: 600 16px/1.2 var(--yazitipi); width: fit-content; min-height: 44px; padding: 11px 20px; border: 2px solid var(--ana); border-radius: var(--kose); background: var(--ana); color: var(--ana-yazi); cursor: pointer; }
.dugme:hover { filter: brightness(1.12); }
.dugme:active { transform: translateY(1px); }
.dugme:disabled { opacity: .5; cursor: default; }
.dugme.cizgili { background: transparent; color: var(--ana); }
.dugme.vurgulu { background: var(--vurgu); border-color: var(--vurgu); color: var(--vurgu-yazi); }`,
  baglanti: `.baglanti { width: fit-content; color: var(--ana); font-weight: 600; text-underline-offset: 3px; }`,
  resim: `.resim { display: block; max-width: 100%; height: auto; border-radius: var(--kose); }`,
  simge: `.simge { width: fit-content; font-size: 44px; line-height: 1.1; }`,
  cizgi: `.cizgi { width: 100%; height: 2px; border: 0; background: var(--cizgi); }`,
  alan: `.alan { display: grid; gap: 6px; font-weight: 600; }
.alan:has(> [hidden]) { display: none; }`,
  girdi: `.girdi { width: 100%; min-height: 44px; padding: 10px 12px; border: 2px solid var(--cizgi); border-radius: var(--kose); background: var(--zemin); color: var(--yazi); font: 400 16px/1.4 var(--yazitipi); }
.girdi:focus { border-color: var(--ana); outline: none; }`,
  kaydirici: `.kaydirici { width: 100%; height: 32px; accent-color: var(--ana); }`,
  onay: `.onay { display: flex; align-items: center; gap: 10px; min-height: 44px; }
.onay:has(> [hidden]) { display: none; }
.onay input { width: 22px; height: 22px; accent-color: var(--ana); }`,
  renk: `.renk { width: 72px; height: 44px; padding: 3px; border: 2px solid var(--cizgi); border-radius: var(--kose); background: var(--zemin); }`,
  ilerleme: `.ilerleme { width: 100%; height: 18px; accent-color: var(--ana); }`,
  liste: `.liste { margin: 0; padding-left: 1.3em; }
.liste li + li { margin-top: 6px; }`,
  tablo: `.tablo-kap { max-width: 100%; overflow-x: auto; }
.tablo { width: 100%; border-collapse: collapse; }
.tablo caption { padding-bottom: 8px; text-align: left; font-weight: 700; }
.tablo th, .tablo td { padding: 11px 16px 11px 0; border-bottom: 1px solid var(--cizgi); text-align: left; vertical-align: top; }
.tablo thead th { border-bottom: 2px solid var(--yazi); }`,
  cubuklar: `.cubuklar { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
.cubuklar li { display: grid; grid-template-columns: 1fr auto; gap: 5px 12px; }
.cubuklar li::after { content: ""; grid-column: 1 / -1; width: var(--d); min-width: 2px; height: 14px; border-radius: 0 4px 4px 0; background: var(--ana); transition: width .4s; }
.cubuklar.secmeli li:not(.one)::after { background: var(--cizgi); background: color-mix(in srgb, var(--ana) 32%, var(--zemin)); }`,
  soru: `.soru { width: 100%; border-bottom: 1px solid var(--cizgi); }
.soru summary { padding: 14px 0; font-weight: 700; cursor: pointer; }
.soru p { padding: 0 0 18px; }`,
  ses: `.ses-calar { display: block; width: 100%; max-width: 480px; }`,
  tuval: `.tuval { display: block; width: 100%; height: auto; background: var(--yuzey); border-radius: var(--kose); touch-action: none; }`,
};
const TUR_KURALLARI = {
  bolum: ['bolum'], kutu: ['kutu'], satir: ['kutu'], izgara: ['kutu'], sahne: ['sahne'], dugme: ['dugme'], baglanti: ['baglanti'], resim: ['resim'], video: ['resim'], simge: ['simge'], cizgi: ['cizgi'],
  yaziKutusu: ['alan', 'girdi'], sayiKutusu: ['alan', 'girdi'], uzunYazi: ['alan', 'girdi'], acilirListe: ['alan', 'girdi'], kaydirici: ['alan', 'kaydirici'], onayKutusu: ['onay'], renkSecici: ['alan', 'renk'],
  ilerleme: ['ilerleme'], liste: ['liste'], tuval: ['tuval'], tablo: ['tablo'], cubuk: ['cubuklar'], soru: ['soru'], sesCalar: ['ses'],
};

/** Bir bileşene özel CSS bildirimleri: [["color", "#fff"], ...] */
export function bilesenBildirimleri(d) {
  const t = turBul(d.tur), b = [];
  const s = d.stil || {}, o = { ...varsayilanlar(d.tur), ...d.oz };
  if (d.yer) b.push(['left', `${yuv(d.yer.x)}%`], ['top', `${yuv(d.yer.y)}%`], ['width', `${yuv(d.yer.w)}%`], ['height', `${yuv(d.yer.h)}%`]);
  for (const oz of t.ozellikler) if (oz.css && o[oz.ad]) b.push([oz.css, String(o[oz.ad]).replace('/', ' / ')]);
  if (o.dizilim === 'izgara' && Number(o.sutun) !== 3) b.push(['--sutun', String(o.sutun)]);
  if (o.yatay) {
    const yan = o.dizilim === 'yanyana', deger = { orta: 'center', son: 'flex-end', yay: yan ? 'space-between' : 'stretch' }[o.yatay];
    b.push([yan ? 'justify-content' : 'align-items', deger]);
    if (o.yatay === 'orta' && !yan) b.push(['text-align', 'center']);
  }
  if (o.dikey) {
    const satir = o.dizilim === 'yanyana' || o.dizilim === 'izgara';
    b.push([satir ? 'align-items' : 'justify-content', { ust: 'flex-start', orta: 'center', alt: 'flex-end', yay: satir ? 'stretch' : 'space-between' }[o.dikey]]);
  }
  if (t.dar && !s.en && !d.yer) b.push(['width', `min(100%, ${t.dar})`]);
  for (const [ad, v] of Object.entries(s)) {
    if (v === '' || v === null || v === undefined || ad === 'css') continue;
    const k = STILLER[ad];
    if (!k) continue;
    if (d.yer && (ad === 'en' || ad === 'boy' || ad === 'dis')) continue; // sahnede yeri ve boyu yüzey belirler
    if (ad === 'boyut' && d.yer) { b.push(['font-size', `${yuv((Number(v) / 960) * 100)}cqw`]); continue; } // sahne küçülünce yazı da küçülür
    if (ad === 'zeminResim') { b.push(['background-image', `url("${v}")`], ['background-size', 'cover'], ['background-position', 'center']); continue; }
    if (ad === 'en' && /px$/.test(v)) { b.push(['width', `min(${v}, 100%)`]); continue; } // dar ekranda taşmasın
    if (ad === 'kapla') { if (Number(v) > 1) b.push([k.css, `span ${v}`]); continue; }
    if (ad === 'ic' && d.tur === 'bolum') { b.push(['padding-block', `${v}px`]); continue; } // yanlardaki boşluk içerik genişliğinden gelir
    if (ad === 'boyut' && Number(v) > 48) { b.push(['font-size', `min(${v}px, 13vw)`]); continue; } // büyük yazı telefona sığsın
    b.push([k.css, k.birim ? `${v}${k.birim}` : String(v)]);
    if (ad === 'kenar' && !t.sinif?.includes('girdi')) b.push(['border-style', 'solid']);
  }
  return b;
}
const yuv = (v) => Math.round(Number(v) * 100) / 100;

/** @param on yalnızca bir sayfa için: seçicinin başına gelir, örneğin ".s-hakkimda " */
export function bilesenCss(d, on = '') {
  const b = bilesenBildirimleri(d), elle = (d.stil?.css || '').trim();
  if (!b.length && !elle) return '';
  // Etiketli girdide ve tabloda genişlik, yer ve dış boşluk dıştaki öğeye yazılır.
  const t = turBul(d.tur), dis = t.sarmal || (t.girdi && d.tur !== 'onayKutusu' && d.oz?.etiket !== '' ? 'alan' : null);
  const kap = dis ? b.filter(([k]) => ['width', 'margin', 'left', 'top', 'height', 'grid-column'].includes(k)) : [];
  const ic = b.filter((x) => !kap.includes(x));
  const yaz = (secici, l, ek = '') => (l.length || ek ? `${secici} {\n${l.map(([k, v]) => `  ${k}: ${v};`).join('\n')}${l.length && ek ? '\n' : ''}${ek ? girintile(ek, 2) : ''}\n}` : '');
  return [yaz(`${on}.${dis}:has(> #${d.ad})`, kap), yaz(`${on}#${d.ad}`, ic, elle)].filter(Boolean).join('\n');
}

/** Bütün sayfaların ortak stil dosyası. */
export function stilCss(sayfalar, tema = {}, { yazitipiKurallari = '' } = {}) {
  const p = paletAl(tema), y = YAZITIPLERI[tema.yazi] || YAZITIPLERI.sade;
  const kurallar = new Set(), ozel = new Set(), adlar = new Map(); // ad -> o adı taşıyan bileşenlerin görünümleri
  if (sayfalar.length > 1) for (const s of sayfalar) for (const [d] of gez(s.tasarim)) if (d.tur !== 'sayfa') adlar.set(d.ad, [...(adlar.get(d.ad) || []), bilesenCss(d)]);
  for (const s of sayfalar) for (const [d] of gez(s.tasarim)) {
    if (d.tur === 'sayfa') continue;
    for (const k of TUR_KURALLARI[d.tur] || []) kurallar.add(k);
    const o = { ...varsayilanlar(d.tur), ...d.oz };
    if (o.dizilim && o.dizilim !== 'altalta') kurallar.add(o.dizilim);
    if (o.sabit) kurallar.add('sabit');
    const l = adlar.get(d.ad), farkli = l?.some((x) => x !== l[0]), c = bilesenCss(d, farkli ? `.${sayfaSinifi(s)} ` : ''); if (c) ozel.add(c);
  }
  const sirali = Object.keys(TUR_CSS).filter((k) => kurallar.has(k)).map((k) => TUR_CSS[k]);
  return `/* Tema: ${p.ad}, ${y.ad} */
${yazitipiKurallari ? `${yazitipiKurallari}\n` : ''}:root {
  --zemin: ${p.zemin};
  --yuzey: ${p.yuzey};
  --yazi: ${p.yazi};
  --soluk: ${p.soluk};
  --ana: ${p.ana};
  --ana-yazi: ${p.anaYazi};
  --vurgu: ${p.vurgu};
  --vurgu-yazi: ${p.vurguYazi};
  --cizgi: ${p.cizgi};
  --kose: ${tema.kose ?? 10}px;
  --genislik: ${tema.genislik ?? 1080}px;
  --yazitipi: ${y.metin};
  --baslik-yazitipi: ${y.baslik};
  --baslik-kalinlik: ${y.baslikKalinlik || 700};
}

/* Temel görünüm */
${TEMEL}
${sirali.length ? `\n/* Bileşen türleri */\n${sirali.join('\n')}\n` : ''}${ozel.size ? `\n/* Bileşenlerin kendi görünümü */\n${[...ozel].join('\n')}\n` : ''}`;
}
