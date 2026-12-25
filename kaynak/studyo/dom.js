// Küçük arayüz yardımcıları: öğe oluşturma, simgeler, bildirim, pencere.
export const $ = (s, k = document) => k.querySelector(s);
export const $$ = (s, k = document) => [...k.querySelectorAll(s)];

export function el(etiket, oz = {}, ...cocuklar) {
  const [ad, ...siniflar] = etiket.split('.');
  const e = document.createElement(ad || 'div');
  if (siniflar.length) e.className = siniflar.join(' ');
  for (const [k, v] of Object.entries(oz || {})) {
    if (v === undefined || v === null) continue;
    if (k.startsWith('aria-')) { e.setAttribute(k, String(v)); continue; } // false da yazılır: aria-pressed="false"
    if (v === false) continue;
    if (k === 'class') e.className = [e.className, v].filter(Boolean).join(' ');
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v; // yalnızca stüdyonun kendi sabit simgeleri için
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k in e && ['value', 'checked', 'disabled', 'hidden', 'selected', 'open'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of cocuklar.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}

/** İçini değiştirir; boş değerler (null, false) atlanır. */
export const koy = (kap, ...cocuklar) => kap.replaceChildren(...cocuklar.flat(3).filter((c) => c !== null && c !== undefined && c !== false));

const YOL = {
  calistir: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>', durdur: '<path d="M6 6h12v12H6z" fill="currentColor" stroke="none"/>', indir: '<path d="M12 4v11m-5-4 5 5 5-5M5 20h14"/>', yukle: '<path d="M12 20V9m-5 4 5-5 5 5M5 4h14"/>',
  menu: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>', ok: '<path d="m6 9 6 6 6-6"/>', sag: '<path d="m9 6 6 6-6 6"/>', kapat: '<path d="m6 6 12 12M18 6 6 18"/>', arti: '<path d="M12 5v14M5 12h14"/>', sil: '<path d="M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13"/>',
  klavye: '<rect x="3" y="7" width="18" height="11" rx="1.5"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 14.5h8"/>', saat: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', ara: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  telefon: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', tablet: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M11 17h2"/>', bilgisayar: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6m-3-4v4"/>', yenile: '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4"/>', geri: '<path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10"/>', kilit: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', dosya: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', resim: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="m5 17 5-5 3 3 2-2 4 4"/><circle cx="15.5" cy="9" r="1.3"/>',
  kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', kart: '<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="M7 6V3m3 3V3m4 3V3m3 3V3M7 21v-3m3 3v-3m4 3v-3m3 3v-3"/><path d="M9 12h6"/>', kisi: '<circle cx="12" cy="5.5" r="2.5"/><path d="M12 9v6m0 0-3.5 6M12 15l3.5 6M5 8l7 3 7-3"/>', yukari: '<path d="m6 15 6-6 6 6"/>', kopya: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V4H4v12h4"/>', kalem: '<path d="m4 20 1-4L16 5l3 3L8 19z"/>', uyari: '<path d="M12 4 2.5 20h19zM12 10v4m0 3v.01"/>', bilgi: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.01"/>', tamam: '<path d="m5 12 5 5 9-10"/>', blok: '<path d="M4 5h3l1 2h3l1-2h8v9h-8l-1 2H8l-1-2H4z"/>', sutun: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M14 5v14"/>', buyut: '<path d="M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6"/>',
};
export const simge = (ad, boy = 18) => { const s = el('span.sm', { 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24" width="${boy}" height="${boy}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${YOL[ad] || ''}</svg>`; return s; };

/** Sağ altta kısa bildirim; en çok üçü birden durur. */
export function bildir(mesaj, tur = 'bilgi', { sure = 4200, eylem = null } = {}) {
  const yer = $('#bildirimler');
  const k = el(`div.bildirim.bildirim-${tur}`, { role: tur === 'hata' ? 'alert' : 'status' }, el('span', { text: mesaj }), eylem && el('button', { type: 'button', text: eylem.ad, onclick: () => { eylem.is(); k.remove(); } }));
  while (yer.children.length >= 3) yer.firstChild.remove();
  yer.append(k);
  setTimeout(() => k.remove(), tur === 'hata' ? sure * 2 : sure);
  return k;
}

/** Sayfanın içinde pencere. icerik(kapat) içeriği kurar; Esc ve dış tıklama kapatır. */
export function pencere(baslik, icerik, { genis = false, sinif = '' } = {}) {
  return new Promise((bitti) => {
    const d = el(`dialog.pencere${genis ? '.genis' : ''}`, { class: sinif, 'aria-label': baslik });
    let sonuc = null;
    const kapat = (v = null) => { sonuc = v; d.close(); };
    d.append(el('header', {}, el('h2', { text: baslik }), el('button.ikon', { type: 'button', 'aria-label': 'Kapat', onclick: () => kapat() }, simge('kapat'))), ...[icerik(kapat, d)].flat(3).filter(Boolean));
    d.addEventListener('close', () => { d.remove(); bitti(sonuc); });
    let basladi = null;
    d.addEventListener('pointerdown', (o) => { basladi = o.target; });
    d.addEventListener('click', (o) => { if (o.target === d && basladi === d) kapat(); });
    document.body.append(d);
    d.showModal();
    const ilk = $('[autofocus]', d); ilk?.focus(); ilk?.select?.();
  });
}
export const onayla = (baslik, metin, evet = 'Tamam', { tehlikeli = false } = {}) => pencere(baslik, (kapat) => [el('p', { text: metin }), el('footer', {}, el('button.dugme.sade', { type: 'button', text: 'Vazgeç', onclick: () => kapat(false) }), el(`button.dugme${tehlikeli ? '.tehlike' : '.ana'}`, { type: 'button', text: evet, autofocus: true, onclick: () => kapat(true) }))]).then(Boolean);
/** Tek satır yazı ister. denetle(v) sorun metni döndürürse kabul etmez. */
export const sor = (baslik, { ilk = '', etiket = '', evet = 'Tamam', denetle = () => null } = {}) => pencere(baslik, (kapat) => {
  const g = el('input', { type: 'text', value: ilk, autofocus: true, 'aria-label': etiket || baslik }), not = el('p.sorun', { role: 'alert' });
  return el('form', { onsubmit: (o) => { o.preventDefault(); const v = g.value.trim(), s = denetle(v); if (s) { not.textContent = s; g.focus(); } else kapat(v); } }, etiket && el('label', { text: etiket }), g, not, el('footer', {}, el('button.dugme.sade', { type: 'button', text: 'Vazgeç', onclick: () => kapat() }), el('button.dugme.ana', { type: 'submit', text: evet })));
});

/** Bir düğmenin altında açılan menü: [{ad, is, simge, pasif, sag}] ya da '-' */
export function menuAc(dugme, ogeler) {
  $('.acilir')?.remove();
  const m = el('div.acilir', { role: 'menu' }, ogeler.filter(Boolean).map((o) => (o === '-' ? el('hr') : el('button', { type: 'button', role: 'menuitem', disabled: o.pasif, title: o.ipucu, onclick: () => { kapat(); o.is(); } }, simge(o.simge || ''), el('span', { text: o.ad }), o.sag && el('small', { text: o.sag })))));
  const r = dugme.getBoundingClientRect();
  document.body.append(m);
  m.style.top = `${Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 8)}px`;
  m.style.left = `${Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8))}px`;
  const disari = (o) => { if (!m.contains(o.target) && !dugme.contains(o.target)) kapat(); };
  const tus = (o) => {
    const l = $$('button:not(:disabled)', m), i = l.indexOf(document.activeElement);
    if (o.key === 'Escape') { kapat(); dugme.focus(); } else if (o.key === 'ArrowDown') { o.preventDefault(); l[(i + 1) % l.length].focus(); } else if (o.key === 'ArrowUp') { o.preventDefault(); l[(i - 1 + l.length) % l.length].focus(); }
  };
  function kapat() { m.remove(); removeEventListener('pointerdown', disari, true); removeEventListener('keydown', tus, true); dugme.setAttribute('aria-expanded', 'false'); }
  addEventListener('pointerdown', disari, true); addEventListener('keydown', tus, true);
  dugme.setAttribute('aria-expanded', 'true');
  $('button:not(:disabled)', m)?.focus({ preventScroll: true });
  return kapat;
}

/** Dosya indirme. Stüdyo bir Claude sayfasında açıksa indirme oranın izniyle yapılır. */
let indirici = null;
export const indirmeYolu = (fn) => { indirici = fn; };
export async function indir(ad, veri, tur = 'application/octet-stream') {
  const b = new Blob([veri], { type: tur });
  if (indirici) { await indirici(ad, b); return; }
  const a = el('a', { href: URL.createObjectURL(b), download: ad });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export const gecikmeli = (fn, ms) => { let t = null; const f = (...p) => { clearTimeout(t); t = setTimeout(() => { t = null; fn(...p); }, ms); }; f.hemen = (...p) => { if (t !== null) { clearTimeout(t); t = null; fn(...p); } }; f.iptal = () => { clearTimeout(t); t = null; }; return f; };
/** Bu tarayıcıda hatırlanan küçük tercihler. */
export const tercih = { oku(ad, yoksa) { try { const v = localStorage.getItem(`afi-web:${ad}`); return v === null ? yoksa : JSON.parse(v); } catch { return yoksa; } }, yaz(ad, v) { try { localStorage.setItem(`afi-web:${ad}`, JSON.stringify(v)); } catch { /* gizli sekme */ } } };
