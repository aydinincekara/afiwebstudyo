// Sanal Uno'yu, Kart sınıfının beklediği bağlantı yolu biçiminde sunar. Zaman gerçek saatle akar.
import { SatirBolucu } from '../../kaynak/calisma/kart.js';

export class UnoYolu {
  ad = 'usb'; aralik = 20; sinir = 48; acilis = 2600;
  constructor(uno) { this.uno = uno; this.giden = []; }
  async ac() {
    this.uno.sifirla(); // USB açılınca Uno yeniden başlar
    this.acik = true;
    const b = new SatirBolucu((s) => this.satirGelince?.(s));
    this.uno.onBayt = (x) => b.ekle(String.fromCharCode(x));
    let son = performance.now();
    this.saat = setInterval(() => { const t = performance.now(); this.uno.calistir(Math.min(60, t - son)); son = t; }, 5);
  }
  async yaz(metin) { this.giden.push(metin); this.uno.yaz(metin); }
  async kapat() { this.acik = false; clearInterval(this.saat); this.uno.onBayt = null; }
  cek() { this.acik = false; clearInterval(this.saat); this.koptu?.(); }
}
