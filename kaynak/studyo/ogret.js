// Poz Öğret: öğrenci kendi pozunu, el işaretini ya da yüz ifadesini örneklerle tanıtır.
// Saklanan şey görüntü değil, noktaların birbirine göre yerleridir.
import { el, $, $$, simge, bildir, onayla, sor } from './dom.js';
import { Ogrenen, vucutOzelligi, elOzelligi, yuzOzelligi } from '../calisma/ogren.js';
import { iskeletCiz } from '../calisma/iskelet.js';
import { kuklaTut, tuvalBoyu } from './kamera-paneli.js';

export const TURLER = {
  vucut: { ad: 'Vücut pozu', yeni: 'Yeni poz', ornek: 'Zafer', anlat: 'Bütün gövden görünecek kadar geri dur. "Sayaçla çek" sana üç saniye tanır.' },
  el: { ad: 'El işareti', yeni: 'Yeni işaret', ornek: 'Kalp', anlat: 'Sağ elle öğrettiğin işaret sol elinle de tanınır.' },
  yuz: { ad: 'Yüz ifadesi', yeni: 'Yeni ifade', ornek: 'Şaşkın', anlat: 'Yüzün kameraya dönük olsun; her ifadeyi biraz abart.' },
};
const ENCOK = 200;

export class Ogret {
  /** @param d { goz, kukla, proje(), degisti(), ac(), adDegisti(tur, eski, yeni), kullanan(tur, ad) => sayı, blogaGit(tur, ad) } */
  constructor(kap, d) {
    this.d = d; this.tur = 'vucut'; this.toplanan = null; this.cekilen = null;
    this.turler = el('div.parcali', { role: 'radiogroup', 'aria-label': 'Ne öğreteceksin?' }, Object.entries(TURLER).map(([k, t]) => el('button', { type: 'button', role: 'radio', 'data-tur': k, text: t.ad, onclick: () => this.turSec(k) })));
    this.tuval = el('canvas', { 'aria-label': 'Kameranın gördüğü' }); this.sayac = el('div.sayac', { hidden: true, role: 'status' }); this.sonuc = el('p.ogret-sonuc', { role: 'status' });
    this.liste = el('div.siniflar'); this.anlat = el('p.kucuk-yazi');
    kap.append(el('div.ogret-sol', {}, el('div.ogret-goruntu', {}, this.tuval, this.sayac), this.sonuc), el('div.ogret-sag', {}, this.turler, this.anlat, this.liste));
    kuklaTut(this.tuval, d.kukla, { olur: () => d.goz.kaynak === 'kukla' || d.goz.durum === 'kapali', ilkDokunus: () => { if (d.goz.durum === 'kapali') d.ac(); } });
    d.goz.dinle((s) => this.#kare(s));
    const don = () => { requestAnimationFrame(don); if (this.tuval.offsetParent) this.#ciz(); }; requestAnimationFrame(don);
  }
  get siniflar() { return this.d.proje().pozlar[this.tur]; }

  ac() { this.acik = true; this.guncelle(); this.d.goz.iste(this.tur); if (this.d.goz.durum === 'kapali') this.d.ac(); this.turSec(this.tur); }
  kapat() { this.acik = false; this.toplanan = null; this.iptal?.(); }
  turSec(tur) { this.tur = tur; this.toplanan = null; for (const b of $$('button', this.turler)) b.setAttribute('aria-checked', b.dataset.tur === tur); this.anlat.textContent = TURLER[tur].anlat; if (this.acik) this.d.goz.iste(tur); this.listele(); }

  #ozellik(s) {
    if (this.tur === 'vucut') return s.vucutlar[0] && vucutOzelligi(s.vucutlar[0].noktalar, s.oran, this.d.goz.ayna);
    if (this.tur === 'el') return s.eller[0] && elOzelligi(s.eller[0].noktalar, s.eller[0].taraf, s.oran, this.d.goz.ayna);
    return yuzOzelligi(s.yuzler[0]?.katsayilar);
  }
  #kare(s) {
    if (!this.acik) return;
    const k = this.toplanan;
    if (k && s.zaman - (this.sonOrnek || 0) > 90) { // saniyede yaklaşık 10 örnek yeter; fazlası birbirinin aynısı olur
      this.sonOrnek = s.zaman; const o = this.#ozellik(s);
      if (o) { k.ornekler.push(o); if (k.ornekler.length > ENCOK) k.ornekler.shift(); this.#say(k); } else this.bosKare = (this.bosKare || 0) + 1;
    }
    const p = { vucut: s.poz, el: s.isaret, yuz: s.ifade }[this.tur];
    for (const c of $$('.sinif', this.liste)) { const v = p.puanlar.find((x) => x.ad === c.dataset.ad)?.puan || 0; c.style.setProperty('--puan', `${v}%`); $('.sinif-puan', c).textContent = p.puanlar.length ? `%${v}` : ''; c.classList.toggle('taninan', p.ozel === c.dataset.ad); }
    const var1 = { vucut: s.vucutlar, el: s.eller, yuz: s.yuzler }[this.tur].length > 0, y = p.ozel ? `Tanındı: ${p.ozel}` : !var1 ? { vucut: 'Kimse görünmüyor.', el: 'El görünmüyor.', yuz: 'Yüz görünmüyor.' }[this.tur] : this.d.goz.ogrenen[this.tur]?.hazir ? 'Bu, öğrettiklerinden hiçbirine benzemiyor.' : 'Örnek topladıkça tanımaya başlayacak.';
    if (this.sonuc.textContent !== y) this.sonuc.textContent = y; this.sonuc.classList.toggle('taninan', !!p.ozel);
  }
  #ciz() {
    const t = this.tuval, g = this.d.goz; if (!tuvalBoyu(t)) return; const c = t.getContext('2d');
    if (g.durum !== 'acik') { this.d.kukla.kare(performance.now(), new Set()); this.d.kukla.ciz(c, t.width, t.height, g.ayna); return; }
    g.goruntuCiz(c, t.width, t.height); iskeletCiz(c, g.sonuc, t.width, t.height);
  }
  #say(k) { const c = [...$$('.sinif', this.liste)].find((x) => x.dataset.ad === k.ad); if (c) { $('.sinif-adet', c).textContent = `${k.ornekler.length} örnek`; c.classList.toggle('az', k.ornekler.length < 15); } }
  #bitti() { this.d.degisti(); this.guncelle(); }
  /** Örnekler değişince tanıyıcıyı yeniler; önizlemedeki site de aynı tanıyıcıyı kullanır. */
  guncelle() { for (const t of Object.keys(TURLER)) { const l = this.d.proje().pozlar[t]; this.d.goz.ogrenen[t] = l.length ? new Ogrenen(t, l) : null; } }

