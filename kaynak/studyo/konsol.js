// Konsol: console.log çıktıları, hatalar ve kartın mesajları. Hataya tıklayınca bloğuna ya da satırına gidilir.
import { el } from './dom.js';

const ENCOK = 300;
export class Konsol {
  /** @param d { git(yer), sayi(hata) } */
  constructor(kap, d) {
    this.d = d; this.bekleyen = []; this.hatalar = 0;
    this.liste = el('ol.konsol-liste', { 'aria-live': 'polite', 'aria-label': 'Konsol çıktısı' });
    this.bos = el('p.bos', { text: 'Program çalışırken yazdıkları ve hatalar burada görünür. Bloklarda "konsola yaz" bloğunu dene.' });
    kap.append(el('div.panel-cubuk', {}, el('button.dugme.kucuk.sade', { type: 'button', text: 'Temizle', onclick: () => this.temizle() })), this.bos, this.liste);
  }
  /** Program saniyede binlerce satır yazabilir: hepsi biriktirilip ekranın kendi hızında işlenir. */
  yaz(tur, metin, yer = null) {
    this.bekleyen.push({ tur, metin: String(metin).slice(0, 4000), yer });
    if (this.bekleyen.length > ENCOK) this.bekleyen.splice(0, this.bekleyen.length - ENCOK);
    if (!this.cagrildi) { this.cagrildi = true; setTimeout(() => this.#isle(), 60); }
  }
  #isle() {
    this.cagrildi = false;
    const k = this.liste.parentElement, altta = k.scrollHeight - k.scrollTop - k.clientHeight < 60;
    for (const s of this.bekleyen.splice(0)) {
      const son = this.sonSatir;
      if (son && son.tur === s.tur && son.metin === s.metin && son.oge.isConnected) { son.adet++; son.sayac.textContent = son.adet; son.sayac.hidden = false; continue; }
      const sayac = el('span.konsol-adet', { hidden: true }), nerede = s.yer && el('button', { type: 'button', text: s.yer.yazi || 'göster', onclick: () => this.d.git(s.yer) });
      const oge = el(`li.konsol-${s.tur}`, {}, el('span.konsol-metin', { text: s.metin }), nerede, sayac);
      this.liste.append(oge); this.sonSatir = { ...s, oge, sayac, adet: 1 };
      if (s.tur === 'hata') { this.hatalar++; this.d.sayi(this.hatalar); }
    }
    while (this.liste.children.length > ENCOK) this.liste.firstChild.remove();
    this.bos.hidden = this.liste.children.length > 0;
    if (altta) k.scrollTop = k.scrollHeight;
  }
  temizle() { this.bekleyen = []; this.liste.replaceChildren(); this.sonSatir = null; this.hatalar = 0; this.bos.hidden = false; this.d.sayi(0); }
}
