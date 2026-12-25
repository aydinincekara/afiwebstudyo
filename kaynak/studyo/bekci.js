// Önizlemede sonsuz döngü koruması: her döngünün başına küçük bir denetim ekler.
// Dışa aktarılan siteye girmez; satır numaralarını değiştirmez.
import { parse } from 'acorn';
import { full } from 'acorn-walk';

export function bekciEkle(kod) {
  let a;
  try { a = parse(kod, { ecmaVersion: 2023, sourceType: 'script', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true }); } catch { return kod; }
  const ekler = [];
  full(a, (n) => {
    if (!/^(While|DoWhile|For|ForOf|ForIn)Statement$/.test(n.type)) return;
    if (n.body.type === 'BlockStatement') ekler.push([n.body.start + 1, ' __bekci();']);
    else ekler.push([n.body.start, '{ __bekci(); '], [n.body.end, ' }']);
  });
  ekler.sort((x, y) => y[0] - x[0]);
  for (const [i, s] of ekler) kod = kod.slice(0, i) + s + kod.slice(i);
  return kod;
}

/** Önizleme sayfasının en başında çalışan küçük betik: konsolu ve hataları stüdyoya taşır. */
export function onizlemeBetigi() {
  const st = window.parent.__afiStudyo;
  const yaz = (v, d = 0) => {
    if (typeof v === 'string') return d ? JSON.stringify(v) : v;
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? `işlev ${v.name || ''}` : v === undefined ? 'tanımsız' : String(v);
    if (v instanceof Error) return v.message;
    if (v instanceof Element) return `<${v.tagName.toLowerCase()}${v.id ? ` id="${v.id}"` : ''}>`;
    if (d > 3) return '…';
    if (Array.isArray(v)) return `[${v.slice(0, 60).map((x) => yaz(x, d + 1)).join(', ')}${v.length > 60 ? ', …' : ''}]`;
    return `{${Object.entries(v).slice(0, 40).map(([k, x]) => `${k}: ${yaz(x, d + 1)}`).join(', ')}}`;
  };
  for (const t of ['log', 'info', 'warn', 'error']) { const asil = console[t].bind(console); console[t] = (...p) => { asil(...p); st?.konsol(t === 'warn' ? 'uyari' : t === 'error' ? 'hata' : 'yazi', p.map((x) => yaz(x)).join(' ')); }; }
  addEventListener('error', (o) => { if (o.message) st?.hata(o.message, o.filename, o.lineno, o.colno); else if (o.target?.src || o.target?.href) st?.konsol('uyari', `Dosya bulunamadı: ${(o.target.getAttribute('data-asil') || o.target.src || o.target.href).slice(0, 120)}`); }, true);
  addEventListener('unhandledrejection', (o) => { const h = o.reason; if (h?.kod === 'vazgecildi') return; const m = /(blob:[^\s)]+?):(\d+):(\d+)/.exec(h?.stack || ''); st?.hata(h?.message || String(h), m?.[1], Number(m?.[2] || 0), Number(m?.[3] || 0)); });
  let t0 = 0, n = 0;
  window.__bekci = () => {
    if (++n & 127) return;
    const t = performance.now();
    if (!t0) { t0 = t; setTimeout(() => { t0 = 0; }); }
    if (t - t0 > 2500) { t0 = 0; throw new Error('SONSUZ_DONGU'); }
  };
  // Projedeki resim ve sesler bellekte durur; sayfa onları dosya adıyla ister, burada bellekteki adrese çevrilir.
  const adr = (y) => (typeof y === 'string' && !/^(data|blob|https?):/.test(y) && st?.dosyaAdresi(y)) || null;
  for (const S of [HTMLImageElement, HTMLMediaElement, HTMLSourceElement]) {
    const t = Object.getOwnPropertyDescriptor(S.prototype, 'src');
    Object.defineProperty(S.prototype, 'src', { ...t,
      get() { const a = this.getAttribute('data-asil'); return a ? new URL(a, document.baseURI).href : t.get.call(this); },
      set(v) { const y = adr(v); if (y) this.setAttribute('data-asil', v); else this.removeAttribute('data-asil'); t.set.call(this, y || v); } });
  }
  const Ses = window.Audio, getir = window.fetch;
  window.Audio = function Audio(y) { const a = new Ses(); if (y !== undefined) a.src = y; return a; };
  window.fetch = (y, s) => getir((typeof y === 'string' && adr(y)) || y, s);
  new MutationObserver((l) => {
    for (const k of l) for (const e of k.type === 'attributes' ? [k.target] : [...k.addedNodes].flatMap((n) => (n.querySelectorAll ? [n, ...n.querySelectorAll('img, audio, video, source')] : []))) {
      const v = e.matches?.('img, audio, video, source') && e.getAttribute('src');
      if (v && adr(v)) e.src = v;
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });

  addEventListener('keydown', (o) => { if (o.key === 'F5') { o.preventDefault(); st?.git(''); } else if (o.key === 'Escape') st?.kucult?.(); });
  addEventListener('click', (o) => {
    const a = o.target.closest?.('a[href]');
    if (!a || o.defaultPrevented) return;
    const h = a.getAttribute('href');
    if (/^[a-z][a-z0-9+.-]*:/i.test(h)) return;
    o.preventDefault();
    const hedef = h.startsWith('#') && document.getElementById(h.slice(1));
    if (hedef) hedef.scrollIntoView({ behavior: 'smooth' });
    else if (h.startsWith('#')) scrollTo({ top: 0, behavior: 'smooth' });
    else st?.git(h);
  });
  // location.href = "hakkimda.html" gibi kodla yapılan geçişler de önizlemede kalır.
  window.navigation?.addEventListener('navigate', (o) => {
    if (o.hashChange || o.downloadRequest !== null || !o.cancelable) return;
    const kok = new URL('.', document.baseURI).href, u = o.destination.url;
    if (o.navigationType === 'reload') { o.preventDefault(); st?.git(''); } else if (u.startsWith(kok)) { o.preventDefault(); st?.git(u.slice(kok.length)); }
  });
}

