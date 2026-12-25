// Blokların üstündeki özel alanlar: bileşen, poz, pin, renk ve elle yazılan kod.
import { POZLAR, ISARETLER, IFADELER } from '../calisma/poz.js';

const PINLER = {
  uno: { dijital: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'], pwm: [3, 5, 6, 9, 10, 11], servo: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], analog: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'] },
  mega: { dijital: [...Array(52).keys()].map((i) => i + 2), pwm: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 44, 45, 46], servo: [...Array(52).keys()].map((i) => i + 2), analog: [...Array(16).keys()].map((i) => `A${i}`) },
  esp32: { dijital: [2, 4, 5, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39], pwm: [2, 4, 5, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33], servo: [2, 4, 5, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33], analog: [32, 33, 34, 35, 36, 39] },
  esp8266: { dijital: [0, 2, 4, 5, 12, 13, 14, 15, 16], pwm: [2, 4, 5, 12, 13, 14, 15], servo: [2, 4, 5, 12, 13, 14, 15], analog: ['A0'] },
};
export const KART_TURLERI = { uno: 'Arduino Uno, Nano', mega: 'Arduino Mega', esp32: 'ESP32', esp8266: 'ESP8266' };
export const pinListesi = (kart, tur) => (PINLER[kart] || PINLER.uno)[tur].map(String);
const cift = (o) => Object.entries(o).map(([k, v]) => [v, k]);
const PALET = ['#E5383B', '#F77F00', '#FFC53D', '#8AC926', '#12B886', '#0F766E', '#00A6C8', '#3048F0', '#6D3FC4', '#C2255C', '#FF8FA3', '#8D5524', '#FFFFFF', '#D8DCEB', '#9C9BB8', '#5A5982', '#1B1A3D', '#000000'];

/**
 * @param ortam {
 *   bilesenler(suz) => [ad], ozelPozlar(tur) => [ad], sayfalar() => [dosya], dosyalar(tur) => [yol], kart() => 'uno',
 *   kodYaz({ kod, dil, blok, kaydet }), }
 */
