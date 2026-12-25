// Kamera paneli: gerçek kamera ya da kukla. Kukla fareyle oynatılır; kamera açmadan bütün pozlar denenir.
import { el, $, $$, simge, bildir, tercih } from './dom.js';
import { KUKLA_POZLARI, KUKLA_NESNELERI } from './kukla.js';
import { ISARETLER, IFADELER } from '../calisma/poz.js';
import { NESNELER } from '../calisma/noktalar.js';
import { iskeletCiz } from '../calisma/iskelet.js';

/** Kuklayı fareyle ve dokunmayla oynatılır yapar. ilkDokunus: kukla ilk kez tutulunca */
export function kuklaTut(tuval, kukla, { olur = () => true, ilkDokunus = null } = {}) {
  const yer = (o) => { const r = tuval.getBoundingClientRect(), oran = 4 / 3, k = Math.max(r.width / oran, r.height), w = k * oran; return [(o.clientX - r.left - (r.width - w) / 2) / w, (o.clientY - r.top - (r.height - k) / 2) / k]; };
  tuval.addEventListener('pointerdown', (o) => { if (!olur() || !kukla.tut(...yer(o))) return; o.preventDefault(); tuval.setPointerCapture(o.pointerId); tuval.classList.add('tutuldu'); ilkDokunus?.(); });
  tuval.addEventListener('pointermove', (o) => { if (kukla.tutulan) kukla.surukle(...yer(o)); else if (olur()) { const [x, y] = yer(o); tuval.style.cursor = Object.values(kukla.tutamaklar()).some((p) => Math.hypot(p.x - x * (4 / 3), p.y - y) < 0.085) ? 'grab' : ''; } });
  for (const t of ['pointerup', 'pointercancel']) tuval.addEventListener(t, () => { kukla.birak(); tuval.classList.remove('tutuldu'); });
}
/** Yüzeyi ekran yoğunluğuna göre boyutlandırır. */
export function tuvalBoyu(t) { const o = Math.min(2, devicePixelRatio || 1), w = Math.round(t.clientWidth * o), h = Math.round(t.clientHeight * o); if (w && h && (t.width !== w || t.height !== h)) { t.width = w; t.height = h; } return w > 0 && h > 0; }

