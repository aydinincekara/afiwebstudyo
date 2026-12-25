// Canlı önizleme: siteyi sunucusuz, bellekteki dosyalardan çalıştırır.
// Betikler sayfanın içine yazılır ve hangi satırın hangi dosyadan geldiği tutulur; hata iletisi dosyanın gerçek satırını gösterir.
import { bekciEkle, onizlemeBetigi } from './bekci.js';
import { ikiliMi, mimeBul } from './proje.js';

const satirSay = (s) => { let n = 0; for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', i + 1)) n++; return n; };
/** "sayfalar/a.html" içindeki "../stil.css" -> "stil.css" */
export function cozumle(taban, yol) {
  const y = decodeURI(yol.split(/[?#]/)[0]), p = y.startsWith('/') ? [] : taban.split('/').slice(0, -1);
  for (const x of y.split('/')) { if (x === '..') p.pop(); else if (x && x !== '.') p.push(x); }
  return p.join('/');
}
const DIS = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;
const oku = (oz, ad) => { const m = new RegExp(`\\s${ad}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(oz); return m ? m[1] ?? m[2] ?? m[3] : null; };
const degistir = (etiket, ad, deger) => etiket.replace(new RegExp(`(\\s${ad}\\s*=\\s*)(?:"[^"]*"|'[^']*'|[^\\s>]+)`, 'i'), (_, k) => `${k}"${deger}"`);
const betikIcin = (kod) => kod.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

/**
 * Sayfayı önizlemede çalışacak tek bir HTML'e çevirir.
 * @param dosyalar Map(yol -> içerik) @param adres (yol) => resim, ses gibi dosyaların bellekteki adresi ya da null @param kok kitaplığın adresi
 * @returns {{ html, yerBul(satir): {dosya, satir} }}
 */
export function sayfayiHazirla(dosyalar, dosya, { adres, kok, betik = null, modul = null }) {
  const kaynak = dosyalar.get(dosya) ?? '';
  const parca = [], yerler = []; let satir = 1, kSatir = 1;
  const koy = (metin, d = null, ilk = 0) => { if (d) yerler.push({ satir, d, ilk }); parca.push(metin); satir += satirSay(metin); };
  const bul = (yol, taban = dosya) => (yol && !DIS.test(yol) ? cozumle(taban, yol) : null);
  const cssUrl = (css, taban) => css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (tam, _, y) => { const c = bul(y, taban), a = c && (c.startsWith('afi/') ? kok + c.slice(4) : adres(c)); return a ? `url("${a}")` : tam; });
  const ham = (metin) => { koy(cssUrl(metin, dosya), dosya, kSatir); kSatir += satirSay(metin); };
  const betikYaz = (oz, kod, d, ilk) => { koy(`<script${oz}>`); koy(betikIcin(bekciEkle(kod)), d, ilk); koy('</script>'); };
  const ertelenen = [];
  const RE = /<!--[\s\S]*?-->|<script\b([^>]*)>([\s\S]*?)<\/script\s*>|<(link|img|source|video|audio)\b[^>]*>|<head\b[^>]*>|<\/body\s*>/gi;
  let son = 0, betikKondu = !betik;
  const betikKoy = () => { if (!betikKondu) { betikKondu = true; koy(`<script>${betikIcin(betik)}</script>`); } };
  if (!/<head\b/i.test(kaynak)) betikKoy();
  for (let m; (m = RE.exec(kaynak));) {
    const tam = m[0], tur = (m[3] || '').toLowerCase();
    if (m.index > son) ham(kaynak.slice(son, m.index));
    son = m.index + tam.length;
    const ilk = kSatir; kSatir += satirSay(tam);
    if (tam.startsWith('<!--')) koy(tam, dosya, ilk);
    else if (/^<head/i.test(tam)) { koy(tam, dosya, ilk); betikKoy(); }
    else if (/^<\/body/i.test(tam)) { for (const [oz, kod, d] of ertelenen.splice(0)) betikYaz(oz, kod, d, 1); koy(tam, dosya, ilk); }
    else if (m[1] !== undefined) {
      const oz = m[1], src = oku(oz, 'src'), c = bul(src), tip = (oku(oz, 'type') || '').toLowerCase();
      if (c?.startsWith('afi/')) koy(`<script src="${kok}${c.slice(4)}"></script>`);
      else if (c && dosyalar.has(c)) {
        const kod = String(dosyalar.get(c));
        if (tip === 'module' && modul) koy(`<script type="module" src="${modul(c)}"></script>`);
        else if (/\sdefer\b/i.test(oz) || /\sasync\b/i.test(oz)) ertelenen.push([` data-asil="${c}"`, kod, c]);
        else betikYaz(` data-asil="${c}"`, kod, c, 1);
      } else if (src === null && (!tip || tip === 'text/javascript' || tip === 'application/javascript')) { const i = tam.indexOf('>') + 1; betikYaz(oz, m[2], dosya, ilk + satirSay(tam.slice(0, i))); }
      else koy(tam, dosya, ilk);
    } else if (tur === 'link') {
      const c = bul(oku(tam, 'href'));
      if (/stylesheet/i.test(oku(tam, 'rel') || '') && c && dosyalar.has(c)) { const med = oku(tam, 'media'); koy(`<style data-asil="${c}"${med ? ` media="${med}"` : ''}>`); koy(cssUrl(String(dosyalar.get(c)), c).replace(/<\/style/gi, '<\\/style'), c, 1); koy('</style>'); }
      else { const a = c && adres(c); koy(a ? degistir(tam, 'href', a) : tam, dosya, ilk); }
    } else { const c = bul(oku(tam, 'src')), a = c && adres(c); koy(a ? degistir(tam, 'src', a).replace(/^<\w+/, (x) => `${x} data-asil="${c}"`) : tam, dosya, ilk); }
  }
  if (son < kaynak.length) ham(kaynak.slice(son));
  for (const [oz, kod, d] of ertelenen) betikYaz(oz, kod, d, 1);
  return { html: parca.join(''), yerBul(s) { let y = null; for (const x of yerler) if (x.satir <= s) y = x; else break; return y ? { dosya: y.d, satir: y.ilk + s - y.satir } : null; } };
}

export class Onizleme {
  /**
   * @param kap iframe'in konacağı öğe
   * @param d { kok, derle() => {dosyalar}, basladi(sayfa), bitti(), konsol(tur, metin), hata(mesaj, yer|null), sayfaYok(ad) }
   */
  constructor(kap, d) { this.kap = kap; this.d = d; this.birakilacak = []; this.adresler = new Map(); this.sayfa = null; this.calisiyor = false; }

  /** Eski çalıştırmanın kamera ve kart dinleyicilerini söker. */
  #temizle() {
    this.kaydirma = this.cerceve?.contentWindow?.scrollY || 0;
    for (const b of this.birakilacak.splice(0)) { try { b(); } catch (h) { console.error(h); } }
    this.cerceve?.remove(); this.cerceve = null;
    for (const a of this.adresler.values()) URL.revokeObjectURL(a);
    this.adresler.clear();
  }

  calistir(dosya = null) {
    const eski = this.sayfa; this.#temizle();
    this.r = this.d.derle();
    const d = dosya && this.r.dosyalar.has(dosya) ? dosya : this.r.dosyalar.has(eski) ? eski : this.r.dosyalar.has('index.html') ? 'index.html' : [...this.r.dosyalar.keys()].find((a) => /\.html?$/.test(a));
    if (!d) { this.d.konsol('hata', 'Gösterilecek sayfa yok. index.html dosyası oluştur.'); return; }
    this.sayfa = d; this.calisiyor = true; this.d.basladi(d, this.r);
    const s = sayfayiHazirla(this.r.dosyalar, d, { adres: (y) => this.dosyaAdresi(y, ''), kok: this.d.kok, betik: `(${onizlemeBetigi})()`, modul: (y) => this.#modul(y) });
    this.yerBul = s.yerBul;
    const f = document.createElement('iframe');
    f.title = `Önizleme: ${d}`; f.allow = 'camera; microphone; autoplay; fullscreen; clipboard-write';
    f.srcdoc = s.html;
    if (d === eski && this.kaydirma) { const y = this.kaydirma; f.addEventListener('load', () => f.contentWindow?.scrollTo(0, y), { once: true }); }
    this.cerceve = f; this.kap.append(f);
  }
  durdur() { this.#temizle(); this.calisiyor = false; this.d.bitti(); }

  /** Sayfadaki bağlantı ya da kod başka bir sayfaya geçmek istedi. */
  git(h) {
    if (h === '') { this.calistir(this.sayfa); return; }
    const y = cozumle(this.sayfa, h) || 'index.html';
    if (this.r.dosyalar.has(y)) this.calistir(y); else this.d.sayfaYok(y);
  }
  kayit(birak) { this.birakilacak.push(birak); }

  dosyaAdresi(yol, taban = this.sayfa) {
    const y = taban ? cozumle(taban, yol) : yol, v = this.r?.dosyalar.get(y);
    if (v === undefined || !/\.(png|jpe?g|gif|webp|svg|avif|ico|mp3|wav|ogg|m4a|mp4|webm|json|csv|txt|woff2?|ttf)$/i.test(y)) return null;
    if (!this.adresler.has(y)) this.adresler.set(y, URL.createObjectURL(new Blob([v], { type: ikiliMi(v) ? mimeBul(y) : `${mimeBul(y)};charset=utf-8` })));
    return this.adresler.get(y);
  }
  /** import kullanan dosyalar: içerdeki göreli adresler de bellektekilere çevrilir. */
  #modul(yol, ust = new Set()) {
    if (this.adresler.has(yol)) return this.adresler.get(yol);
    ust.add(yol);
    const kod = String(this.r.dosyalar.get(yol) ?? '').replace(/((?:from|import)\s*\(?\s*)(["'])(\.{1,2}\/[^"']+)\2/g, (tam, k, t, y) => { const c = cozumle(yol, y); return this.r.dosyalar.has(c) && !ust.has(c) ? `${k}${t}${this.#modul(c, ust)}${t}` : tam; });
    const a = URL.createObjectURL(new Blob([kod], { type: 'text/javascript' })); this.adresler.set(yol, a); (this.modulAdlari ||= new Map()).set(a, yol);
    return a;
  }
  /** Tarayıcının bildirdiği yeri proje dosyasına çevirir. */
  yer(adres, satir) { if (this.modulAdlari?.has(adres)) return { dosya: this.modulAdlari.get(adres), satir }; return !satir || (adres && !/^about:srcdoc/.test(adres)) ? null : this.yerBul?.(satir) || null; }
}
