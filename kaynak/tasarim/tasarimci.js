// Sayfa tasarımcısı: araç kutusu, sayfa yüzeyi, özellikler ve olaylar, kod aynası.
// Yüzey gerçek sayfanın kendisidir (iframe); üstündeki saydam katman fareyi yakalar ve seçimi çizer.
import { BILESENLER, GRUPLAR, STILLER, turBul, varsayilanlar } from './katalog.js';
import { HAZIR_BOLUMLER, BOLUM_GRUPLARI, minik } from './bolumler.js';
import { PALETLER, YAZITIPLERI, OZEL_ILK, paletAl, okunmayanlar } from './tema.js';
import { govdeHtml, bilesenCss, dugumHtml } from './uretici.js';
import * as M from './model.js';
import { adSorunu } from './ad.js';
import { el, $, $$, simge, bildir, tercih, pencere } from '../studyo/dom.js';

const ESIK = 5; // bu kadar kıpırdamadan sürükleme başlamaz
const YAKALAMA = 1.2; // sahnede hizalama çizgisine yapışma (yüzde)
const IZGARA = 1; // sahnede yüzde bir adım
const SIMGELER = '⭐ ❤️ 😀 😎 🤖 👾 🎩 👓 🎈 ⚽ 🏀 🚀 🚗 🐱 🐶 🦋 🌳 🌞 🌙 ⚡ 🔥 💧 🍎 🍕 🎮 🎨 📷 🎵 💡 🔔 ✅ ❌ 👍 ✋ 🏆 👑'.split(' ');
let pano = null; // kopyalanan bileşen projeler arasında da yapıştırılır

export class Tasarimci {
  /**
   * @param d { durum(): {proje, sayfa}, onizlemeBelgesi(): Promise<string>, degisti(), adDegisti(eski, yeni), olayAc(ad, olay), dosyaSec(tur): Promise<yol>, stil(): string, dosyaAdresi(yol), blokEkle(liste) }
   */
  constructor(kap, d) {
    this.d = d; this.secili = 'sayfa'; this.gecmis = []; this.ileriL = []; this.genislik = tercih.oku('tasarim-genislik', 'bilgisayar'); this.sekme = 'ozellik'; this.olcek = 1;
    this.kap = kap; this.#kur();
  }
  get kok() { return this.d.durum().sayfa?.tasarim; }

  /* ---------------------------------------------------------------- kurulum */
  #kur() {
    const oge = (b) => el('button.arac', { type: 'button', 'data-tur': b.tur, title: b.aciklama || `${b.tr} (sürükle ya da çift tıkla)` }, el('span.arac-sm', { html: SIMGE[b.tur] || '' }), el('span', { text: b.tr }));
    this.araclar = el('aside.araclar', { 'aria-label': 'Araç kutusu' },
      ...GRUPLAR.map((g) => el('section', {}, el('h3', { text: g }), el('div.arac-liste', {}, BILESENLER.filter((b) => b.grup === g).map(oge)))),
      el('section.bolumler', {}, el('h3', { text: 'Hazır bölümler' }), ...BOLUM_GRUPLARI.map((g) => el('details.bolum-grubu', { open: g === BOLUM_GRUPLARI[0] }, el('summary', { text: g }), el('div.bolum-liste', {}, HAZIR_BOLUMLER.map((h, i) => (h.grup === g ? el('button.bolum-karti', { type: 'button', 'data-bolum': i, title: `${h.aciklama}${h.bloklar ? '. Bloklarıyla gelir.' : ''}` }, el('span.minik', { html: minik(h.minik), 'aria-hidden': 'true' }), el('b', { text: h.ad }), h.bloklar && el('i.bloklu', { title: 'Bloklarıyla gelir' }, simge('blok', 14))) : null)))))));
    this.yuzey = el('iframe.yuzey', { title: 'Sayfa yüzeyi', tabindex: -1 });
    this.ust = el('div.yuzey-ust', { tabindex: 0, role: 'application', 'aria-label': 'Tasarım yüzeyi. Seçili bileşeni ok tuşlarıyla taşı, Delete ile sil.' });
    this.cerceve = el('div.secim', { hidden: true }, el('span.secim-ad'), ...['kd', 'gd', 'gb', 'kb'].map((k) => el(`i.tut.tut-${k}`, { 'data-kose': k })));
    this.ipucu = el('div.birakma', { hidden: true }); this.cizgiler = el('div.cizgiler'); this.hedefKap = el('div.hedef-kap', { hidden: true });
    this.ust.append(this.hedefKap, this.cerceve, this.ipucu, this.cizgiler);
    this.kagit = el('div.kagit', {}, this.yuzey, this.ust);
    this.yol = el('nav.yol', { 'aria-label': 'Seçili bileşenin yeri' });
    this.sahne = el('div.tas-sahne', {}, this.kagit);
    const cihaz = (ad, ne, s) => el('button.ikon', { type: 'button', 'data-cihaz': ad, 'aria-label': ne, title: ne, onclick: () => { this.genislik = ad; tercih.yaz('tasarim-genislik', ad); this.boyutla(); } }, simge(s));
    this.cihazlar = el('div.cihazlar', { role: 'group', 'aria-label': 'Ekran genişliği' }, cihaz('telefon', 'Telefon (390 piksel)', 'telefon'), cihaz('tablet', 'Tablet (820 piksel)', 'tablet'), cihaz('bilgisayar', 'Bilgisayar', 'bilgisayar'));
    this.panel = el('aside.ozellikler', { 'aria-label': 'Özellikler' });
    this.kap.append(this.araclar, el('div.tas-orta', {}, el('div.tas-cubuk', {}, this.yol, this.cihazlar), this.sahne), this.panel);