export class KameraPaneli {
  /** @param d { goz, kukla, kaynakDegisti(kaynak), ac(), kapat() } */
  constructor(kap, d) {
    this.d = d; this.kap = kap; this.kaynak = 'kukla'; this.kimlik = tercih.oku('kamera', null);
    const secim = (ad, metin) => el('button', { type: 'button', role: 'radio', 'data-kaynak': ad, text: metin, onclick: () => this.kaynakSec(ad) });
    this.secim = el('div.parcali', { role: 'radiogroup', 'aria-label': 'Görüntü kaynağı' }, secim('kukla', 'Kukla'), secim('kamera', 'Kamera'));
    this.acKapa = el('button.dugme.kucuk', { type: 'button', onclick: () => (d.goz.durum === 'kapali' ? d.ac() : d.kapat()) });
    this.tuval = el('canvas.kukla-tuval', { 'aria-label': 'Kukla: ellerini, ayaklarını, başını ve gövdesini fareyle sürükle' });
    this.not = el('p.kamera-not', { role: 'status' });
    this.kuklaAyar = this.#kuklaAyarlari();
    this.kameraAyar = el('div.kamera-ayar', {}, el('label.satir-oz', {}, el('span', { text: 'Kamera' }), this.liste = el('select', { onchange: (o) => { this.kimlik = o.target.value || null; tercih.yaz('kamera', this.kimlik); if (d.goz.durum !== 'kapali') d.ac(); } })), el('p.kucuk-yazi', { text: 'Görüntü bu bilgisayardan çıkmaz; yapay zekâ da tarayıcının içinde çalışır.' }));
    kap.append(el('div.panel-cubuk', {}, this.secim, this.acKapa), el('div.kamera-goruntu', {}, this.tuval, this.not), this.kuklaAyar, this.kameraAyar);
    kuklaTut(this.tuval, d.kukla, { olur: () => this.kaynak === 'kukla', ilkDokunus: () => { if (d.goz.durum === 'kapali') d.ac(); } });
    d.goz.durumDinle(() => this.durum());
    this.kaynakSec('kukla', true); this.#don();
  }
  #kuklaAyarlari() {
    const k = this.d.kukla, cip = (metin, is, ad) => el('button.cip', { type: 'button', text: metin, 'data-ad': ad, onclick: () => { is(); this.#uyandir(); } });
    const el1 = (taraf, metin) => el('label.satir-oz', {}, el('span', { text: metin }), el('select', { 'data-el': taraf, onchange: (o) => { k.eller[taraf] = o.target.value; this.#uyandir(); } }, Object.entries(ISARETLER).map(([a, t]) => el('option', { value: a, text: t, selected: a === 'acikEl' }))));
    const yuz = Object.entries(IFADELER).map(([a, t]) => el('label.satir-oz', {}, el('span', { text: t }), el('input', { type: 'range', min: 0, max: 100, value: k.yuz[a], 'data-yuz': a, oninput: (o) => { k.yuz[a] = Number(o.target.value); this.#uyandir(); } })));
    const bolum = (ad, acik, ...ic) => el('details.ayar', { open: acik }, el('summary', { text: ad }), el('div', {}, ic));
    return el('div.kukla-ayar', {},
      bolum('Pozlar', true, el('div.cipler', {}, Object.entries(KUKLA_POZLARI).map(([a, p]) => cip(p.ad, () => k.poz(a), a)))),
      bolum('Eller', false, el1('sag', 'Sağ el'), el1('sol', 'Sol el')),
      bolum('Yüz', false, ...yuz, el('label.satir-oz', {}, el('span', { text: 'Başını çevir' }), el('input', { type: 'range', min: -45, max: 45, value: 0, 'data-donus': '', oninput: (o) => { k.donus = Number(o.target.value); this.#uyandir(); } }))),
      bolum('Elindeki nesne', false, el('div.cipler', {}, cip('Boş', () => { k.nesne = null; }, ''), KUKLA_NESNELERI.map((n) => cip(NESNELER[n], () => { k.nesne = n; }, n)))),
      el('div.cipler', {}, cip('Kadrajdan çıkar', () => { k.gizli = !k.gizli; }, 'gizli'), cip('Kuklayı sıfırla', () => { k.sifirla(); this.#ayarlariYansit(); }, 'sifir')));
  }
  #ayarlariYansit() { const k = this.d.kukla; for (const s of $$('[data-el]', this.kuklaAyar)) s.value = k.eller[s.dataset.el]; for (const s of $$('[data-yuz]', this.kuklaAyar)) s.value = k.yuz[s.dataset.yuz]; $('[data-donus]', this.kuklaAyar).value = k.donus; }
  /** Kuklaya dokunmak, onu "kameranın önüne" getirmek demektir. */
  #uyandir() { if (this.d.goz.durum === 'kapali' && this.kaynak === 'kukla') this.d.ac(); }

  kaynakSec(ad, sessiz = false) {
    if (this.kaynak === ad && !sessiz) return;
    this.kaynak = ad; const acikti = this.d.goz.durum !== 'kapali';
    for (const b of $$('button', this.secim)) b.setAttribute('aria-checked', b.dataset.kaynak === ad);
    this.kuklaAyar.hidden = ad !== 'kukla'; this.kameraAyar.hidden = ad !== 'kamera';
    if (!sessiz) { this.d.kaynakDegisti(ad); if (ad === 'kamera' || acikti) this.d.ac(); }
    this.durum();
  }
  /** goz.ac() için seçenekler */
  get secenek() { return this.kaynak === 'kukla' ? { kaynak: 'kukla' } : { kaynak: 'kamera', kameraKimligi: this.kimlik }; }

  async kameralariListele() {
    try {
      const l = (await navigator.mediaDevices.enumerateDevices()).filter((a) => a.kind === 'videoinput');
      this.liste.replaceChildren(el('option', { value: '', text: 'kendiliğinden seç' }), ...l.filter((a) => a.deviceId).map((a, i) => el('option', { value: a.deviceId, text: a.label || `Kamera ${i + 1}`, selected: a.deviceId === this.kimlik })));
    } catch { /* izin yokken liste boş kalır */ }
  }
  durum() {
    const g = this.d.goz, acik = g.durum === 'acik';
    this.acKapa.textContent = g.durum === 'kapali' ? 'Aç' : 'Kapat'; this.acKapa.classList.toggle('ana', g.durum === 'kapali');
    const hata = g.hata && g.hata.kod !== 'vazgecildi' && this.kaynak === 'kamera' ? g.hata.message + (window.claude?.use && ['izin', 'dosya', 'guvenli'].includes(g.hata.kod) ? ' Bu kopyada açılmıyorsa stüdyoyu zip’ten çalıştır; kukla burada da çalışır.' : '') : '';
    this.not.textContent = g.yukleme ? `${g.yukleme.ad} modeli yükleniyor, %${g.yukleme.yuzde}` : g.durum === 'aciliyor' ? 'Tarayıcı sorarsa kameraya izin ver.' : hata || (this.kaynak === 'kamera' && !acik ? 'Kamera kapalı.' : '');
    this.not.hidden = !this.not.textContent;
    if (acik && g.kaynak === 'kamera' && !this.listelendi) { this.listelendi = true; this.kameralariListele(); }
  }
  /** Panel görünürken saniyede 30 kez çizer. */
  #don() {
    let son = 0;
    const kare = (t) => {
      requestAnimationFrame(kare);
      if (t - son < 30 || !this.tuval.offsetParent) return;
      son = t; this.ciz();
    };
    requestAnimationFrame(kare);
  }
  ciz() {
    const t = this.tuval, g = this.d.goz; if (!tuvalBoyu(t)) return;
    const c = t.getContext('2d'), acik = g.durum === 'acik' && g.kaynak === this.kaynak;
    if (this.kaynak === 'kukla') { if (!acik) this.d.kukla.kare(performance.now(), new Set()); this.d.kukla.ciz(c, t.width, t.height, g.ayna); } else { c.fillStyle = '#17163A'; c.fillRect(0, 0, t.width, t.height); if (acik) g.goruntuCiz(c, t.width, t.height); }
    if (acik && g.sonuc) iskeletCiz(c, g.sonuc, t.width, t.height);
  }
}
export { bildir };
