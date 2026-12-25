// Projenin yapısı ve dosyalara dönüşmesi.
import { kokYap, gez, adlar } from '../tasarim/model.js';
import { turBul } from '../tasarim/katalog.js';
import { sayfaHtml, stilCss, gerekenler, sayfaSinifi } from '../tasarim/uretici.js';
import { yaziTipiKurallari, yaziTipiDosyalari } from '../tasarim/tema.js';
import { Uretici } from '../blok/uretici.js';
import { BLOKLAR } from '../blok/tanimlar.js';
import { sozdizimi } from '../blok/sozdizimi.js';
import { dosyaAdi, sadelestir } from '../tasarim/ad.js';
import { SURUM } from '../surum.js';

/** Proje dosyasının biçimi. 2: tablo, çubuk grafik, açılır soru ve ses bileşenleri, kendi renklerin (0.2.0). Eski biçimdekiler olduğu gibi açılır. */
export const BICIM = 2;
export const bosBloklar = () => ({ blocks: { languageVersion: 0, blocks: [] }, variables: [] });
export const sayfaYap = (dosya, baslik, ek = {}) => ({ dosya, baslik, aciklama: '', tasarim: kokYap(), bloklar: bosBloklar(), ...ek });

export function projeYap(ad, ek = {}) {
  const t = Date.now();
  return { afiWeb: BICIM, kimlik: `p${t.toString(36)}${Math.random().toString(36).slice(2, 8)}`, ad, mod: 'blok', tema: { palet: 'kobalt', yazi: 'sade', kose: 10, genislik: 1080 }, sayfalar: [sayfaYap('index.html', ad)], dosyalar: { 'ek.js': '', 'ek.css': '' }, pozlar: { vucut: [], el: [], yuz: [] }, kart: { tur: 'uno' }, olusturma: t, degisim: t, ...ek };
}

/** Projeye son kaydedildiği stüdyonun sürümünü yazar. */
export const damgala = (p) => Object.assign(p, { afiWeb: BICIM, surum: SURUM });

/** Dışarıdan gelen proje dosyasını denetler; eksik alanları tamamlar. */
export function projeDuzelt(v) {
  if (!v || typeof v !== 'object' || !v.afiWeb) throw new Error('Bu dosya bir AFİ Web Stüdyo projesi değil.');
  if (v.afiWeb > BICIM) throw new Error(`Bu proje stüdyonun daha yeni bir sürümüyle${/^[\d.]{1,12}$/.test(v.surum) ? ` (${v.surum})` : ''} yapılmış. Önce stüdyoyu güncelle.`);
  const p = { ...projeYap(String(v.ad || 'Proje')), ...v };
  p.sayfalar = (Array.isArray(v.sayfalar) && v.sayfalar.length ? v.sayfalar : [sayfaYap('index.html', p.ad)]).map((s) => ({ ...sayfaYap('index.html', p.ad), ...s, tasarim: s.tasarim?.cocuklar ? s.tasarim : kokYap(), bloklar: s.bloklar?.blocks ? s.bloklar : bosBloklar() }));
  p.dosyalar = { 'ek.js': '', 'ek.css': '', ...(v.dosyalar || {}) };
  p.pozlar = { vucut: [], el: [], yuz: [], ...(v.pozlar || {}) };
  p.tema = { palet: 'kobalt', yazi: 'sade', kose: 10, genislik: 1080, ...(v.tema || {}) };
  return p;
}

export const bilesenHaritasi = (sayfa) => new Map([...gez(sayfa.tasarim)].filter(([d]) => d.tur !== 'sayfa').map(([d, ust]) => [d.ad, Object.assign(Object.create(turBul(d.tur)), { sahnede: ust?.tur === 'sahne' })]));
const jsAdi = (dosya) => dosya.replace(/\.html$/, '.js');
export const ikiliMi = (v) => v instanceof Uint8Array;
export const METIN_UZANTI = /\.(html?|css|js|mjs|json|txt|md|svg|csv|xml)$/i;
export const MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain', csv: 'text/csv' };
export const mimeBul = (ad) => MIME[ad.split('.').pop().toLowerCase()] || 'application/octet-stream';