  #basla(k) { if (this.d.goz.durum === 'kapali') this.d.ac(); this.toplanan = k; this.bosKare = 0; this.ilkAdet = k.ornekler.length; }
  #dur() {
    const k = this.toplanan; if (!k) return; this.toplanan = null;
    if (k.ornekler.length === this.ilkAdet && this.bosKare > 3) bildir({ vucut: 'Omuzların görünmüyor. Biraz geri dur.', el: 'Elin görünmüyor. Kameraya yaklaştır.', yuz: 'Yüzün görünmüyor. Kameraya dön.' }[this.tur], 'uyari');
    this.#bitti(); this.listele();
  }
  async #sayacla(k) {
    let sur = true; this.iptal = () => { sur = false; this.sayac.hidden = true; this.#dur(); };
    this.sayac.hidden = false;
    for (let i = 3; i > 0 && sur; i--) { this.sayac.textContent = i; await new Promise((r) => setTimeout(r, 1000)); }
    if (!sur) return;
    this.sayac.textContent = 'Kıpırda'; this.#basla(k); await new Promise((r) => setTimeout(r, 3000)); if (sur) this.iptal();
  }

  async yeni() {
    const t = TURLER[this.tur], ad = await sor(t.yeni, { ilk: this.siniflar.length ? '' : t.ornek, etiket: 'Adı', evet: 'Ekle', denetle: (v) => this.#adDenetle(v) });
    if (!ad) return; this.siniflar.push({ ad, ornekler: [] }); this.#bitti(); this.listele();
    $$('.topla', this.liste).at(-1)?.focus();
  }
  #adDenetle(v, eski = '') { return !v ? 'Bir ad yaz.' : v.length > 30 ? 'Ad en çok 30 harf olsun.' : v !== eski && this.siniflar.some((s) => s.ad.toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr')) ? 'Bu adda bir poz var.' : null; }

  listele() {
    const kart = (k) => {
      const topla = el('button.dugme.kucuk.ana.topla', { type: 'button', text: 'Basılı tut, örnek topla' }), basla = () => { topla.classList.add('basili'); this.#basla(k); }, dur = () => { if (topla.classList.contains('basili')) { topla.classList.remove('basili'); this.#dur(); } };
      topla.addEventListener('pointerdown', (o) => { if (o.button === 0) { topla.setPointerCapture(o.pointerId); basla(); } }); for (const t of ['pointerup', 'pointercancel', 'blur']) topla.addEventListener(t, dur);
      topla.addEventListener('keydown', (o) => { if ((o.key === ' ' || o.key === 'Enter') && !o.repeat) { o.preventDefault(); basla(); } }); topla.addEventListener('keyup', (o) => { if (o.key === ' ' || o.key === 'Enter') { o.preventDefault(); dur(); } });
      const n = this.d.kullanan(this.tur, k.ad);
      return el('article.sinif', { 'data-ad': k.ad, class: k.ornekler.length < 15 ? 'az' : '' },
        el('header', {}, el('button.sinif-ad', { type: 'button', title: 'Adını değiştir', text: k.ad, onclick: async () => { const y = await sor('Adını değiştir', { ilk: k.ad, denetle: (v) => this.#adDenetle(v, k.ad) }); if (y && y !== k.ad) { const e = k.ad; k.ad = y; this.d.adDegisti(this.tur, e, y); this.#bitti(); this.listele(); } } }), el('span.sinif-puan'), el('span.sinif-adet', { text: `${k.ornekler.length} örnek` }),
          el('button.ikon', { type: 'button', 'aria-label': `${k.ad}: sil`, title: 'Sil', onclick: async () => { if (k.ornekler.length && !await onayla('Sil', `"${k.ad}" ve ${k.ornekler.length} örneği silinsin mi?${n ? ` ${n} blokta kullanılıyor.` : ''}`, 'Sil', { tehlikeli: true })) return; this.siniflar.splice(this.siniflar.indexOf(k), 1); this.#bitti(); this.listele(); } }, simge('sil', 17))),
        el('div.benzerlik', { 'aria-hidden': 'true' }),
        el('footer', {}, topla, el('button.dugme.kucuk.sade', { type: 'button', text: 'Sayaçla çek', onclick: () => this.#sayacla(k) }), k.ornekler.length > 0 && el('button.dugme.kucuk.sade', { type: 'button', text: 'Örnekleri sil', onclick: () => { k.ornekler.length = 0; this.#bitti(); this.listele(); } }), el('button.dugme.kucuk.sade', { type: 'button', text: n ? 'Bloğuna git' : 'Bloğunu ekle', disabled: k.ornekler.length < 3, onclick: () => this.d.blogaGit(this.tur, k.ad) })));
    };
    const l = this.siniflar;
    this.liste.replaceChildren(...l.map(kart), el('button.dugme.yeni-sinif', { type: 'button', onclick: () => this.yeni() }, simge('arti', 17), TURLER[this.tur].yeni),
      el('p.kucuk-yazi', { text: l.length === 1 ? 'Bir de "Boş duruş" öğret: bilgisayar neyin poz olmadığını da bilirse daha az yanılır.' : l.length ? 'Her poz için en az 15 örnek topla; toplarken biraz kıpırda, sağa sola dön.' : 'Bir ad ver, pozu yap, düğmeye basılı tut. Bilgisayar örneklerden kendisi öğrenir.' }));
  }
}
