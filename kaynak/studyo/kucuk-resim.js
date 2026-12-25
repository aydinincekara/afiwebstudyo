// Projelerim listesindeki küçük resimler: projenin ilk sayfası, kod çalıştırmayan bir çerçevede küçültülmüş olarak görünür.
import { derle, ikiliMi, mimeBul } from './proje.js';
import { sayfayiHazirla } from './onizleme.js';

/** Çerçeve kod çalıştırmaz, dışarıya istek göndermez; yalnızca projenin kendi dosyaları ve stüdyonun yazı tipleri yüklenir. */
const KURAL = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src blob: data:; media-src \'none\'; font-src \'self\' data:; style-src \'unsafe-inline\'">';
const YER_TUTAN = `<style>html{overflow:hidden!important;scroll-behavior:auto!important}*{animation:none!important;transition:none!important}
afi-kamera{display:block;aspect-ratio:4/3;background:#17163A url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M6 14h8l3-5h14l3 5h8v25H6z" fill="none" stroke="#8D8FB8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="26" r="8" fill="none" stroke="#8D8FB8" stroke-width="2.5"/></svg>')}") center/22% no-repeat}
afi-kart{display:inline-block;width:190px;height:46px;border-radius:9px;background:var(--ana,#3048F0)}afi-gosterge{display:block;width:150px;height:84px;box-sizing:border-box;border:18px solid var(--cizgi,#D8DCEB);border-bottom:0;border-radius:90px 90px 0 0}afi-grafik{display:block;height:160px;border-left:2px solid var(--cizgi,#D8DCEB);border-bottom:2px solid var(--cizgi,#D8DCEB)}</style>`;

/** @returns {{ html: string, birak(): void } | null} birak() bellekteki resim adreslerini geri verir */
export function kucukSayfa(proje, kok, istenen = 'index.html') {
  const adresler = new Map(), { dosyalar } = derle(proje, { yazitipi: `${kok}yazitipleri/` });
  const dosya = [istenen, 'index.html'].find((a) => dosyalar.has(a)) || [...dosyalar.keys()].find((a) => /\.html?$/.test(a)); if (!dosya) return null;
  const adres = (y) => {
    const v = dosyalar.get(y); if (v === undefined || !/\.(png|jpe?g|gif|webp|svg|avif)$/i.test(y)) return null;
    if (!adresler.has(y)) adresler.set(y, URL.createObjectURL(new Blob([v], { type: ikiliMi(v) ? mimeBul(y) : `${mimeBul(y)};charset=utf-8` })));
    return adresler.get(y);
  };
  const { html } = sayfayiHazirla(dosyalar, dosya, { adres, kok });
  const sade = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '').replace(/<meta\b[^>]*http-equiv[^>]*>/gi, '').replace(/<link\b[^>]*>/gi, '').replace(/\s(?:src|srcset|poster)\s*=\s*(["'])\s*(?:https?:)?\/\/[\s\S]*?\1/gi, '');
  return { html: `<!doctype html>${KURAL}${sade.replace(/<!doctype[^>]*>/i, '').replace(/<\/head>|$/i, (x) => `${YER_TUTAN}${x}`)}`, birak() { for (const a of adresler.values()) URL.revokeObjectURL(a); adresler.clear(); } };
}

/** Bir listedeki küçük resimleri ekrana girince hazırlar, liste yenilenince belleği boşaltır. */
export class KucukResimler {
  constructor(kok, kaydirilan) {
    this.kok = kok; this.birakilacak = [];
    this.gozcu = new IntersectionObserver((l) => { for (const g of l) if (g.isIntersecting) { this.gozcu.unobserve(g.target); this.#ciz(g.target); } }, { root: kaydirilan, rootMargin: '200px' });
    this.olcu = new ResizeObserver((l) => { for (const g of l) g.target.style.setProperty('--olcek', g.contentRect.width / 1280); });
    this.projeler = new WeakMap();
  }
  /** @returns {HTMLElement} projenin resminin konacağı kutu */
  kutu(proje) { const k = document.createElement('div'); k.className = 'proje-resim'; k.setAttribute('aria-hidden', 'true'); k.inert = true; this.projeler.set(k, proje); this.gozcu.observe(k); this.olcu.observe(k); return k; }
  bosalt() { this.gozcu.disconnect(); this.olcu.disconnect(); for (const b of this.birakilacak.splice(0)) b(); }
  #ciz(kutu) {
    let s = null; try { s = kucukSayfa(this.projeler.get(kutu), this.kok); } catch (h) { console.warn('Küçük resim çizilemedi.', h); } if (!s) return;
    this.birakilacak.push(s.birak); const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.tabIndex = -1; f.title = ''; f.srcdoc = s.html; kutu.append(f);
  }
}