/** Kullanılan öğretilmiş pozlar sitede pozlar.js dosyası olur. */
function pozDosyasi(proje) {
  const p = Object.fromEntries(Object.entries(proje.pozlar || {}).map(([t, l]) => [t, l.filter((s) => s.ornekler.length >= 3)]).filter(([, l]) => l.length));
  return Object.keys(p).length ? `// Stüdyonun "Poz Öğret" bölümünde öğretilen pozlar. Görüntü yok; yalnızca noktaların birbirine göre yerleri.\nwindow.AFI_POZLAR = ${JSON.stringify(p)};\n` : null;
}

/**
 * Projeyi site dosyalarına çevirir (kitaplık dosyaları hariç).
 * @param secenek.iz önizleme: çalışan olayın bloğu parlasın @param secenek.yazitipi yazı tipi klasörünün adresi
 */
export function derle(proje, { iz = false, yazitipi = 'afi/yazitipleri/' } = {}) {
  const dosyalar = new Map(), sayfalar = [], sorunlar = [];
  const gerek = { afi: false, kamera: false, kart: false, algilayici: new Set(), yazitipi: [] };
  const metinler = [];
  if (proje.mod === 'kod') {
    for (const [ad, v] of Object.entries(proje.dosyalar)) { dosyalar.set(ad, v); if (!ikiliMi(v)) metinler.push(v); if (/\.html$/.test(ad)) sayfalar.push({ dosya: ad, kod: '', araliklar: new Map() }); }
    const m = metinler.join('\n');
    gerek.afi = /afi\/afi\.js/.test(m);
    gerek.kamera = gerek.afi && /<afi-kamera|afi\.(kamera|vucut|poz|el|yuz|nesne)\b/.test(m);
    gerek.kart = /<afi-kart|afi\.kart\b/.test(m);
    for (const [re, a] of [[/afi\.(vucut|poz)\b|"vucut"/, 'vucut'], [/afi\.el\b|"el"/, 'el'], [/afi\.yuz\b|"yuz"/, 'yuz'], [/afi\.nesne\b|"nesne"/, 'nesne']]) if (re.test(m)) gerek.algilayici.add(a);
    if (gerek.kamera && !gerek.algilayici.size) gerek.algilayici.add('vucut');
    if (/afi\/yazitipleri\//.test(m)) gerek.yazitipi = [...new Set(m.match(/yazitipleri\/([\w.-]+\.woff2)/g)?.map((s) => s.split('/')[1]) || [])];
    return { dosyalar, sayfalar, sorunlar, gerek };
  }

  const ekJs = (proje.dosyalar['ek.js'] || '').trim(), ekCss = (proje.dosyalar['ek.css'] || '').trim(), pozlar = pozDosyasi(proje), css = [];
  const ekHata = ekJs && sozdizimi(proje.dosyalar['ek.js'], 'deyim');
  if (ekHata) sorunlar.push({ dosya: 'ek.js', mesaj: ekHata, tur: 'hata', satir: Number(/^(\d+)\. satır/.exec(ekHata)?.[1] || 1) });
  for (const s of proje.sayfalar) {
    const r = new Uretici(BLOKLAR, { bilesenler: bilesenHaritasi(s), iz, sozdizimi }).uret(s.bloklar);
    const g = gerekenler(s.tasarim), kodVar = r.kod.split('\n').length > 2;
    for (const a of r.gerek) if (a !== 'kalabalik') gerek.algilayici.add(a);
    if (r.css) css.push(r.css);
    const afi = g.afi || r.afi || /\bafi\./.test(ekJs);
    if (afi) gerek.afi = true;
    if (g.kamera || r.gerek.size || /afi\.(kamera|vucut|poz|el|yuz|nesne)\b/.test(ekJs)) gerek.kamera = true;
    if (/afi\.kart\b/.test(r.kod + ekJs) || [...gez(s.tasarim)].some(([d]) => d.tur === 'kartDugmesi')) gerek.kart = true;
    const betikler = [afi && 'afi/afi.js', afi && pozlar && 'pozlar.js', ekJs && 'ek.js', kodVar && jsAdi(s.dosya)].filter(Boolean);
    dosyalar.set(s.dosya, sayfaHtml(s, { betikler, stiller: ['stil.css', ...(ekCss ? ['ek.css'] : [])], proje: dosyaAdi(proje.ad), sinif: proje.sayfalar.length > 1 ? sayfaSinifi(s) : '', simge: proje.tema.simge }));
    if (kodVar) dosyalar.set(jsAdi(s.dosya), r.kod);
    sorunlar.push(...r.sorunlar.map((x) => ({ ...x, sayfa: s.dosya })));
    sayfalar.push({ dosya: s.dosya, kod: r.kod, araliklar: r.araliklar, degiskenler: r.degiskenler, islevler: r.islevler, gerek: r.gerek });
  }
  if (gerek.kamera && !gerek.algilayici.size && /afi\.(vucut|poz)/.test(ekJs)) gerek.algilayici.add('vucut');
  gerek.yazitipi = yaziTipiDosyalari(proje.tema.yazi);
  dosyalar.set('stil.css', stilCss(proje.sayfalar, proje.tema, { yazitipiKurallari: yaziTipiKurallari(proje.tema.yazi, yazitipi) }) + (css.length ? `\n/* Kod bloklarındaki kurallar */\n${css.join('\n\n')}\n` : ''));
  if (ekJs) dosyalar.set('ek.js', proje.dosyalar['ek.js']);
  if (ekCss) dosyalar.set('ek.css', proje.dosyalar['ek.css']);
  if (pozlar && gerek.afi) dosyalar.set('pozlar.js', pozlar);
  for (const [ad, v] of Object.entries(proje.dosyalar)) if (ad !== 'ek.js' && ad !== 'ek.css') dosyalar.set(ad, v);
  return { dosyalar, sayfalar, sorunlar, gerek };
}

/** Blok projesinin kod kopyası: dosyalar artık elle düzenlenir. */
export function kodaCevir(proje) {
  const { dosyalar } = derle(proje);
  const yeni = projeYap(`${proje.ad} (kod)`, { mod: 'kod', dosyalar: Object.fromEntries([...dosyalar].map(([ad, v]) => [ad, typeof v === 'string' ? v.replace(/^\/\/ Bu dosyayı AFİ Web Stüdyo bloklardan yazar\.[^\n]*\n\n?/, '') : v])), pozlar: structuredClone(proje.pozlar), kart: proje.kart });
  yeni.sayfalar = [];
  return yeni;
}

/** Bileşenin adı değişince blokların, elle yazılan kodların ve ek dosyaların içindeki adı da değişir. */
export function adYansit(proje, sayfa, eski, yeni) {
  const kod = new RegExp(`(?<![\\w$."'\`-])${eski}(?![\\w$-])`, 'g'), css = new RegExp(`#${eski}(?![\\w-])`, 'g');
  const metin = (s) => s.replace(kod, yeni).replace(css, `#${yeni}`);
  const gezin = (b) => { for (let x = b; x; x = x.next?.block) { for (const k of ['A', 'B']) if (typeof x.fields?.[k] === 'string' && x.fields[k] === eski) x.fields[k] = yeni; if (typeof x.fields?.K === 'string') x.fields.K = metin(x.fields.K); for (const i of Object.values(x.inputs || {})) gezin(i.block || i.shadow); } };
  for (const b of sayfa.bloklar.blocks.blocks) gezin(b);
  for (const [d] of gez(sayfa.tasarim)) { if (d.stil?.css) d.stil.css = d.stil.css.replace(css, `#${yeni}`); if (d.oz?.adres === `#${eski}`) d.oz.adres = `#${yeni}`; }
  if (proje.sayfalar.length === 1) for (const f of ['ek.js', 'ek.css']) if (typeof proje.dosyalar[f] === 'string') proje.dosyalar[f] = metin(proje.dosyalar[f]);
}

/** Yüklenen dosya için güvenli ve boş bir yol: "Kedi Resmi.PNG" -> "resimler/kedi-resmi.png" */
export function dosyaYolu(proje, ad, tur = '') {
  const u = (ad.match(/\.[a-z0-9]+$/i)?.[0] || '').toLowerCase(), kok = sadelestir(ad.slice(0, ad.length - u.length)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dosya';
  const klasor = /^image\//.test(tur) ? 'resimler/' : /^audio\//.test(tur) ? 'sesler/' : /^video\//.test(tur) ? 'videolar/' : '';
  for (let i = 0; ; i++) { const y = `${klasor}${kok}${i ? `-${i + 1}` : ''}${u}`; if (!(y in proje.dosyalar)) return y; }
}
export { adlar };