export function alanlariKaydet(Blockly, ortam) {
  const { Field, FieldDropdown, fieldRegistry, utils } = Blockly;

  /** Seçenekleri o anki projeden gelen açılır liste. Seçilen şey sonradan silinse bile adı kaybolmaz, ⚠ ile gösterilir. */
  class CanliListe extends FieldDropdown {
    constructor(uret, ilk) { super(() => { const l = uret(); return l.length ? l : [['—', '']]; }); if (ilk !== undefined && ilk !== null) this.setValue(ilk); }
    doClassValidation_(v) { return typeof v === 'string' ? v : null; }
    doValueUpdate_(v) { this.value_ = v; this.isDirty_ = true; const l = this.getOptions(false).find((o) => o[1] === v); this.selectedOption = l || [`⚠ ${v}`, v]; }
    getText_() { const v = this.getValue(); const l = this.getOptions(false).find((o) => o[1] === v); return l ? l[0] : v ? `⚠ ${v}` : '—'; }
    getOptions() { const l = this.menuGenerator_ ? this.menuGenerator_.call(this) : []; const v = this.value_; return v && !l.some((o) => o[1] === v) ? [...l.filter((o) => o[1] !== ''), [`⚠ ${v}`, v]] : l; }
  }
  const SECENEK = {
    poz: () => [...ortam.ozelPozlar('vucut').map((a) => [`★ ${a}`, a]), ...cift(POZLAR)],
    isaret: () => [...ortam.ozelPozlar('el').map((a) => [`★ ${a}`, a]), ...cift(ISARETLER)],
    ifade: () => [...ortam.ozelPozlar('yuz').map((a) => [`★ ${a}`, a]), ...cift(IFADELER)],
    ifadehazir: () => cift(IFADELER),
    sayfa: () => ortam.sayfalar().map((d) => [d, d]),
    dosya: () => ortam.dosyalar('resim').map((d) => [d.replace('resimler/', ''), d]),
    ses: () => ortam.dosyalar('ses').map((d) => [d.replace('sesler/', ''), d]),
  };
  class FieldAfi extends CanliListe { static fromJson(o) { return new FieldAfi(SECENEK[o.tur]); } }
  class FieldBilesen extends CanliListe {
    constructor(suz) { super(() => ortam.bilesenler(suz).map((a) => [a, a])); this.suz = suz; }
    static fromJson(o) { return new FieldBilesen(o.suz); }
  }
  class FieldPin extends CanliListe {
    constructor(tur, ilk) { super(() => pinListesi(ortam.kart(), tur).map((p) => [p, p]), String(ilk)); }
    getText_() { return String(this.getValue()); }
    static fromJson(o) { return new FieldPin(o.tur, o.pin); }
  }

  class FieldRenk extends Field {
    constructor(v) { super(Field.SKIP_SETUP); this.SERIALIZABLE = true; this.CURSOR = 'pointer'; this.setValue(v || '#3048F0'); }
    static fromJson(o) { return new FieldRenk(o.renk); }
    initView() { this.createBorderRect_(); this.getBorderRect().classList.add('afiRenk'); }
    doClassValidation_(v) { return /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : null; }
    render_() { this.size_ = new utils.Size(30, 24); const r = this.getBorderRect(); r.setAttribute('width', 30); r.setAttribute('height', 24); r.setAttribute('rx', 8); r.style.fill = this.getValue(); }
    getText_() { return this.getValue(); }
    showEditor_() {
      const D = Blockly.DropDownDiv, ic = D.getContentDiv();
      const kap = document.createElement('div'); kap.className = 'afiPalet';
      const sec = (r) => { this.setValue(r); D.hideIfOwner(this); };
      for (const r of PALET) { const d = document.createElement('button'); d.type = 'button'; d.style.background = r; d.title = r; d.setAttribute('aria-label', r); if (r === this.getValue()) d.className = 'secili'; d.onclick = () => sec(r); kap.append(d); }
      const e = document.createElement('label'); e.textContent = 'Başka renk'; const g = document.createElement('input'); g.type = 'color'; g.value = this.getValue().toLowerCase(); g.oninput = () => this.setValue(g.value); e.append(g); kap.append(e);
      ic.append(kap); D.setColour('#FFFFFF', '#D8DCEB'); D.showPositionedByField(this);
    }
  }

  /** Bloğun üstünde kodun ilk satırları görünür; tıklayınca kod penceresi açılır. */
  class FieldKod extends Field {
    constructor(kod, dil) { super(Field.SKIP_SETUP); this.SERIALIZABLE = true; this.CURSOR = 'pointer'; this.dil = dil; this.setValue(kod ?? ''); }
    static fromJson(o) { return new FieldKod(o.kod, o.dil); }
    doClassValidation_(v) { return typeof v === 'string' ? v.replace(/\r/g, '') : null; }
    initView() { this.createBorderRect_(); this.getBorderRect().classList.add('afiKodZemin'); this.metinler = utils.dom.createSvgElement('g', { class: 'afiKod' }, this.fieldGroup_); }
    render_() {
      const tek = this.dil === 'deger', enCokSatir = tek ? 1 : 7, enCokHarf = tek ? 34 : 46;
      const hepsi = (this.getValue() || (tek ? 'değer' : 'kod yaz')).split('\n'), l = hepsi.slice(0, enCokSatir).map((s) => (s.length > enCokHarf ? `${s.slice(0, enCokHarf - 1)}…` : s));
      if (hepsi.length > enCokSatir) { if (tek) l[0] = `${l[0].slice(0, enCokHarf - 2)} …`; else l[l.length - 1] = `… ${hepsi.length - enCokSatir + 1} satır daha`; }
      this.metinler.replaceChildren(); let en = 24;
      l.forEach((s, i) => { const t = utils.dom.createSvgElement('text', { x: 9, y: 16 + i * 17 }, this.metinler); t.setAttribute('xml:space', 'preserve'); t.textContent = s; en = Math.max(en, t.getComputedTextLength?.() || s.length * 7.2); });
      this.size_ = new utils.Size(Math.ceil(en) + 18, l.length * 17 + 7);
      const r = this.getBorderRect(); r.setAttribute('width', this.size_.width); r.setAttribute('height', this.size_.height); r.setAttribute('rx', 5);
    }
    getText_() { return (this.getValue() || '').split('\n')[0].slice(0, 40); }
    showEditor_() { ortam.kodYaz({ kod: this.getValue(), dil: this.dil, blok: this.getSourceBlock(), kaydet: (v) => { Blockly.Events.setGroup(true); this.setValue(v); Blockly.Events.setGroup(false); } }); }
  }

  for (const [ad, S] of [['field_afi', FieldAfi], ['field_bilesen', FieldBilesen], ['field_pin', FieldPin], ['field_renk', FieldRenk], ['field_kod', FieldKod]]) fieldRegistry.register(ad, S);
  return { FieldBilesen, FieldKod };
}
