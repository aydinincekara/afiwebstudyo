// Kart paneli: sanal kart ya da gerçek Arduino/ESP. Kullanılan her pin ekranda bir parça olarak görünür.
import { el, $, simge, bildir, pencere, indir } from './dom.js';
import { SanalKart, programdakiParcalar } from './sanal-kart.js';
import { KART_TURLERI } from '../blok/alanlar.js';
import { UsbYolu, BluetoothYolu, NOTALAR } from '../calisma/kart.js';
import { yukle, hexCoz, SeriHat } from './yukleyici.js';

const YOLLAR = { sanal: 'Sanal kart', usb: 'USB kablosu', bluetooth: 'Bluetooth', wifi: 'Wi-Fi' };
const TUR_ADI = { sanal: 'Sanal kart', uno: 'Arduino Uno', mega: 'Arduino Mega', leonardo: 'Arduino Leonardo', esp32: 'ESP32', esp8266: 'ESP8266' };
const LED_RENGI = ['#FFC53D', '#E5484D', '#12B886', '#4F67FF', '#F2F3FF'];
const notaAdi = (hz) => { let iyi = ''; let fark = Infinity; for (const [ad, f] of Object.entries(NOTALAR)) if (Math.abs(f - hz) < fark) { fark = Math.abs(f - hz); iyi = ad; } return fark < 4 ? iyi : `${Math.round(hz)} Hz`; };
const svg = (ic, vb = '0 0 60 48') => { const s = el('span.parca-cizim', { 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="${vb}">${ic}</svg>`; return s; };

/** Bir pinin ekrandaki parçası. kapali: gerçek kartta parçalar yalnızca izlenir, oynatılmaz. */
function parcaYap(a, kart, sira) {
  const ad = (t) => el('b', { text: t }), deger = el('span.parca-deger'), kutu = (ic, ...ek) => el(`div.parca.parca-${a.tur}`, { 'data-pin': a.pin }, ic, el('span.parca-ad', {}, ...ek, deger));
  if (a.tur === 'led') {
    const c = svg('<path d="M22 42v-9m16 9v-9" stroke="#8D8FB8" stroke-width="2"/><circle class="isik" cx="30" cy="20" r="19"/><path class="ampul" d="M19 33V19a11 11 0 0 1 22 0v14z"/>'), k = kutu(c, ad(`Pin ${a.pin}`)); k.style.setProperty('--renk', LED_RENGI[sira % LED_RENGI.length]);
    return { k, yaz(x) { k.style.setProperty('--p', x.parlaklik); k.classList.toggle('acik', x.parlaklik > 0); deger.textContent = x.pwm ? `%${Math.round(x.parlaklik * 100)}` : x.parlaklik ? 'açık' : 'kapalı'; } };
  }
  if (a.tur === 'servo') {
    const c = svg('<rect x="14" y="20" width="32" height="24" rx="3" fill="#3048F0"/><path d="M8 26h6v8H8zm38 0h6v8h-6z" fill="#3048F0"/><g class="kol"><path d="M27.500 22 29 2h2l1.500 20z" fill="#fff" stroke="#1B1A3D" stroke-width="1.200"/></g><circle cx="30" cy="22" r="4.500" fill="#E9EBF8" stroke="#1B1A3D"/>'), k = kutu(c, ad(`Servo ${a.pin}`)), kol = $('.kol', c);
    return { k, yaz(x) { if (x.acik) kol.style.transform = `rotate(${90 - x.aci}deg)`; k.classList.toggle('acik', x.acik); deger.textContent = x.acik ? `${Math.round(x.aci)}°` : 'boşta'; } };
  }
  if (a.tur === 'buzzer') {
    const k = kutu(svg('<circle cx="26" cy="24" r="15" fill="#28275A" stroke="#8D8FB8" stroke-width="2"/><circle cx="26" cy="24" r="3.500" fill="#17163A"/><path class="dalga" d="M46 15a13 13 0 0 1 0 18m6-23a20 20 0 0 1 0 28" fill="none" stroke="#FFC53D" stroke-width="3" stroke-linecap="round"/>'), ad(`Buzzer ${a.pin}`));
    return { k, yaz(x) { k.classList.toggle('acik', x.frekans > 0); deger.textContent = x.frekans > 0 ? notaAdi(x.frekans) : 'sessiz'; } };
  }
  if (a.tur === 'dugme') {
    const d = el('button.fiziksel', { type: 'button', 'aria-label': `Pin ${a.pin} düğmesi`, disabled: !kart }), k = kutu(d, ad(`Düğme ${a.pin}`)), bas = (v) => kart?.dugmeBas(a.pin, v);
    d.addEventListener('pointerdown', (o) => { d.setPointerCapture(o.pointerId); bas(true); }); for (const t of ['pointerup', 'pointercancel', 'blur']) d.addEventListener(t, () => bas(false));
    d.addEventListener('keydown', (o) => { if ((o.key === ' ' || o.key === 'Enter') && !o.repeat) { o.preventDefault(); bas(true); } }); d.addEventListener('keyup', (o) => { if (o.key === ' ' || o.key === 'Enter') bas(false); });
    return { k, yaz(x) { k.classList.toggle('acik', x.basili); deger.textContent = x.basili ? 'basılı' : 'boşta'; } };
  }
  const analog = a.tur === 'analog', r = el('input', { type: 'range', min: analog ? 0 : 2, max: analog ? 1023 : 200, value: analog ? a.deger : a.cm, disabled: !kart, 'aria-label': analog ? `Analog A${a.pin}` : 'Uzaklık (cm)' });
  r.addEventListener('input', () => (analog ? kart?.analogYap(a.pin, Number(r.value)) : kart?.mesafeYap(a.pin, Number(r.value))));
  const k = kutu(r, ad(analog ? `Analog A${a.pin}` : `Uzaklık ${a.pin}, ${a.yanki}`));
  return { k, yaz(x) { const v = analog ? x.deger : x.cm; if (Number(r.value) !== v && document.activeElement !== r) r.value = v; deger.textContent = analog ? v : v < 0 ? 'önü boş' : `${v} cm`; } };
}

export class KartPaneli {
  /** @param d { kart, kok(yol) => Promise<string>, turDegisti(tur), degisti(), kurulumAcik() } */
  constructor(kap, d) {
    this.d = d; this.yol = 'sanal'; this.parcalar = new Map(); this.programda = []; this.trafik = [];
    this.sanal = new SanalKart(() => this.#parcalariCiz());
    this.ikiz = new SanalKart(() => this.#parcalariCiz()); // gerçek kartın ekrandaki eşi: aynı komutları görür, yanıt vermez
    this.yolSec = el('select', { 'aria-label': 'Bağlantı yolu', onchange: () => this.yolDegistir(this.yolSec.value) }, Object.entries(YOLLAR).map(([a, t]) => el('option', { value: a, text: t })));
    this.dugme = el('button.dugme.kucuk', { type: 'button', onclick: () => (d.kart.durum === 'kapali' ? this.baglan().catch(() => {}) : d.kart.kes()) });
    this.adres = el('input', { type: 'text', placeholder: '192.168.4.1', 'aria-label': 'Kartın adresi', spellcheck: 'false' });
    this.adresSatiri = el('label.satir-oz', { hidden: true }, el('span', { text: 'Kartın adresi' }), this.adres);
    this.turSec = el('select', { onchange: () => d.turDegisti(this.turSec.value) }, Object.entries(KART_TURLERI).map(([a, t]) => el('option', { value: a, text: t })));
    this.durumYazi = el('p.kart-durum', { role: 'status' }); this.alan = el('div.parcalar');
    this.bos = el('p.bos', { text: 'Bloklarda bir pin kullandığında parçası burada belirir: ışık, servo, düğme, algılayıcı.' });
    this.konusma = el('ol.trafik'); this.mesaj = el('input', { type: 'text', placeholder: 'karta mesaj', 'aria-label': 'Karta mesaj' });
    kap.append(el('div.panel-cubuk', {}, this.yolSec, this.dugme), this.adresSatiri, this.durumYazi, this.bos, this.alan,
      el('details.ayar', {}, el('summary', { text: 'Kart ayarları' }), el('div', {},
        el('label.satir-oz', {}, el('span', { text: 'Kart türü' }), this.turSec), el('p.kucuk-yazi', { text: 'Bloklardaki pin listeleri seçtiğin karta göre değişir.' }),
        el('button.dugme.kucuk.sade', { type: 'button', onclick: () => this.kurulum() }, simge('yukle', 16), 'Kart yazılımını yükle'))),
      el('details.ayar', { ontoggle: () => this.#trafikCiz() }, el('summary', { text: 'Kartla konuşma' }), el('div', {}, this.konusma, el('form.mesaj-yolla', { onsubmit: (o) => { o.preventDefault(); if (this.mesaj.value) { d.kart.mesaj(this.mesaj.value); this.mesaj.value = ''; } } }, this.mesaj, el('button.dugme.kucuk', { type: 'submit', text: 'Yolla' })))));
    const k = d.kart;
    k.dinle('durum', () => this.durum()); k.dinle('koptu', () => { bildir('Kartın bağlantısı koptu. Kabloyu kontrol edip yeniden bağla.', 'hata'); });
    k.dinle('trafik', (yon, s) => {
      this.trafik.push([yon, s]); if (this.trafik.length > 80) this.trafik.shift();
      if (this.yol !== 'sanal') { if (yon === 'giden') this.ikiz.yaz(`${s}\n`); else this.#gelen(s); }
      if (!this.konusmaZ && this.konusma.offsetParent) this.konusmaZ = setTimeout(() => { this.konusmaZ = null; this.#trafikCiz(); }, 120);
    });
    this.durum();
  }
  /** Gerçek karttan gelen değer ekrandaki parçada görünür. */
  #gelen(s) {
    const [t, p, v] = s.split(' '), a = this.ikiz.aygitlar.get({ d: `p${p}`, a: `a${p}`, u: `u${p}` }[t]);
    if (a) { if (t === 'd') a.basili = a.icDirenc ? v === '0' : v === '1'; else if (t === 'a') a.deger = Number(v); else a.cm = Number(v); this.#parcalariCiz(); }
  }
  #trafikCiz() { this.konusma.replaceChildren(...this.trafik.map(([y, s]) => el(`li.${y}`, { text: s }))); this.konusma.scrollTop = this.konusma.scrollHeight; }
  /** Programı okur, kullandığı pinlerin parçalarını dizer. */
  program(kod, tur, bastan = false) { this.programda = programdakiParcalar(kod, tur); this.#diz(bastan); }
  #diz(bastan) { this.sanal.hazirla(this.programda, bastan); this.ikiz.hazirla(this.programda, bastan); }
  get aygitlar() { return (this.yol === 'sanal' ? this.sanal : this.ikiz).aygitlar; }
  get ad() { const k = this.d.kart; return TUR_ADI[k.tur] || (k.yazilim ? 'Kart' : 'Kendi programın'); }

  #parcalariCiz() {
    if (this.cagrildi) return; this.cagrildi = true;
    requestAnimationFrame(() => {
      this.cagrildi = false; const l = this.aygitlar, sanal = this.yol === 'sanal';
      for (const [k, p] of this.parcalar) if (!l.has(k) || p.tur !== l.get(k).tur || p.sanal !== sanal) { p.k.remove(); this.parcalar.delete(k); }
      for (const [k, a] of l) { let p = this.parcalar.get(k); if (!p) { p = { ...parcaYap(a, sanal ? this.sanal : null, this.parcalar.size), tur: a.tur, sanal }; this.parcalar.set(k, p); this.alan.append(p.k); } p.yaz(a); }
      this.bos.hidden = l.size > 0; this.d.degisti();
    });
  }
  durum() {
    const k = this.d.kart, kapali = k.durum === 'kapali';
    this.dugme.textContent = kapali ? 'Bağla' : k.durum === 'baglaniyor' ? 'Bekle…' : 'Ayır'; this.dugme.classList.toggle('ana', kapali); this.dugme.disabled = k.durum === 'baglaniyor';
    this.adresSatiri.hidden = this.yol !== 'wifi';
    const y = this.durumYazi; y.replaceChildren(); y.className = 'kart-durum';
    if (k.bagli) {
      if (this.yol !== 'sanal' && !k.yazilim) { y.classList.add('uyari'); y.append('Kart bağlandı ama üstünde AFİ yazılımı yok. ', el('button.baglanti', { type: 'button', text: 'Yazılımı yükle', onclick: () => this.kurulum() }), ' ya da kendi programınla mesajlaş.'); }
      else y.textContent = this.yol === 'sanal' ? 'Sanal kart çalışıyor.' : `${this.ad} bağlı.`;
    } else if (kapali && this.yol !== 'sanal') y.textContent = this.#engel() || { usb: 'Kartı tak, "Bağla"ya bas, listeden kartını seç.', bluetooth: 'ESP32 açık olsun. Listede "AFI-Kart" diye görünür.', wifi: 'Kart seri ekrana adresini yazar.' }[this.yol];
    this.d.degisti();
  }
  #engel() {
    if (this.yol === 'usb' && !UsbYolu.var()) return 'Bu tarayıcı USB karta bağlanamıyor. Bilgisayarda Chrome ya da Edge ile aç.';
    if (this.yol === 'bluetooth' && !BluetoothYolu.var()) return 'Bu tarayıcı Bluetooth karta bağlanamıyor. Chrome ya da Edge ile aç.';
    return '';
  }
  async yolDegistir(yol) { this.yol = yol; this.yolSec.value = yol; if (this.d.kart.durum !== 'kapali') await this.d.kart.kes(); this.#diz(true); this.durum(); this.#parcalariCiz(); if (yol === 'sanal') await this.baglan(); }

  /** Hem panel hem de sayfadaki "Kartı bağla" düğmesi buradan geçer. */
  async baglan(secenek = {}) {
    try {
      if (this.yol === 'sanal') { if (!this.d.kart.bagli) await this.d.kart.baglan(this.sanal); return this.d.kart; }
      const e = this.#engel(); if (e) throw new Error(e);
      this.ikiz.hazirla(this.programda, true); await this.d.kart.baglan(this.yol, { adres: this.adres.value, ...secenek });
      const t = { leonardo: 'uno', sanal: null }[this.d.kart.tur] ?? this.d.kart.tur; if (KART_TURLERI[t]) { this.turSec.value = t; this.d.turDegisti(t); }
      this.durum(); return this.d.kart;
    } catch (h) { this.durum(); if (h.kod !== 'vazgecildi') bildir(h.message, 'hata'); throw h; }
  }
  turGoster(tur) { this.turSec.value = KART_TURLERI[tur] ? tur : 'uno'; }

  /** Kart yazılımını tarayıcıdan yükleme penceresi */
  kurulum() {
    return pencere('Kart yazılımını yükle', (kapat) => {
      const cubuk = el('progress', { max: 100, value: 0, hidden: true }), not = el('p.sorun', { role: 'status' });
      const basla = el('button.dugme.ana', { type: 'button', text: 'Kartı seç ve yükle', disabled: !UsbYolu.var(), onclick: async () => {
        let kapi; try { kapi = await navigator.serial.requestPort(); } catch { return; }
        basla.disabled = true; cubuk.hidden = false; cubuk.removeAttribute('value'); not.className = 'bilgi'; not.textContent = 'Kart aranıyor…';
        try {
          await this.d.kart.kes();
          const r = await yukle((hiz) => SeriHat.ac(kapi, hiz), async (kart) => hexCoz(await this.d.metin(`kart-yazilimi/hex/afi_kart_${kart}.hex`)), (i) => { if (i.asama !== 'ariyor') { cubuk.value = i.yuzde; not.textContent = i.asama === 'yaziyor' ? `${TUR_ADI[i.kart]} bulundu, yazılıyor: %${i.yuzde}. Kabloyu çıkarma.` : `Denetleniyor: %${i.yuzde}`; } });
          kapat(true); bildir(`${TUR_ADI[r.kart]} hazır.`, 'tamam'); this.yol = 'usb'; this.yolSec.value = 'usb'; await this.baglan();
        } catch (h) { not.className = 'sorun'; not.textContent = h.message; cubuk.hidden = true; basla.disabled = false; basla.textContent = 'Yeniden dene'; }
      } });
      return [
        el('p', { text: 'Bu program karta bir kez yüklenir. Sonra blokların kartı doğrudan yönetir; her değişiklikte yeniden yükleme yapmazsın.' }),
        el('h3', { text: 'Uno, Nano, Mega' }), el('p', { text: UsbYolu.var() ? 'Kartı USB ile tak. Yükleme yaklaşık 10 saniye sürer. Karttaki eski program silinir.' : 'Tarayıcıdan yükleme için sayfayı bilgisayarda Chrome ya da Edge ile aç.' }), basla, cubuk, not,
        el('h3', { text: 'ESP32, ESP8266, Leonardo, Micro' }), el('ol', {}, ['Aşağıdaki dosyayı indir ve Arduino programında aç.', 'Araçlar menüsünden kartını ve kapısını seç.', 'Yükle düğmesine bas. Ek kütüphane gerekmez.'].map((t) => el('li', { text: t }))),
        el('button.dugme.sade', { type: 'button', onclick: async () => { try { await indir('afi_kart.ino', await this.d.metin('kart-yazilimi/afi_kart/afi_kart.ino'), 'text/plain'); } catch (h) { if (h.code !== 'declined') bildir(h.message, 'hata'); } } }, simge('indir', 16), 'afi_kart.ino indir'),
      ];
    });
  }
}
