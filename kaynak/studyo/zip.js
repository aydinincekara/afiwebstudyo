// Projeyi zip olarak indirme ve zip'ten açma.
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { derle, damgala, projeDuzelt, projeYap, ikiliMi, mimeBul, METIN_UZANTI } from './proje.js';
import { ALGILAYICILAR } from '../calisma/goz.js';
import { dosyaAdi } from '../tasarim/ad.js';
import { SURUM } from '../surum.js';

export const PROJE_DOSYASI = 'proje.afiweb';
const SIKISMAZ = /\.(png|jpe?g|webp|gif|mp3|mp4|webm|ogg|woff2|task)$/i;

/** Sitenin kitaplık dosyaları: yalnızca gerekenler girer. */
export function kitaplikListesi(gerek) {
  if (!gerek.afi && !gerek.yazitipi.length) return [];
  const l = [];
  if (gerek.afi) l.push('afi.js');
  if (gerek.kamera) l.push('mediapipe/vision_bundle.mjs', 'mediapipe/wasm/vision_wasm_internal.js', 'mediapipe/wasm/vision_wasm_internal.wasm', 'mediapipe/LICENSE.txt', ...[...gerek.algilayici].map((a) => `modeller/${ALGILAYICILAR[a].dosya}`));
  l.push(...gerek.yazitipi.map((f) => `yazitipleri/${f}`));
  if (gerek.yazitipi.length) l.push('yazitipleri/OFL.txt');
  return l;
}

const beniOku = (p, gerek) => `${p.ad}
${'='.repeat(p.ad.length)}
AFİ Web Stüdyo ${SURUM} ile yapıldı.

${gerek.kamera || gerek.kart ? `Açmak için: BASLAT.bat dosyasına çift tıkla. Site tarayıcıda açılır; siyah pencere açık kalmalı.
Kamera ve kart yalnızca bu yolla ya da https adresinden (örneğin GitHub Pages) açılınca çalışır.
Chrome ya da Edge kullan.` : 'Açmak için: index.html dosyasına çift tıkla.'}

Yayınlamak için: bütün dosyaları olduğu gibi GitHub Pages'e ya da başka bir barındırma alanına yükle.
Stüdyoda yeniden açmak için: bu zip dosyasını stüdyoda "Zip'ten aç" ile seç.
`;

/**
 * @param kitaplikAl (yol) => Promise<Uint8Array> stüdyonun kutuphane/ klasöründen okur
 * @param baslatici { 'BASLAT.bat': ..., 'afi/sunucu.ps1': ... }
 */
export async function zipYap(proje, kitaplikAl, baslatici = {}) {
  const { dosyalar, gerek } = derle(proje), z = {};
  const ekle = (ad, v) => { z[ad] = [ikiliMi(v) ? v : strToU8(v), { level: SIKISMAZ.test(ad) ? 0 : 6, mtime: new Date(proje.degisim || Date.now()) }]; };
  for (const [ad, v] of dosyalar) ekle(ad, v);
  for (const yol of kitaplikListesi(gerek)) ekle(`afi/${yol}`, await kitaplikAl(yol));
  if (gerek.kamera || gerek.kart) for (const [ad, v] of Object.entries(baslatici)) ekle(ad, /\.ps1$/.test(ad) && v[0] !== '\uFEFF' ? `\uFEFF${v}` : v); // eski PowerShell Türkçe harfleri ancak bu işaretle doğru okur
  ekle('BENIOKU.txt', beniOku(proje, gerek).replace(/\n/g, '\r\n'));
  // Dosyaların içeriği zip'te zaten var; proje dosyası yalnızca adlarını tutar.
  ekle(PROJE_DOSYASI, JSON.stringify({ ...damgala({ ...proje }), dis: undefined, dosyalar: Object.fromEntries(Object.entries(proje.dosyalar).map(([ad, v]) => [ad, ikiliMi(v) || dosyalar.has(ad) ? null : v])) }, null, 1));
  return { veri: zipSync(z), ad: `${dosyaAdi(proje.ad)}.zip`, adet: Object.keys(z).length };
}