    this.araclar.addEventListener('pointerdown', (o) => { const b = o.target.closest('[data-tur],[data-bolum]'); if (b && o.button === 0) this.#aractanTut(o, b); });
    this.araclar.addEventListener('dblclick', (o) => { const b = o.target.closest('[data-tur],[data-bolum]'); if (b) this.#seciliyeEkle(this.#aracParcasi(b)); });
    this.araclar.addEventListener('keydown', (o) => { const b = o.target.closest('[data-tur],[data-bolum]'); if (b && (o.key === 'Enter' || o.key === ' ')) { o.preventDefault(); this.#seciliyeEkle(this.#aracParcasi(b)); } });
    this.ust.addEventListener('pointerdown', (o) => this.#yuzeydenTut(o));
    this.ust.addEventListener('dblclick', (o) => this.#ciftTikla(o));
    this.ust.addEventListener('keydown', (o) => this.#tus(o));
    this.ust.addEventListener('wheel', (o) => { const b = this.belge; if (b) { b.scrollingElement.scrollBy(o.deltaX, o.deltaY); o.preventDefault(); } }, { passive: false });
    new ResizeObserver(() => this.boyutla()).observe(this.sahne);
  }

  /* ---------------------------------------------------------------- yüzey */
  get belge() { return this.yuzey.contentDocument; }
  async ac() {
    this.secili = 'sayfa'; this.gecmis = []; this.ileriL = []; this.son = this.#anlik();
    await this.#yuzeyiKur();
    this.panelCiz();
  }
  async #yuzeyiKur() {
    const html = await this.d.onizlemeBelgesi();
    await new Promise((r) => { this.yuzey.onload = r; this.yuzey.srcdoc = html; });
    this.belge.addEventListener('scroll', () => this.secimCiz(), true);
    new (this.yuzey.contentWindow.ResizeObserver)(() => { this.#boyAyarla(); this.secimCiz(); }).observe(this.belge.body);
    this.ciz();
  }
  /** Modeli yüzeye yansıtır. Sayfa yeniden yüklenmez, yalnızca gövdesi ve stili değişir. */
  ciz() {
    const b = this.belge; if (!b?.body || !this.kok) return;
    const ana = b.querySelector('main') || b.body;
    const t = b.createElement('template'); // içindeki kod çalışmadan önce ayıklanır
    t.innerHTML = govdeHtml(this.kok, true).replace(/ (src|href)="((?:resimler|videolar|sesler)\/[^"]+)"/g, (_, k, y) => ` ${k}="${this.d.dosyaAdresi(y)}"`);
    b.getElementById('afi-stil').textContent = this.d.stil().replace(/url\("((?:resimler|videolar|sesler)\/[^"]+)"\)/g, (_, y) => `url("${this.d.dosyaAdresi(y)}")`);
    for (const e of t.content.querySelectorAll('*')) { if (/^(script|iframe|object|embed|link|meta|base)$/i.test(e.tagName)) e.remove(); else for (const a of [...e.attributes]) if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) e.removeAttribute(a.name); }
    ana.replaceChildren(t.content);
    for (const [n] of M.gez(this.kok)) { const e = this.oge(n.ad); if (!e) continue; if (n.oz?.gizli) e.classList.add('afi-gizli'); if (M.kapMi(n) && n.tur !== 'sayfa' && !n.cocuklar.length) e.classList.add('afi-bos'); }
    this.#soruAc();
    ana.classList.toggle('afi-bos-sayfa', !this.kok.cocuklar.length);
    if (!M.bul(this.kok, this.secili)) this.secili = 'sayfa';
    this.#boyAyarla(); this.secimCiz(); this.yolCiz();
  }
  oge(ad) { return ad === 'sayfa' ? this.belge?.querySelector('main') : this.belge?.querySelector(`[data-ad="${CSS.escape(ad)}"]`); }

  boyutla() {
    const g = { telefon: 390, tablet: 820 }[this.genislik] || Math.max(960, this.sahne.clientWidth - 48), w = this.sahne.clientWidth - 48;
    if (w <= 0) return;
    this.olcek = Math.min(1, w / g); this.kagit.style.width = `${g}px`;
    this.kagit.style.transform = `scale(${this.olcek})`; this.kagit.style.marginLeft = `${Math.max(0, (this.sahne.clientWidth - g * this.olcek) / 2)}px`;
    for (const b of $$('button', this.cihazlar)) b.classList.toggle('secili', b.dataset.cihaz === this.genislik), b.setAttribute('aria-pressed', b.dataset.cihaz === this.genislik);
    this.#boyAyarla(); requestAnimationFrame(() => this.secimCiz());
  }
  #boyAyarla() { this.kagit.style.height = `${Math.max(300, (this.sahne.clientHeight - 48) / this.olcek)}px`; }

  /** Bileşenin yüzey katmanındaki dikdörtgeni (ölçeklenmemiş piksel). */
  #kutu(e) { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  secimCiz() {
    if (!this.kok) return; // proje kapanırken yüzeyin boyu değişir
    const e = this.secili !== 'sayfa' && this.oge(this.secili), c = this.cerceve;
    c.hidden = !e; if (!e) return;
    const k = this.#kutu(e), d = M.bul(this.kok, this.secili);
    Object.assign(c.style, { left: `${k.x}px`, top: `${k.y}px`, width: `${k.w}px`, height: `${k.h}px` });
    c.classList.toggle('sahnede', !!d.yer); c.classList.toggle('ustte', k.y < 26);
    $('.secim-ad', c).textContent = d.ad; $('.secim-ad', c).style.fontSize = `${12 / this.olcek}px`;
  }
  yolCiz() {
    const l = []; let d = M.bul(this.kok, this.secili);
    while (d) { l.unshift(d); d = M.ustBul(this.kok, d.ad); }
    this.yol.replaceChildren(...l.flatMap((n, i) => [i ? el('span.yol-ok', { 'aria-hidden': 'true', text: '›' }) : null, el('button', { type: 'button', text: n.tur === 'sayfa' ? 'Sayfa' : n.ad, class: n.ad === this.secili ? 'secili' : '', onclick: () => this.sec(n.ad) })]).filter(Boolean));
  }
  /** Seçili açılır sorunun cevabı da görünsün; ötekiler sayfada durduğu gibi dursun. */
  #soruAc() { for (const [n] of M.gez(this.kok)) if (n.tur === 'soru') { const e = this.oge(n.ad); if (e) e.open = !!n.oz.acik || n.ad === this.secili; } }
  sec(ad, panel = true) { this.secili = M.bul(this.kok, ad) ? ad : 'sayfa'; this.#soruAc(); this.secimCiz(); this.yolCiz(); if (panel) this.panelCiz(); }

  /* ---------------------------------------------------------------- geçmiş */
  #anlik() { return this.kok ? JSON.stringify({ t: this.kok, tema: this.d.durum().proje.tema }) : null; }
  /** Bir değişiklik tamamlandı: geçmişe yaz, yüzeyi ve bloklarla önizlemeyi tazele. */
  bitir({ panel = true, birlestir = null } = {}) {
    const a = this.#anlik(); if (a === this.son) { this.ciz(); return; }
    if (!(birlestir && birlestir === this.sonAnahtar && Date.now() - this.sonZaman < 1200)) { this.gecmis.push(this.son); if (this.gecmis.length > 80) this.gecmis.shift(); }
    this.son = a; this.sonAnahtar = birlestir; this.sonZaman = Date.now(); this.ileriL = [];
    this.ciz(); if (panel) this.panelCiz(); this.d.degisti();
  }
  #gecmisten(a, b) { if (!a.length) return; b.push(this.son); this.son = a.pop(); const v = JSON.parse(this.son), { sayfa, proje } = this.d.durum(); sayfa.tasarim = v.t; proje.tema = v.tema; this.sonAnahtar = null; this.ciz(); this.panelCiz(); this.d.degisti(); }
  geri() { this.#gecmisten(this.gecmis, this.ileriL); }
  ileri() { this.#gecmisten(this.ileriL, this.gecmis); }

  /* ---------------------------------------------------------------- ekleme */
  #aracParcasi(b) {
    if (b.dataset.bolum === undefined) return M.yeni(this.kok, b.dataset.tur);
    const h = HAZIR_BOLUMLER[b.dataset.bolum], d = M.cogalt(this.kok, h.parca);
    if (h.bloklar) this.gelen = { d, h };
    return d;
  }
  /** Bloklarıyla gelen bölüm: bloklar, bileşenlerin bu sayfada aldığı adlarla eklenir. */
  #bloklariyla(d) {
    const g = this.gelen; this.gelen = null; if (g?.d !== d) return;
    const eski = [...M.gez(g.h.parca)].map(([n]) => n.ad), yeni = [...M.gez(d)].map(([n]) => n.ad), ad = new Map(eski.map((e, i) => [e, yeni[i]]).filter(([e]) => e));
    this.d.blokEkle((v) => g.h.bloklar((x) => ad.get(x) || x, v));
  }
  #seciliyeEkle(d) {
    const s = M.bul(this.kok, this.secili);
    M.ekle(this.kok, d, M.kapMi(s) ? s.ad : M.ustBul(this.kok, s.ad).ad, M.kapMi(s) ? Infinity : M.ustBul(this.kok, s.ad).cocuklar.indexOf(s) + 1);
    this.secili = d.ad; this.bitir(); this.#bloklariyla(d); this.oge(d.ad)?.scrollIntoView({ block: 'nearest' }); this.ust.focus({ preventScroll: true });
  }
  #aractanTut(o, b) {
    const x0 = o.clientX, y0 = o.clientY; let hayalet = null, d = null; b.setPointerCapture(o.pointerId);
    const git = (e) => {
      if (!hayalet) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < ESIK) return; d = this.#aracParcasi(b); hayalet = el('div.hayalet', {}, b.querySelector('.arac-sm, .minik')?.cloneNode(true), el('span', { text: b.dataset.bolum !== undefined ? $('b', b).textContent : b.textContent })); document.body.append(hayalet); document.body.classList.add('surukleniyor'); }
      hayalet.style.translate = `${e.clientX + 12}px ${e.clientY + 12}px`; this.#hedefGoster(this.#yuzeyNoktasi(e), d);
    };
    const bitti = (e) => {
      b.removeEventListener('pointermove', git); b.removeEventListener('pointerup', bitti); b.removeEventListener('pointercancel', bitti); document.body.classList.remove('surukleniyor');
      if (!hayalet) return; hayalet.remove(); const h = e.type === 'pointerup' ? this.hedef : null; this.#hedefSil();
      if (h) { M.ekle(this.kok, d, h.ust, h.sira, h.yer); this.secili = d.ad; this.bitir(); this.#bloklariyla(d); this.ust.focus({ preventScroll: true }); }
    };
    b.addEventListener('pointermove', git); b.addEventListener('pointerup', bitti); b.addEventListener('pointercancel', bitti);
  }
  /** Ekran noktasını sayfanın kendi pikseline çevirir; yüzeyin dışındaysa null. */
  #yuzeyNoktasi(e) { const r = this.ust.getBoundingClientRect(), x = (e.clientX - r.left) / this.olcek, y = (e.clientY - r.top) / this.olcek; return x < 0 || y < 0 || x > r.width / this.olcek || y > r.height / this.olcek || e.clientX > this.sahne.getBoundingClientRect().right ? null : { x, y }; }
  #altindaki(p, haric = null) {
    const e = this.belge.elementsFromPoint(p.x, p.y).map((x) => x.closest('[data-ad]')).find((x) => x && !(haric && this.oge(haric)?.contains(x)));
    return e ? e.dataset.ad : 'sayfa';
  }

  /* Bırakılacak yer: sahnede x-y, öteki kaplarda en yakın iki bileşenin arası. */
  #hedefGoster(p, d, tasinan = null, tutma = null) {
    if (!p) { this.#hedefSil(); return; }
    let ust = M.bul(this.kok, this.#altindaki(p, tasinan)); while (ust && !M.kapMi(ust)) ust = M.ustBul(this.kok, ust.ad);
    // Kabın tam kenarındaysa içine değil yanına bırak.
    if (ust.tur !== 'sayfa' && ust.tur !== 'sahne') { const k = this.#kutu(this.oge(ust.ad)), pay = Math.min(10, k.h / 5); if (p.y < k.y + pay || p.y > k.y + k.h - pay) ust = M.ustBul(this.kok, ust.ad); }
    if (turBul(d.tur).yalnizKok) ust = this.kok;
    const e = this.oge(ust.ad), k = this.#kutu(e);
    this.hedefKap.hidden = ust.tur === 'sayfa'; Object.assign(this.hedefKap.style, { left: `${k.x}px`, top: `${k.y}px`, width: `${k.w}px`, height: `${k.h}px` });
    if (ust.tur === 'sahne') {
      this.ipucu.hidden = true;
      const s = turBul(d.tur), w = d.yer?.w ?? { dugme: 18, simge: 10, kamera: 36 }[s.tur] ?? 24, h = d.yer?.h ?? { dugme: 12, simge: 16, kamera: 48 }[s.tur] ?? 14;
      let yer = { x: ((p.x - k.x) / k.w) * 100 - (tutma ? tutma.x : w / 2), y: ((p.y - k.y) / k.h) * 100 - (tutma ? tutma.y : h / 2) };
      yer = this.#yapistir(ust, { ...yer, w, h }, tasinan, k); this.hedef = { ust: ust.ad, sira: Infinity, yer }; return;
    }
    this.cizgiler.replaceChildren();
    const c = ust.cocuklar.filter((x) => x.ad !== tasinan), yan = this.belge.defaultView.getComputedStyle(e), satir = yan.display === 'grid' || (yan.display === 'flex' && yan.flexDirection === 'row');
    let sira = c.length, cizgi = null, enAz = Infinity;
    c.forEach((x, i) => {
      const q = this.#kutu(this.oge(x.ad)), once = satir ? p.x < q.x + q.w / 2 : p.y < q.y + q.h / 2, u = Math.hypot(p.x - Math.max(q.x, Math.min(p.x, q.x + q.w)), (p.y - Math.max(q.y, Math.min(p.y, q.y + q.h))) * (satir ? 1.6 : 1));
      if (u < enAz) { enAz = u; sira = i + (once ? 0 : 1); cizgi = satir ? { x: once ? q.x - 5 : q.x + q.w + 5, y: q.y, w: 0, h: q.h } : { x: q.x, y: once ? q.y - 6 : q.y + q.h + 6, w: q.w, h: 0 }; }
    });
    if (!cizgi) { const i = parseFloat(yan.paddingTop) || 0; cizgi = { x: k.x + (parseFloat(yan.paddingLeft) || 0), y: k.y + i + 4, w: Math.max(40, k.w - 2 * (parseFloat(yan.paddingLeft) || 0)), h: 0 }; }
    const asil = tasinan && ust.cocuklar.some((x) => x.ad === tasinan) && ust.cocuklar.findIndex((x) => x.ad === tasinan) < sira ? sira + 1 : sira;
    this.hedef = { ust: ust.ad, sira: asil };
    this.ipucu.hidden = false; Object.assign(this.ipucu.style, { left: `${cizgi.x}px`, top: `${cizgi.y}px`, width: `${Math.max(3, cizgi.w)}px`, height: `${Math.max(3, cizgi.h)}px` });
  }
  #hedefSil() { this.hedef = null; this.ipucu.hidden = true; this.hedefKap.hidden = true; this.cizgiler.replaceChildren(); }

  /** Sahnede komşuların kenar ve ortalarına, yoksa ızgaraya yapıştırır. */
  #yapistir(sahne, y, haric, k, kenarlar = ['x', 'y'], alt = false) {
    const cizgi = [], sonuc = { ...y };
    if (!alt) for (const [eks, boy] of [['x', 'w'], ['y', 'h']]) {
      if (!kenarlar.includes(eks)) continue;
      const aday = [0, 50, 100]; for (const c of sahne.cocuklar) if (c.ad !== haric && c.yer) aday.push(c.yer[eks], c.yer[eks] + c.yer[boy] / 2, c.yer[eks] + c.yer[boy]);
      let iyi = null;
      for (const a of aday) for (const pay of [0, y[boy] / 2, y[boy]]) { const f = a - (y[eks] + pay); if (Math.abs(f) < YAKALAMA && (!iyi || Math.abs(f) < Math.abs(iyi.f))) iyi = { f, a }; }
      if (iyi) { sonuc[eks] = y[eks] + iyi.f; cizgi.push(el(`i.${eks === 'x' ? 'dik' : 'yat'}`, { style: eks === 'x' ? { left: `${k.x + (iyi.a / 100) * k.w}px`, top: `${k.y}px`, height: `${k.h}px` } : { top: `${k.y + (iyi.a / 100) * k.h}px`, left: `${k.x}px`, width: `${k.w}px` } })); }
      else sonuc[eks] = Math.round(y[eks] / IZGARA) * IZGARA;
    }
    for (const [eks, boy] of [['x', 'w'], ['y', 'h']]) sonuc[eks] = M.sinirla(sonuc[eks], 0, Math.max(0, 100 - y[boy]));
    this.cizgiler.replaceChildren(...cizgi);
    return sonuc;
  }

  /* ---------------------------------------------------------------- yüzeyde tutma, taşıma, boyutlandırma */
  #yuzeydenTut(o) {
    if (o.button !== 0) return;
    this.ust.focus({ preventScroll: true });
    const kose = o.target.dataset?.kose; if (kose) { this.#boyutTut(o, kose); return; }
    const p = this.#yuzeyNoktasi(o), ad = this.#altindaki(p);
    // Seçili bileşenin içindeyken sürükleme onu taşır; tıklama en içtekini seçer.
    const s = this.secili !== 'sayfa' && M.bul(this.kok, this.secili), icinde = s && M.icinde(s, ad), hedefAd = icinde ? this.secili : ad;
    if (!icinde) this.sec(ad);
    if (hedefAd === 'sayfa') return;
    const d = M.bul(this.kok, hedefAd), x0 = o.clientX, y0 = o.clientY, ust = M.ustBul(this.kok, hedefAd); let basladi = false;
    const k = ust.tur === 'sahne' ? this.#kutu(this.oge(ust.ad)) : null, tutma = k ? { x: ((p.x - k.x) / k.w) * 100 - d.yer.x, y: ((p.y - k.y) / k.h) * 100 - d.yer.y } : null;
    this.ust.setPointerCapture(o.pointerId);
    const git = (e) => {
      if (!basladi) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < ESIK) return; basladi = true; document.body.classList.add('surukleniyor'); }
      const q = this.#yuzeyNoktasi(e); this.#hedefGoster(q, d, hedefAd, tutma);
      if (k && this.hedef?.ust === ust.ad) { d.yer = { ...d.yer, x: this.hedef.yer.x, y: this.hedef.yer.y }; Object.assign(this.oge(hedefAd).style, { left: `${d.yer.x}%`, top: `${d.yer.y}%` }); this.secimCiz(); this.#yerPaneli(d); }
    };
    const bitti = (e) => {
      this.ust.removeEventListener('pointermove', git); this.ust.removeEventListener('pointerup', bitti); this.ust.removeEventListener('pointercancel', bitti); document.body.classList.remove('surukleniyor');
      const h = this.hedef; this.#hedefSil();
      if (!basladi) { if (icinde && ad !== this.secili) this.sec(ad); return; }
      if (e.type !== 'pointerup' || !h) { this.ciz(); return; }
      if (!(k && h.ust === ust.ad)) M.tasi(this.kok, hedefAd, h.ust, h.sira, h.yer);
      this.secili = hedefAd; this.bitir();
    };
    this.ust.addEventListener('pointermove', git); this.ust.addEventListener('pointerup', bitti); this.ust.addEventListener('pointercancel', bitti);
  }
  #boyutTut(o, kose) {
    const d = M.bul(this.kok, this.secili), e = this.oge(d.ad), ust = M.ustBul(this.kok, d.ad), k = this.#kutu(this.oge(ust.ad)), q = this.#kutu(e), x0 = o.clientX, y0 = o.clientY, ilk = d.yer && { ...d.yer }; let oldu = false;
    this.ust.setPointerCapture(o.pointerId);
    const git = (a) => {
      const dx = (a.clientX - x0) / this.olcek, dy = (a.clientY - y0) / this.olcek; oldu = true;
      if (ilk) {
        const px = (dx / k.w) * 100, py = (dy / k.h) * 100, sol = kose[1] === 'b', ustu = kose[0] === 'k', adim = (v) => (a.altKey ? v : Math.round(v / IZGARA) * IZGARA);
        const w = M.sinirla(adim(ilk.w + (sol ? -px : px)), 2, sol ? ilk.x + ilk.w : 100 - ilk.x), h = M.sinirla(adim(ilk.h + (ustu ? -py : py)), 2, ustu ? ilk.y + ilk.h : 100 - ilk.y);
        d.yer = { w, h, x: sol ? ilk.x + ilk.w - w : ilk.x, y: ustu ? ilk.y + ilk.h - h : ilk.y };
        Object.assign(e.style, { left: `${d.yer.x}%`, top: `${d.yer.y}%`, width: `${d.yer.w}%`, height: `${d.yer.h}%` }); this.#yerPaneli(d);
      } else {
        const w = q.w + (kose[1] === 'b' ? -dx : dx), icGen = k.w - (parseFloat(this.belge.defaultView.getComputedStyle(this.oge(ust.ad)).paddingLeft) || 0) * 2, y = M.sinirla(Math.round((w / icGen) * 100), 5, 100);
        d.stil.en = y >= 99 ? '100%' : `${y}%`; const kap = e.closest('label.alan') || e; kap.style.width = d.stil.en;
        const t = turBul(d.tur); if (t.stiller.includes('boy') && kose[0] === 'g' && Math.abs(dy) > 3) { d.stil.boy = `${Math.max(20, Math.round((q.h + dy) / 4) * 4)}px`; e.style.height = d.stil.boy; }
      }
      this.secimCiz();
    };
    const bitti = () => { this.ust.removeEventListener('pointermove', git); this.ust.removeEventListener('pointerup', bitti); this.ust.removeEventListener('pointercancel', bitti); if (oldu) this.bitir(); };
    this.ust.addEventListener('pointermove', git); this.ust.addEventListener('pointerup', bitti); this.ust.addEventListener('pointercancel', bitti);
  }
  /** Çift tık: yazısı olan bileşende yazıyı yerinde düzeltir, düğme ve girdide olay bloğunu açar. */
  #ciftTikla() {
    const d = M.bul(this.kok, this.secili); if (!d || d.tur === 'sayfa') return;
    const t = turBul(d.tur);
    if (t.metin && d.tur !== 'dugme' && d.tur !== 'simge') this.#yerindeYaz(d);
    else if (t.olaylar.length) this.d.olayAc(d.ad, t.girdi ? t.olaylar[0][0] : 'click');
  }
  #yerindeYaz(d) {
    const k = this.#kutu(this.oge(d.ad)), s = this.belge.defaultView.getComputedStyle(this.oge(d.ad)), g = el('textarea.yerinde', { 'aria-label': 'Yazı' });
    g.value = d.oz.metin; Object.assign(g.style, { left: `${k.x - 4}px`, top: `${k.y - 4}px`, width: `${Math.max(140, k.w + 16)}px`, height: `${k.h + 14}px`, font: s.font, textAlign: s.textAlign });
    this.ust.append(g); g.focus(); g.select(); let bitti = false;
    const son = (kaydet) => { if (bitti) return; bitti = true; g.remove(); if (kaydet && g.value !== d.oz.metin) { d.oz.metin = g.value; this.bitir(); } this.ust.focus({ preventScroll: true }); };
    g.addEventListener('blur', () => son(true)); g.addEventListener('pointerdown', (o) => o.stopPropagation());
    g.addEventListener('keydown', (o) => { o.stopPropagation(); if (o.key === 'Escape') son(false); else if (o.key === 'Enter' && !o.shiftKey) { o.preventDefault(); son(true); } });
  }

  /* ---------------------------------------------------------------- klavye */
  #tus(o) {
    if (o.target !== this.ust) return;
    const d = M.bul(this.kok, this.secili), ctrl = o.ctrlKey || o.metaKey, k = o.key.toLowerCase(), yon = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    const dur = () => { o.preventDefault(); o.stopPropagation(); };
    if (ctrl && k === 'z') { dur(); o.shiftKey ? this.ileri() : this.geri(); } else if (ctrl && k === 'y') { dur(); this.ileri(); }
    else if (ctrl && k === 'v') { dur(); if (pano) this.#seciliyeEkle(M.cogalt(this.kok, pano)); }
    else if (!d || d.tur === 'sayfa') return;
    else if (ctrl && (k === 'c' || k === 'x')) { dur(); pano = structuredClone(d); if (k === 'x') this.sil(); else bildir(`"${d.ad}" kopyalandı.`); }
    else if (ctrl && k === 'd') { dur(); this.cogalt(); }
    else if (k === 'delete' || k === 'backspace') { dur(); this.sil(); }
    else if (k === 'escape') { dur(); this.sec(M.ustBul(this.kok, d.ad)?.ad || 'sayfa'); }
    else if (k === 'enter') { dur(); this.#ciftTikla(); }
    else if (yon && d.yer) { dur(); const a = o.ctrlKey ? 5 : 0.5; if (o.shiftKey) { d.yer.w = M.sinirla(d.yer.w + yon[0] * a, 2, 100 - d.yer.x); d.yer.h = M.sinirla(d.yer.h + yon[1] * a, 2, 100 - d.yer.y); } else { d.yer.x = M.sinirla(d.yer.x + yon[0] * a, 0, 100 - d.yer.w); d.yer.y = M.sinirla(d.yer.y + yon[1] * a, 0, 100 - d.yer.h); } this.bitir({ birlestir: `ok-${d.ad}` }); }
    else if (yon) { dur(); if (M.kaydir(this.kok, d.ad, yon[0] + yon[1])) this.bitir(); }
  }
  sil() { const u = M.ustBul(this.kok, this.secili); if (!u) return; const i = u.cocuklar.findIndex((c) => c.ad === this.secili), ad = this.secili; M.sil(this.kok, ad); this.secili = u.cocuklar[Math.min(i, u.cocuklar.length - 1)]?.ad || u.ad; this.bitir(); }
  cogalt() { const d = M.bul(this.kok, this.secili), u = M.ustBul(this.kok, this.secili); if (!u) return; const y = M.cogalt(this.kok, d); if (y.yer) { y.yer.x = Math.min(100 - y.yer.w, y.yer.x + 3); y.yer.y = Math.min(100 - y.yer.h, y.yer.y + 3); } u.cocuklar.splice(u.cocuklar.indexOf(d) + 1, 0, y); this.secili = y.ad; this.bitir(); }

  /* ---------------------------------------------------------------- özellikler paneli */
  #yerPaneli(d) { for (const k of ['x', 'y', 'w', 'h']) { const g = $(`[data-yer="${k}"]`, this.panel); if (g) g.value = Math.round(d.yer[k] * 10) / 10; } this.#aynaCiz(d); }

  panelCiz() {
    if (!this.kok) return;
    const d = M.bul(this.kok, this.secili) || this.kok, odak = document.activeElement?.closest?.('.ozellikler') ? document.activeElement.dataset.anahtar : null;
    this.panel.replaceChildren(...(d.tur === 'sayfa' ? this.#sayfaPaneli() : this.#bilesenPaneli(d)));
    if (odak) $(`[data-anahtar="${CSS.escape(odak)}"]`, this.panel)?.focus({ preventScroll: true });
  }

  /** Panelde bir satır: solda Türkçe ad ve gerçek ad, sağda düzenleyici. */
  #satir(tr, gercek, duzen, { sifirla = null, ipucu = '' } = {}) {
    return el('div.oz', {}, el('label', { title: ipucu }, el('span', { text: tr }), gercek && el('code', { text: gercek }), duzen), sifirla && el('button.ikon.oz-sifir', { type: 'button', title: 'Varsayılana dön', 'aria-label': `${tr}: varsayılana dön`, onclick: sifirla }, simge('geri', 15)), ipucu && el('small', { text: ipucu }));
  }
  #alan(o, deger, yaz, anahtar) {
    const ort = { 'data-anahtar': anahtar };
    const metinsel = (e, oku = (x) => x.value) => { e.addEventListener('input', () => { const v = oku(e); if (v !== undefined) yaz(v, false); }); e.addEventListener('change', () => this.bitir({ panel: false })); return e; };
    switch (o.tur) {
      case 'uzunyazi': return metinsel(el('textarea', { ...ort, rows: 3, value: deger ?? '' }));
      case 'kod': return el('button.kod-ac', { ...ort, type: 'button', onclick: () => this.d.kodYaz({ kod: deger || '', dil: o.dil, baslik: o.tr, kaydet: (v) => { yaz(v, true); } }) }, el('code', { text: (deger || 'kod yaz').split('\n').slice(0, 4).join('\n') }));
      case 'sayi': return metinsel(el('input', { ...ort, type: 'number', value: deger ?? '', min: o.en, max: o.cok, step: 'any', placeholder: o.bos ? 'kendiliğinden' : '' }), (e) => (e.value === '' ? '' : Number(e.value)));
      case 'olcu': { const m = /^([\d.]+)(px|%|vh)$/.exec(deger || ''), g = el('input', { ...ort, type: 'number', min: 0, value: m?.[1] ?? '', placeholder: 'kendiliğinden' }), b = el('select', { 'aria-label': 'Birim' }, (o.birimler || ['%', 'px']).map((x, i) => el('option', { text: x, selected: m ? m[2] === x : !i }))); const al = () => yaz(g.value === '' ? '' : g.value + b.value, false); g.addEventListener('input', al); g.addEventListener('change', () => this.bitir({ panel: false })); b.addEventListener('change', () => { al(); this.bitir({ panel: false }); }); return el('span.olcu', {}, g, b); }
      case 'secim': return el('select', { ...ort, onchange: (e) => yaz(e.target.value, true) }, o.secenekler.map(([v, ad]) => el('option', { value: v, text: ad, selected: String(deger ?? '') === v })));
      case 'anahtar': return el('input.anahtar', { ...ort, type: 'checkbox', role: 'switch', checked: !!deger, onchange: (e) => yaz(e.target.checked, true) });
      case 'renk': return this.#renk(deger, yaz, ort);
      case 'liste': return metinsel(el('textarea', { ...ort, rows: Math.min(8, (deger || []).length + 1), value: (deger || []).join('\n'), title: 'Her satır bir madde' }), (e) => e.value.split('\n').filter((s, i, l) => s.trim() || i < l.length - 1));
      case 'tablo': return el('button.dugme.kucuk', { ...ort, type: 'button', onclick: async () => { const y = await tabloDuzenle(deger || [['']], !!M.bul(this.kok, this.secili)?.oz.ustBaslik); if (y) yaz(y, true); } }, simge('kalem', 15), 'Tabloyu düzenle', el('small', { text: `${(deger || []).length} × ${Math.max(0, ...(deger || []).map((r) => r.length))}` }));
      case 'resim': case 'dosya': return el('span.dosya-sec', {}, deger && o.tur === 'resim' && el('img', { src: this.d.dosyaAdresi(deger), alt: '' }), el('button.dugme.kucuk', { ...ort, type: 'button', text: deger ? 'Değiştir' : 'Dosya seç', onclick: async () => { const y = await this.d.dosyaSec(o.tur === 'resim' ? 'resim' : o.cins || 'video'); if (y) yaz(y, true); } }), deger && el('small', { text: deger.split('/').pop() }));
      case 'simge': return el('span.simge-sec', {}, metinsel(el('input', { ...ort, type: 'text', value: deger ?? '', maxlength: 12 })), el('span.simge-liste', {}, SIMGELER.map((s) => el('button', { type: 'button', text: s, 'aria-label': `Simge ${s}`, onclick: () => yaz(s, true) }))));
      case 'adres': { const k = `sayfalar-${anahtar}`; return el('span', {}, metinsel(el('input', { ...ort, type: 'text', list: k, value: deger ?? '' })), el('datalist', { id: k }, this.d.durum().proje.sayfalar.map((s) => el('option', { value: s.dosya })))); }
      default: return metinsel(el('input', { ...ort, type: 'text', value: deger ?? '' }));
    }
  }
  #renk(deger, yaz, ort) {
    const p = paletAl(this.d.durum().proje.tema), tema = [['--ana', p.ana, 'ana renk'], ['--vurgu', p.vurgu, 'vurgu'], ['--yazi', p.yazi, 'yazı'], ['--soluk', p.soluk, 'soluk yazı'], ['--yuzey', p.yuzey, 'yüzey'], ['--zemin', p.zemin, 'zemin'], ['--ana-yazi', p.anaYazi, 'ana üstü yazı']];
    const hex = /^#/.test(deger || '') ? deger : tema.find(([k]) => deger === `var(${k})`)?.[1] || '#888888';
    const g = el('input', { ...ort, type: 'color', value: hex.toLowerCase(), 'aria-label': 'Renk seç' }); g.addEventListener('input', () => yaz(g.value.toUpperCase(), false)); g.addEventListener('change', () => this.bitir());
    return el('span.renk-sec', {}, el('span.renk-kutu', { class: deger ? '' : 'bos' }, g), ...tema.map(([k, r, ad]) => el('button', { type: 'button', title: ad, 'aria-label': `Tema: ${ad}`, class: deger === `var(${k})` ? 'secili' : '', style: { background: r }, onclick: () => yaz(`var(${k})`, true) })));
  }

  #bilesenPaneli(d) {
    const t = turBul(d.tur), oz = { ...varsayilanlar(d.tur), ...d.oz }, ozYaz = (k) => (v, son) => { d.oz[k] = v; if (son) this.bitir(); else { this.ciz(); this.#aynaCiz(d); } }, stilYaz = (k) => (v, son) => { if (v === '' || v === null) delete d.stil[k]; else d.stil[k] = v; if (son) this.bitir(); else { this.ciz(); this.#aynaCiz(d); } };
    const ad = el('input', { type: 'text', value: d.ad, 'data-anahtar': 'ad', spellcheck: 'false' }), sorun = el('p.sorun', { role: 'alert' });
    const adYaz = () => { const y = ad.value.trim(); if (y === d.ad) { sorun.textContent = ''; return; } const dolu = M.adlar(this.kok), s = adSorunu(y, dolu); if (s) { sorun.textContent = s; return; } const eski = d.ad; d.ad = y; this.secili = y; this.d.adDegisti(eski, y); this.bitir(); bildir(`"${eski}" artık "${y}". Bloklarda ve kodda da değişti.`); };
    ad.addEventListener('change', adYaz); ad.addEventListener('keydown', (o) => { if (o.key === 'Enter') adYaz(); });
    const sekmeler = el('div.sekmeler', { role: 'tablist' }, [['ozellik', 'Özellikler'], ['olay', 'Olaylar']].map(([k, a]) => el('button', { type: 'button', role: 'tab', 'aria-selected': this.sekme === k, text: a, onclick: () => { this.sekme = k; this.panelCiz(); } })));
    const bas = el('header.panel-bas', {}, el('span.arac-sm', { html: SIMGE[d.tur] || '' }), el('b', { text: t.tr }), el('button.ikon', { type: 'button', title: 'Çoğalt (Ctrl+D)', 'aria-label': 'Çoğalt', onclick: () => this.cogalt() }, simge('kopya', 17)), el('button.ikon', { type: 'button', title: 'Sil (Delete)', 'aria-label': 'Sil', onclick: () => this.sil() }, simge('sil', 17)));
    if (this.sekme === 'olay') {
      const kullanilan = this.d.olaylari(d.ad);
      return [bas, sekmeler, el('div.panel-ic', {}, t.olaylar.length ? t.olaylar.map(([o, a]) => el('button.olay-satiri', { type: 'button', class: kullanilan.has(o) ? 'var' : '', onclick: () => this.d.olayAc(d.ad, o) }, el('span', { text: a }), el('code', { text: o }), kullanilan.has(o) ? simge('tamam', 16) : simge('arti', 16))) : el('p.bos', { text: 'Bu bileşenin olayı yok. Bloklarda adıyla kullanabilirsin.' }))];
    }
    const icerik = [
      el('div.oz', {}, el('label', {}, el('span', { text: 'Adı' }), el('code', { text: 'id' }), ad), sorun),
      ...t.ozellikler.filter((o) => !o.kosul || o.kosul(oz)).map((o) => this.#satir(o.tr, o.gercek, this.#alan(o, oz[o.ad], ozYaz(o.ad), `oz-${o.ad}`), { ipucu: o.ipucu || '' })),
      this.#satir('Başta gizli', 'hidden', this.#alan({ tur: 'anahtar' }, d.oz.gizli, ozYaz('gizli'), 'oz-gizli')),
    ];
    if (d.yer) icerik.push(el('h4', { text: 'Sahnedeki yeri (%)' }), el('div.dortlu', {}, [['x', 'sol', 'left'], ['y', 'üst', 'top'], ['w', 'en', 'width'], ['h', 'boy', 'height']].map(([k, a, g]) => { const e = el('input', { type: 'number', step: 'any', 'data-yer': k, 'data-anahtar': `yer-${k}`, value: Math.round(d.yer[k] * 10) / 10 }); e.addEventListener('change', () => { d.yer[k] = M.sinirla(Number(e.value) || 0, k === 'w' || k === 'h' ? 2 : 0, 100); this.bitir(); }); return el('label', {}, el('span', { text: a }), el('code', { text: g }), e); })));
    const ustO = { ...varsayilanlar(M.ustBul(this.kok, d.ad)?.tur || 'kutu'), ...M.ustBul(this.kok, d.ad)?.oz };
    const st = t.stiller.filter((k) => !(d.yer && ['en', 'boy', 'dis'].includes(k)) && !(STILLER[k].izgarada && ustO.dizilim !== 'izgara'));
    if (st.length) icerik.push(el('h4', { text: 'Görünüm' }), ...st.map((k) => { const s = STILLER[k]; return this.#satir(s.tr, s.css, this.#alan({ ...s, bos: true }, d.stil[k], stilYaz(k), `st-${k}`), { sifirla: d.stil[k] !== undefined ? () => { delete d.stil[k]; this.bitir(); } : null }); }));
    icerik.push(el('h4', { text: 'Elle CSS' }), this.#alan({ tur: 'kod', dil: 'css', tr: `#${d.ad} için CSS` }, d.stil.css || '', (v) => { if (v.trim()) d.stil.css = v; else delete d.stil.css; this.bitir(); }, 'st-css'));
    this.ayna = el('pre.ayna', { 'aria-label': 'Seçili bileşenin kodu' }); this.#aynaCiz(d);
    return [bas, sekmeler, el('div.panel-ic', {}, icerik), el('details.ayna-kap', { open: tercih.oku('ayna', true), ontoggle: (e) => tercih.yaz('ayna', e.target.open) }, el('summary', { text: 'Kod aynası' }), this.ayna)];
  }
  #aynaCiz(d) {
    if (!this.ayna) return;
    const h = dugumHtml({ ...d, cocuklar: d.cocuklar && [] }), c = bilesenCss(d), kisa = h.replace(/src="data:[^"]+"/, 'src="…"');
    this.ayna.replaceChildren(el('span.ay-html', { text: kisa }), c ? `\n\n` : '', c ? el('span.ay-css', { text: c }) : '');
  }

  #sayfaPaneli() {
    this.ayna = null;
    const { proje, sayfa } = this.d.durum(), t = proje.tema, yaz = (k) => (v, son) => { t[k] = v; if (son) this.bitir(); else this.ciz(); };
    const metin = (k, tr, g, uzun) => { const e = el(uzun ? 'textarea' : 'input', { value: sayfa[k] || '', 'data-anahtar': `sayfa-${k}`, rows: 2 }); e.addEventListener('change', () => { sayfa[k] = e.value; this.d.degisti(); }); return this.#satir(tr, g, e); };
    return [el('header.panel-bas', {}, simge('dosya'), el('b', { text: 'Sayfa' }), el('code', { text: sayfa.dosya })), el('div.panel-ic', {},
      metin('baslik', 'Sekmede görünen ad', 'title'), metin('aciklama', 'Kısa açıklama', 'meta description', true), this.#satir('Sekme simgesi', 'link rel="icon"', this.#alan({ tur: 'yazi' }, t.simge, yaz('simge'), 'tema-simge'), { ipucu: 'Bir emoji ya da harf; bütün sayfalarda görünür.' }),
      el('h4', { text: 'Renk takımı' }), el('div.paletler', { role: 'group' }, [...Object.entries(PALETLER), ['ozel', paletAl({ palet: 'ozel', renkler: t.renkler || (t.palet !== 'ozel' && this.#dortRenk(t)) || OZEL_ILK })]].map(([k, p]) => el('button', { type: 'button', 'data-palet': k, 'aria-pressed': t.palet === k, onclick: () => { if (k === 'ozel') t.renkler ||= this.#dortRenk(t); yaz('palet')(k, true); } }, el('span.palet', { 'aria-hidden': 'true' }, [p.zemin, p.yuzey, p.ana, p.vurgu, p.yazi].map((r) => el('i', { style: { background: r } }))), el('span', { text: p.ad })))),
      t.palet === 'ozel' && this.#ozelRenkler(t),
      el('h4', { text: 'Yazı tipi' }), el('div.yazitipleri', { role: 'group' }, Object.entries(YAZITIPLERI).map(([k, y]) => el('button', { type: 'button', 'aria-pressed': t.yazi === k, style: { fontFamily: y.baslik, fontWeight: y.baslikKalinlik || 700 }, text: y.ad, onclick: () => yaz('yazi')(k, true) }))),
      el('h4', { text: 'Düzen' }), this.#satir('Köşe yuvarlaklığı', '--kose', this.#alan({ tur: 'sayi', en: 0, cok: 40 }, t.kose, yaz('kose'), 'tema-kose')), this.#satir('İçerik genişliği', '--genislik', this.#alan({ tur: 'sayi', en: 480, cok: 1600 }, t.genislik, yaz('genislik'), 'tema-gen')),
      !this.kok.cocuklar.length && el('p.bos', { text: 'Soldan bir bileşen sürükle ya da çift tıkla. Hazır bölümlerle daha hızlı başlarsın.' }))];
  }
  /** Şu anki takımın dört rengi: kendi renklerine geçerken kaldığı yerden başlanır. */
  #dortRenk(t) { const { zemin, yazi, ana, vurgu } = paletAl(t); return { zemin, yazi, ana, vurgu }; }
  #ozelRenkler(t) {
    const uyari = el('div.renk-uyari', { role: 'status' });
    const denet = () => uyari.replaceChildren(...okunmayanlar(t).map((x) => el('p', {}, el('span', { text: `${x.ne} zor okunuyor (karşıtlık ${x.oran.toFixed(1).replace('.', ',')}).` }), el('button.baglanti', { type: 'button', text: 'Okunur yap', onclick: () => { t.renkler[x.renk] = x.onerilen; this.bitir(); } }))));
    const kutular = [['zemin', 'Zemin'], ['yazi', 'Yazı'], ['ana', 'Ana renk'], ['vurgu', 'Vurgu']].map(([k, ad]) => { const g = el('input', { type: 'color', value: (t.renkler[k] || OZEL_ILK[k]).toLowerCase(), 'data-anahtar': `renk-${k}`, 'aria-label': ad }); g.addEventListener('input', () => { t.renkler[k] = g.value.toUpperCase(); this.ciz(); denet(); }); g.addEventListener('change', () => this.bitir()); return el('label', {}, el('span.renk-kutu', {}, g), el('span', { text: ad })); });
    denet(); return el('div.ozel-renkler', {}, el('div.ozel-dort', {}, kutular), uyari);
  }
}

/** Tablonun hücrelerini düzenleyen pencere. Excel ya da E-Tablolar'dan kopyalanan hücreler olduğu gibi yapışır. */
function tabloDuzenle(ilk, baslikli) {
  let t = ilk.map((r) => [...r]); const en = () => Math.max(1, ...t.map((r) => r.length));
  return pencere('Tabloyu düzenle', (kapat) => {
    const kap = el('div.tablo-duzen'), odakla = (r, c) => { const g = $(`[data-h="${r},${c}"]`, kap); g?.focus(); g?.select(); };
    const ciz = () => {
      const w = en(); t = t.length ? t : [['']]; for (const r of t) while (r.length < w) r.push('');
      kap.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, Array.from({ length: w }, (_, c) => el('th', {}, el('button.ikon', { type: 'button', title: 'Sütunu sil', 'aria-label': `${c + 1}. sütunu sil`, disabled: w < 2, onclick: () => { for (const r of t) r.splice(c, 1); ciz(); } }, simge('kapat', 13)))), el('th'))),
        el('tbody', {}, t.map((r, i) => el('tr', { class: baslikli && !i ? 'bas' : '' }, r.map((v, c) => { const g = el('input', { type: 'text', value: v, 'data-h': `${i},${c}`, 'aria-label': `${i + 1}. satır, ${c + 1}. sütun` }); g.addEventListener('input', () => { t[i][c] = g.value; }); return el('td', {}, g); }), el('td', {}, el('button.ikon', { type: 'button', title: 'Satırı sil', 'aria-label': `${i + 1}. satırı sil`, disabled: t.length < 2, onclick: () => { t.splice(i, 1); ciz(); } }, simge('kapat', 13))))))));
    };
    kap.addEventListener('keydown', (o) => { const [r, c] = (o.target.dataset.h || '').split(',').map(Number); if (Number.isNaN(r)) return; if (o.key === 'Enter') { o.preventDefault(); if (r === t.length - 1) { t.push(Array(en()).fill('')); ciz(); } odakla(r + 1, c); } else if (o.key === 'ArrowDown') odakla(r + 1, c); else if (o.key === 'ArrowUp') odakla(r - 1, c); });
    kap.addEventListener('paste', (o) => {
      const m = o.clipboardData.getData('text/plain'), [r, c] = (o.target.dataset.h || '').split(',').map(Number); if (Number.isNaN(r) || !/[\t\n]/.test(m.trimEnd())) return;
      o.preventDefault(); m.replace(/\r/g, '').replace(/\n$/, '').split('\n').slice(0, 200).forEach((s, i) => { t[r + i] ||= Array(en()).fill(''); s.split('\t').slice(0, 20).forEach((v, j) => { t[r + i][c + j] = v.trim(); }); });
      for (const x of t) for (let i = 0; i < x.length; i++) x[i] ??= ''; ciz(); odakla(r, c);
    });
    ciz(); setTimeout(() => odakla(0, 0));
    return [el('p.kucuk-yazi', { text: 'Enter bir alt satıra geçer. Excel\'den kopyaladığın hücreleri yapıştırabilirsin.' }), kap, el('footer', {}, el('button.dugme', { type: 'button', onclick: () => { t.push(Array(en()).fill('')); ciz(); odakla(t.length - 1, 0); } }, simge('arti', 15), 'Satır'), el('button.dugme', { type: 'button', style: { marginRight: 'auto' }, onclick: () => { for (const r of t) r.push(''); ciz(); odakla(0, en() - 1); } }, simge('arti', 15), 'Sütun'), el('button.dugme.sade', { type: 'button', text: 'Vazgeç', onclick: () => kapat() }), el('button.dugme.ana', { type: 'button', text: 'Tamam', onclick: () => { while (t.length > 1 && t.at(-1).every((v) => !v.trim())) t.pop(); kapat(t); } }))];
  }, { genis: true });
}

const s = (yol) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${yol}</svg>`;
const SIMGE = {
  baslik: s('<path d="M6 5v14M18 5v14M6 12h12"/>'), yazi: s('<path d="M5 7h14M5 12h14M5 17h9"/>'), dugme: s('<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M8 12h8"/>'), baglanti: s('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'), resim: s('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m5 17 5-5 3 3 2-2 4 4"/>'), simge: s('<path d="m12 4 2.4 5 5.6.7-4.100 3.800 1.100 5.500L12 16.300 7 19l1.100-5.500L4 9.700 9.600 9z"/>'), cizgi: s('<path d="M4 12h16"/>'),
  yaziKutusu: s('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 10v4"/>'), sayiKutusu: s('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="m15 11 1.500-1.500L18 11m-3 2 1.500 1.500L18 13"/>'), uzunYazi: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/>'), kaydirici: s('<path d="M4 12h16"/><circle cx="14" cy="12" r="3" fill="#fff"/>'), onayKutusu: s('<rect x="5" y="5" width="14" height="14" rx="2"/><path d="m8.500 12 2.500 2.500 4.500-5"/>'), acilirListe: s('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="m14 11 2 2 2-2"/>'), renkSecici: s('<path d="M12 4s6 6.500 6 10a6 6 0 0 1-12 0c0-3.500 6-10 6-10z"/>'),
  gosterge: s('<path d="M4 17a8 8 0 0 1 16 0M12 17l4-5"/>'), ilerleme: s('<rect x="3" y="9.500" width="18" height="5" rx="2.500"/><path d="M5.500 12h6"/>'), grafik: s('<path d="M4 4v16h16M7 15l4-5 3 3 5-6"/>'), liste: s('<path d="M9 7h11M9 12h11M9 17h11M5 7h.01M5 12h.01M5 17h.01"/>'), video: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>'),
  bolum: s('<path d="M3 5h18v14H3zM3 10h18"/>'), kutu: s('<rect x="4" y="4" width="16" height="16" rx="2"/>'), satir: s('<rect x="3" y="8" width="5" height="8" rx="1"/><rect x="9.500" y="8" width="5" height="8" rx="1"/><rect x="16" y="8" width="5" height="8" rx="1"/>'), izgara: s('<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>'), sahne: s('<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="8" cy="11" r="2"/><path d="M13 15h5v-4h-5z"/>'),
  tablo: s('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 10h18M3 14.500h18M10 5v14"/>'), cubuk: s('<path d="M4 4v16M4 7h13M4 12h8M4 17h11" stroke-width="2.600"/>'), soru: s('<path d="M9 9.500a3 3 0 1 1 4.500 2.600c-1 .600-1.500 1.200-1.500 2.400M12 18v.01"/>'), sesCalar: s('<path d="M5 10v4h3l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'),
  kamera: s('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>'), kartDugmesi: s('<rect x="5" y="6" width="14" height="12" rx="1.500"/><path d="M8 6V3m4 3V3m4 3V3M8 21v-3m4 3v-3m4 3v-3"/>'), tuval: s('<path d="m4 20 1-4L16 5l3 3L8 19z"/>'), htmlParcasi: s('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.500 6l-3 12"/>'),
};