const HATALAR = [
  [/SONSUZ_DONGU/, () => 'Bir döngü hiç bitmediği için durduruldu. Döngünün içine "1 saniye bekle" koy ya da koşulunu kontrol et.'],
  [/^(?:Uncaught )?ReferenceError: (.+) is not defined/, (m) => `"${m[1]}" diye bir şey tanımlı değil. Adını doğru yazdın mı, büyük-küçük harfe dikkat ettin mi?`],
  [/Cannot access '(.+)' before initialization/, (m) => `"${m[1]}" daha oluşturulmadan kullanılıyor. Kullandığın yeri aşağı taşı.`],
  [/Cannot (?:read|set) properties of (null|undefined) \((?:reading|setting) '(.+?)'\)/, (m) => `Olmayan bir şeyin "${m[2]}" özelliği isteniyor. O adda bir bileşen sayfada var mı, değişkene değer kondu mu?`],
  [/(\S+) is not a function/, (m) => `"${m[1]}" bir işlev değil. Adını ve parantezini kontrol et.`],
  [/Assignment to constant variable/, () => 'const ile tanımlanan bir ad sonradan değiştirilemez. Bunun yerine let kullan.'],
  [/(\S+) is not iterable/, (m) => `"${m[1]}" bir liste değil, içinde tek tek dolaşılamaz.`],
  [/Maximum call stack/, () => 'Bir işlev durmadan kendini çağırıyor.'],
  [/Identifier '(.+)' has already been declared/, (m) => `"${m[1]}" iki kez tanımlanmış. İkincisinin başındaki let ya da const sözcüğünü sil.`],
  [/Failed to execute 'json'|Unexpected token .* in JSON|is not valid JSON/, () => 'Gelen veri JSON biçiminde değil.'],
];
export function hataTurkce(mesaj) { for (const [re, fn] of HATALAR) { const m = re.exec(mesaj); if (m) return fn(m); } return mesaj.replace(/^Uncaught (\w*Error: )?/, ''); }