/** AFİ projesi ya da sıradan bir site zip'i. İkincisi kod projesi olarak açılır. */
export function zipAc(veri, zipAdi = 'Site') {
  let z;
  try { z = unzipSync(veri, { filter: (f) => f.originalSize < 80e6 }); } catch { throw new Error('Bu zip dosyası açılamadı. Dosya bozuk ya da yarım inmiş olabilir.'); }
  let adlar = Object.keys(z).filter((a) => !a.endsWith('/') && !a.startsWith('__MACOSX/') && !a.split('/').some((p) => p === '..' || p === '.DS_Store'));
  const proje = adlar.find((a) => a === PROJE_DOSYASI || a.endsWith(`/${PROJE_DOSYASI}`)), index = adlar.filter((a) => /(^|\/)index\.html$/.test(a)).sort((a, b) => a.length - b.length)[0];
  if (!proje && !index) throw new Error('Zip\'in içinde index.html ya da AFİ proje dosyası yok.');
  const kok = (proje || index).replace(/[^/]+$/, '');
  adlar = adlar.filter((a) => a.startsWith(kok));
  const oku = (a) => (METIN_UZANTI.test(a) ? strFromU8(z[kok + a]) : z[kok + a]);
  if (proje) {
    let v; try { v = JSON.parse(strFromU8(z[proje])); } catch { throw new Error('Zip\'teki proje dosyası okunamadı.'); }
    const p = projeDuzelt(v);
    for (const ad of Object.keys(p.dosyalar)) if (p.dosyalar[ad] === null) { if (z[kok + ad]) p.dosyalar[ad] = oku(ad); else if (/^ek\./.test(ad)) p.dosyalar[ad] = ''; else delete p.dosyalar[ad]; }
    return p;
  }
  const dosyalar = {};
  for (const a of adlar) { const ad = a.slice(kok.length); if (!/^(afi\/|BASLAT\.bat|BENIOKU\.txt)/.test(ad)) dosyalar[ad] = oku(ad); }
  return projeYap(zipAdi.replace(/\.zip$/i, ''), { mod: 'kod', sayfalar: [], dosyalar });
}

/** Tek dosyalık site: resimler, stil ve kod HTML'in içine gömülür. Kamera isteyen sitelerde olmaz. */
export async function tekHtml(proje, kitaplikAl) {
  const { dosyalar, gerek } = derle(proje, { yazitipi: 'yazitipleri/' });
  if (gerek.kamera) throw new Error('Kameralı site tek dosyaya sığmaz; yapay zekâ modelleri ayrı dosyalardır. Zip olarak indir.');
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
  const veriAdresi = (ad, v) => `data:${mimeBul(ad)};base64,${b64(ikiliMi(v) ? v : strToU8(v))}`;
  const ana = proje.mod === 'kod' ? 'index.html' : proje.sayfalar[0].dosya;
  let html = dosyalar.get(ana), css = '';
  const cssAl = async (ad) => { let c = dosyalar.get(ad) || ''; for (const [, f] of c.matchAll(/url\("yazitipleri\/([^"]+)"\)/g)) c = c.replace(`url("yazitipleri/${f}")`, `url("data:font/woff2;base64,${b64(await kitaplikAl(`yazitipleri/${f}`))}")`); return c; };
  for (const [tam, h] of html.matchAll(/ *<link rel="stylesheet" href="([^"]+)">\n?/g)) { css += await cssAl(h); html = html.replace(tam, ''); }
  html = html.replace('</head>', () => `  <style>\n${css}  </style>\n</head>`);
  for (const [tam, s] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) { const k = s === 'afi/afi.js' ? strFromU8(await kitaplikAl('afi.js')) : dosyalar.get(s) || ''; html = html.replace(tam, () => `<script>\n${k.replace(/<\/script/gi, '<\\/script')}\n</script>`); }
  for (const [ad, v] of dosyalar) if (/^(resimler|sesler|videolar)\//.test(ad)) html = html.split(ad).join(veriAdresi(ad, v));
  return { html, ad: `${dosyaAdi(proje.ad)}.html`, digerSayfalar: proje.sayfalar.length > 1 };
}
