// Algı hattı: kameranın gördüğü şeyin karta varana kadar geçtiği yol. Her halka canlıdır ve tıklanınca kendi yerini açar.
import { el, simge } from './dom.js';
import { POZLAR, ISARETLER, IFADELER } from '../calisma/poz.js';
import { ALGILAYICILAR } from '../calisma/goz.js';

/** Şu an görülen şeyin kısa adı: öğretilen poz, hazır poz, el işareti, yüz ifadesi ya da nesne. */
export function gorulen(s) {
  if (!s) return null;
  if (s.poz.ozel) return `${s.poz.ozel}, %${s.poz.guven}`;
  if (s.isaret.ozel) return `${s.isaret.ozel}, %${s.isaret.guven}`;
  if (s.ifade.ozel) return `${s.ifade.ozel}, %${s.ifade.guven}`;
  const el1 = s.isaret.sag || s.isaret.sol, nesne = s.nesneler.find((n) => n.kod !== 'person');
  const yuz = s.yuzler[0] && Object.entries(s.yuzler[0].ifade).filter(([, v]) => v >= 50).sort((a, b) => b[1] - a[1])[0];
  if (s.poz.hazir && s.poz.hazir !== 'duz') return POZLAR[s.poz.hazir];
  if (el1 && (el1 !== 'acikEl' || !s.vucutlar.length)) return ISARETLER[el1];
  if (yuz) return `${IFADELER[yuz[0]]}, %${yuz[1]}`;
  if (nesne) return nesne.ad;
  if (s.poz.hazir) return POZLAR[s.poz.hazir];
  if (el1) return ISARETLER[el1];
  if (s.vucutlar.length || s.nesneler.length) return s.vucutlar.length > 1 ? `${s.vucutlar.length} kişi` : 'Biri var';
  if (s.eller.length) return s.eller.length > 1 ? 'İki el var' : 'Bir el var';
  if (s.yuzler.length) return 'Bir yüz var';
  return null;
}

/** Karta en son giden değerler: "pin 13 açık, servo 9: 120°" */
export function kartOzeti(aygitlar) {
  const l = [...aygitlar.values()].filter((a) => !a.hazir).map((a) => ({
    led: () => (a.pwm ? `pin ${a.pin} %${Math.round(a.parlaklik * 100)}` : `pin ${a.pin} ${a.parlaklik ? 'açık' : 'kapalı'}`),
    servo: () => (a.acik ? `servo ${a.pin} ${Math.round(a.aci)}°` : `servo ${a.pin} boşta`), buzzer: () => a.frekans && `buzzer ${a.pin} ${Math.round(a.frekans)} Hz`,
    dugme: () => a.basili && `düğme ${a.pin} basılı`, analog: () => `A${a.pin} ${a.deger}`, mesafe: () => (a.cm < 0 ? 'önü boş' : `${a.cm} cm`),
  })[a.tur]?.()).filter(Boolean);
  return l.length > 2 ? `${l.slice(0, 2).join(', ')} ve ${l.length - 2} parça daha` : l.join(', ');
}

export class Hat {
  /** @param d { goz, kart, aygitlar() , kartAdi(), git('goz'|'algi'|'blok'|'kart'), blokMetni(id) } */
  constructor(kap, d) {
    this.d = d; this.son = null; this.sayi = 0;
    const halka = (ad, ad2, s) => { const b = el(`button.halka.halka-${ad}`, { type: 'button', onclick: () => d.git(ad, this.son) }, simge(s, 17), el('span.halka-ic', {}, el('b', { text: ad2 }), el('small', { text: '' }))); this[ad] = { b, ust: b.querySelector('b'), alt: b.querySelector('small') }; return b; };
    kap.append(halka('goz', 'Göz', 'kamera'), halka('algi', 'Algı', 'kisi'), halka('blok', 'Blok', 'blok'), halka('kart', 'Kart', 'kart'));
    this.guncelle();
  }
  #koy(h, ust, alt, canli) { if (h.ust.textContent !== ust) h.ust.textContent = ust; if (h.alt.textContent !== alt) h.alt.textContent = alt; h.b.classList.toggle('canli', !!canli); }

  guncelle() {
    const { goz, kart } = this.d, acik = goz.durum === 'acik', g = acik && gorulen(goz.sonuc), ne = [...goz.istenen].map((a) => ALGILAYICILAR[a].ad).join(', ');
    const kaynak = goz.kaynak === 'kukla' ? 'Kukla' : 'Kamera';
    this.#koy(this.goz, acik ? kaynak : goz.durum === 'aciliyor' ? 'Açılıyor' : 'Göz kapalı', acik ? `saniyede ${goz.fps} kare` : goz.yukleme ? `${goz.yukleme.ad} modeli %${goz.yukleme.yuzde}` : goz.durum === 'aciliyor' ? 'izin bekleniyor' : 'açmak için tıkla', acik);
    this.#koy(this.algi, g || (acik ? 'Kimse yok' : 'Algı'), acik ? (ne ? `${ne} aranıyor` : 'algı bloğu yok') : 'poz, el, yüz, nesne', !!g);
    if (this.d.kodMu?.()) this.#koy(this.blok, 'Kod', 'olayları senin kodun yönetiyor', acik);
    else this.#koy(this.blok, this.son ? this.d.blokMetni(this.son) || 'Blok' : 'Blok', this.son ? (this.surekli && performance.now() - this.sonIz < 500 ? 'sürekli çalışıyor' : `${this.sayi} kez çalıştı`) : 'henüz çalışmadı', !!this.son);
    const bagli = kart.bagli;
    this.#koy(this.kart, bagli ? this.d.kartAdi() : kart.durum === 'baglaniyor' ? 'Bağlanıyor' : 'Kart bağlı değil', bagli ? kartOzeti(this.d.aygitlar()) || 'komut bekliyor' : 'bağlamak için tıkla', bagli);
  }
  /** Bir olay bloğu çalıştı: ışık halkadan halkaya geçer. */
  iz(id) {
    const t = performance.now(), ara = id === this.son ? t - this.sonIz : Infinity;
    if (id !== this.son) { this.son = id; this.sayi = 0; }
    this.sayi++; this.sonIz = t;
    // Saniyede defalarca çalışan olaylarda (her kare, her 0,2 saniye) ışık sürekli çakmasın.
    this.surekli = ara < 300; if (this.surekli || t - (this.vurus || 0) < 220) return;
    this.vurus = t;
    for (const [i, h] of [this.d.algiMi?.(id) !== false && this.algi, this.blok, this.d.kart.bagli && this.kart].filter(Boolean).entries()) { const b = h.b; b.style.setProperty('--gecikme', `${i * 90}ms`); b.classList.remove('vurdu'); void b.offsetWidth; b.classList.add('vurdu'); }
    this.guncelle();
  }
  sifirla() { this.son = null; this.sayi = 0; this.guncelle(); }
}
