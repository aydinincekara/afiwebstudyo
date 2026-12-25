// Kart (Arduino / ESP) bağlantısı.
// Tarayıcı ile kart kısa satırlarla konuşur; dilin tamamı kart-yazilimi/afi_kart/afi_kart.ino dosyasının başında.
// Bağlantı yolları: USB (Web Serial), Bluetooth (Web Bluetooth), Wi-Fi (WebSocket) ve sanal kart.

export const HIZ = 115200;
const UART = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const UART_YAZ = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
const UART_BILDIR = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

export const NOTALAR = {
  Do: 262, 'Do#': 277, Re: 294, 'Re#': 311, Mi: 330, Fa: 349, 'Fa#': 370, Sol: 392, 'Sol#': 415, La: 440, 'La#': 466, Si: 494, 'İnce Do': 523,
};

export class KartHatasi extends Error {
  constructor(kod, mesaj) { super(mesaj); this.name = 'KartHatasi'; this.kod = kod; }
}

/** Tarayıcı kart seçme penceresini yalnızca bir tıklamanın ardından açar. */
const TIKLAMA = () => new KartHatasi('tiklama', 'Karta bağlanma izni ancak bir tıklamayla istenir. "Karta bağlan" bloğunu "düğme tıklanınca" olayının içine koy.');
const metinCoz = () => new TextDecoder('utf-8', { fatal: false });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/** Parça parça gelen yazıyı satırlara böler. */
export class SatirBolucu {
  constructor(satirGelince) { this.artan = ''; this.satirGelince = satirGelince; }
  ekle(metin) {
    this.artan += metin;
    const satirlar = this.artan.split('\n');
    this.artan = satirlar.pop();
    if (this.artan.length > 400) this.artan = ''; // yanlış hızda gelen anlamsız veri birikmesin
    for (const s of satirlar) this.satirGelince(s.replace(/\r/g, ''));
  }
}

/* ------------------------------------------------------------------ bağlantı yolları
   Hepsi aynı dört şeyi yapar: ac(), yaz(metin), kapat(); gelen satırda satirGelince, kopunca koptu çağrılır. */

export class UsbYolu {
  ad = 'usb';
  aralik = 20; // milisaniye: komutlar bu aralıkla topluca yollanır
  sinir = 48; // bayt: Uno'nun 64 baytlık tamponu taşmasın
  acilis = 2600; // Uno, USB açılınca yeniden başlar; kendini tanıtması 1-2 saniye sürer

  constructor(kapi) { this.kapi = kapi; }

  static var() { return typeof navigator !== 'undefined' && 'serial' in navigator; }
  /** Kullanıcıya kart seçtirir. Bir tıklamanın içinden çağrılmalıdır. */
  static async sec() {
    if (!UsbYolu.var()) throw new KartHatasi('destek', 'Bu tarayıcı USB karta bağlanamıyor. Bilgisayarda Chrome ya da Edge kullan.');
    try { return new UsbYolu(await navigator.serial.requestPort()); }
    catch (h) {
      if (h.name === 'NotFoundError') throw new KartHatasi('vazgecildi', 'Kart seçilmedi.');
      if (/gesture|activation/i.test(h.message)) throw TIKLAMA();
      if (h.name === 'SecurityError') throw new KartHatasi('izin', 'Bu sayfanın USB karta bağlanmasına izin yok. Zip dosyasını bilgisayarına çıkarıp BASLAT.bat ile aç.');
      throw h;
    }
  }
  /** Daha önce izin verilmiş kart takılıysa sormadan bulur. */
  static async hatirla() {
    if (!UsbYolu.var()) return null;
    const kapilar = await navigator.serial.getPorts().catch(() => []);
    return kapilar.length === 1 ? new UsbYolu(kapilar[0]) : null;
  }

  async ac() {
    try { await this.kapi.open({ baudRate: HIZ, bufferSize: 4096 }); }
    catch (h) {
      if (h.name === 'InvalidStateError') throw new KartHatasi('acik', 'Bu kart zaten açık.');
      throw new KartHatasi('mesgul', 'Kart açılamadı. Arduino programı ya da başka bir sekme kullanıyor olabilir; onu kapatıp yeniden dene.');
    }
    this.acik = true;
    this.kapi.addEventListener?.('disconnect', this.#cekildi);
    // Bazı kartlar bu iki hat açılmadan konuşmaz.
    await this.kapi.setSignals?.({ dataTerminalReady: true, requestToSend: true }).catch(() => {});
    this.yazici = this.kapi.writable.getWriter();
    this.okuma = this.#oku();
  }

  #cekildi = () => this.#bitir();

  async #oku() {
    const coz = metinCoz();
    const bolucu = new SatirBolucu((s) => this.satirGelince?.(s));
    while (this.acik && this.kapi.readable) {
      this.okuyucu = this.kapi.readable.getReader();
      try {
        for (;;) {
          const { value, done } = await this.okuyucu.read();
          if (done) break;
          bolucu.ekle(coz.decode(value, { stream: true }));
        }
      } catch (h) {
        // Çerçeve ve taşma hataları geçicidir, okuma sürer; kart çekildiyse readable boş kalır.
        if (!this.kapi.readable) break;
      } finally { try { this.okuyucu.releaseLock(); } catch { /* zaten bırakıldı */ } }
    }
    if (this.acik) this.#bitir();
  }

  async yaz(metin) { await this.yazici.write(new TextEncoder().encode(metin)); }

  #bitir() {
    if (!this.acik) return;
    this.acik = false;
    this.koptu?.();
  }

  async kapat() {
    this.acik = false;
    this.kapi.removeEventListener?.('disconnect', this.#cekildi);
    try { await this.okuyucu?.cancel(); } catch { /* kart çekilmiş olabilir */ }
    try { await this.okuma; } catch { /* aynı */ }
    try { this.yazici?.releaseLock(); } catch { /* aynı */ }
    try { await this.kapi.close(); } catch { /* aynı */ }
  }
}

export class BluetoothYolu {
  ad = 'bluetooth';
  aralik = 40;
  sinir = 60;
  acilis = 1500;

  constructor(aygit) { this.aygit = aygit; }
  static var() { return typeof navigator !== 'undefined' && 'bluetooth' in navigator; }
  static async sec() {
    if (!BluetoothYolu.var()) throw new KartHatasi('destek', 'Bu tarayıcıda Bluetooth bağlantısı yok. Chrome ya da Edge kullan; iPhone ve iPad desteklemiyor.');
    try { return new BluetoothYolu(await navigator.bluetooth.requestDevice({ filters: [{ services: [UART] }] })); }
    catch (h) {
      if (h.name === 'NotFoundError') throw new KartHatasi('vazgecildi', 'Kart seçilmedi. Listede görünmüyorsa bilgisayarın Bluetooth\'u ve kartın AFİ yazılımı açık mı bak.');
      if (/gesture|activation/i.test(h.message)) throw TIKLAMA();
      if (h.name === 'SecurityError') throw new KartHatasi('izin', 'Bu sayfanın Bluetooth kullanmasına izin yok. Zip dosyasını bilgisayarına çıkarıp BASLAT.bat ile aç.');
      throw h;
    }
  }

  async ac() {
    const sunucu = await this.aygit.gatt.connect();
    const servis = await sunucu.getPrimaryService(UART);
    this.yazma = await servis.getCharacteristic(UART_YAZ);
    const bildirim = await servis.getCharacteristic(UART_BILDIR);
    const coz = metinCoz();
    const bolucu = new SatirBolucu((s) => this.satirGelince?.(s));
    this.dinle = (o) => bolucu.ekle(coz.decode(o.target.value, { stream: true }));
    bildirim.addEventListener('characteristicvaluechanged', this.dinle);
    await bildirim.startNotifications();
    this.bildirim = bildirim;
    this.ayril = () => { if (this.acik) { this.acik = false; this.koptu?.(); } };
    this.aygit.addEventListener('gattserverdisconnected', this.ayril);
    this.acik = true;
  }

  async yaz(metin) {
    const veri = new TextEncoder().encode(metin);
    for (let i = 0; i < veri.length; i += 20) {
      const parca = veri.slice(i, i + 20);
      if (this.yazma.writeValueWithoutResponse) await this.yazma.writeValueWithoutResponse(parca);
      else await this.yazma.writeValue(parca);
    }
  }

  async kapat() {
    this.acik = false;
    this.aygit.removeEventListener('gattserverdisconnected', this.ayril);
    this.bildirim?.removeEventListener('characteristicvaluechanged', this.dinle);
    try { this.aygit.gatt.disconnect(); } catch { /* zaten koptu */ }
  }
}

export class WifiYolu {
  ad = 'wifi';
  aralik = 20;
  sinir = 120;
  acilis = 1500;

  constructor(adres) { this.adres = WifiYolu.duzelt(adres); }
  /** "192.168.1.40" -> "ws://192.168.1.40:81/" */
  static duzelt(adres) {
    const a = String(adres || '').trim().replace(/^(https?|wss?):\/\//i, '').replace(/\/+$/, '');
    if (!a) throw new KartHatasi('adres', 'Kartın adresini yaz. Kart açılırken seri ekrana "ip 192.168..." diye yazar.');
    return `ws://${a.includes(':') ? a : `${a}:81`}/`;
  }

  ac() {
    if (typeof location !== 'undefined' && location.protocol === 'https:') {
      throw new KartHatasi('https', 'Güvenli (https) sayfalar Wi-Fi karta bağlanamaz. Stüdyoyu BASLAT.bat ile aç ya da ESP32\'de Bluetooth kullan.');
    }
    return new Promise((tamam, olmadi) => {
      const ws = new WebSocket(this.adres);
      this.ws = ws;
      const sure = setTimeout(() => { ws.close(); olmadi(new KartHatasi('yok', `Kart bulunamadı: ${this.adres.slice(5, -1)}. Kart ve bilgisayar aynı ağda mı?`)); }, 5000);
      const bolucu = new SatirBolucu((s) => this.satirGelince?.(s));
      ws.onopen = () => { clearTimeout(sure); this.acik = true; tamam(); };
      ws.onmessage = (o) => bolucu.ekle(String(o.data));
      ws.onerror = () => { clearTimeout(sure); if (!this.acik) olmadi(new KartHatasi('yok', `Kart bulunamadı: ${this.adres.slice(5, -1)}. Kart ve bilgisayar aynı ağda mı?`)); };
      ws.onclose = () => { if (this.acik) { this.acik = false; this.koptu?.(); } };
    });
  }
  async yaz(metin) { this.ws.send(metin); }
  async kapat() { this.acik = false; try { this.ws?.close(); } catch { /* zaten kapalı */ } }
}

/* ------------------------------------------------------------------ kart */

const sayi = (v, varsayilan = 0) => { const n = Number(v); return Number.isFinite(n) ? n : varsayilan; };
const sinirla = (v, en, cok) => Math.min(cok, Math.max(en, v));

const ESP32_ANALOG = { 0: 36, 3: 39, 4: 32, 5: 33, 6: 34, 7: 35 };
/** "A0" -> Uno'da analog kanal 0, ESP32'de 36 numaralı pin; sayı yazılmışsa olduğu gibi kalır. */
export function analogKanal(pin, tur = 'uno') {
  const m = /^A(\d+)$/i.exec(String(pin).trim());
  if (!m) return Math.round(sayi(pin));
  return tur === 'esp32' ? ESP32_ANALOG[m[1]] ?? Number(m[1]) : Number(m[1]);
}
/** Dijital işlerde "A0" yazılmışsa Uno'daki 14 numaralı pindir. */
export function dijitalPin(pin, tur = 'uno') {
  const m = /^A(\d+)$/i.exec(String(pin).trim());
  if (!m) return Math.round(sayi(pin, -1));
  return (tur === 'mega' ? 54 : tur === 'leonardo' ? 18 : 14) + Number(m[1]);
}

export class Kart {
  /** @param {{guvenlik?: number}} ayar güvenlik süresi: sekme kapanırsa kart kaç ms sonra çıkışları kapatsın */
  constructor(ayar = {}) {
    this.guvenlik = ayar.guvenlik ?? 2500;
    this.durum = 'kapali'; // kapali | baglaniyor | bagli
    this.tur = null; // uno, mega, esp32 ...
    this.yazilim = null; // AFİ yazılımının sürümü; null ise kartta başka bir program var
    this.yol = null;
    this.dinleyenler = new Map();
    this.#sifirla();
  }

  #sifirla() {
    this.bekleyen = new Map(); // aynı pine giden komutların yalnızca sonuncusu yollanır
    this.cikis = new Map(); // pine en son yollanan komut
    this.izlenen = new Map(); // yeniden bağlanınca tekrar istenecek okumalar
    this.dijital = new Map();
    this.analog = new Map();
    this.uzaklik = new Map();
    this.duyulan = new Set(); // bu bağlantıda ilk değeri gelmiş okumalar
    this.hatali = new Set(); // kartın geri çevirdiği pinler
  }

  get bagli() { return this.durum === 'bagli'; }

  /* ---- olaylar: durum, trafik, mesaj, hata, dijital, analog, mesafe */
  dinle(olay, fn) {
    if (!this.dinleyenler.has(olay)) this.dinleyenler.set(olay, new Set());
    this.dinleyenler.get(olay).add(fn);
    return () => this.dinleyenler.get(olay)?.delete(fn);
  }
  #duyur(olay, ...veri) { for (const fn of [...(this.dinleyenler.get(olay) || [])]) fn(...veri); }
  #durumYap(durum) { if (this.durum !== durum) { this.durum = durum; this.#duyur('durum', durum); } }

  /** @param {'usb'|'bluetooth'|'wifi'|object} yol hazır bir yol nesnesi de verilebilir */
  async baglan(yol = 'usb', secenek = {}) {
    if (this.durum !== 'kapali') await this.kes();
    let hedef = yol;
    if (yol === 'usb') hedef = (!secenek.sor && await UsbYolu.hatirla()) || await UsbYolu.sec();
    else if (yol === 'bluetooth') hedef = await BluetoothYolu.sec();
    else if (yol === 'wifi') hedef = new WifiYolu(secenek.adres);
    this.yol = hedef;
    this.tur = null;
    this.yazilim = null;
    this.duyulan.clear();
    this.hatali.clear();
    this.#durumYap('baglaniyor');
    hedef.satirGelince = (s) => { if (this.yol === hedef) this.#satir(s); };
    hedef.koptu = () => { if (this.yol === hedef) this.#koptu(); };
    try { await hedef.ac(); }
    catch (h) { this.yol = null; this.#durumYap('kapali'); throw h; }
    await this.#tanis(hedef);
    if (this.yol !== hedef) throw new KartHatasi('koptu', 'Kart bağlanırken çıkarıldı.');
    this.#durumYap('bagli');
    if (this.yazilim) {
      this.#sirala('H', `H ${this.guvenlik}`);
      for (const [anahtar, satir] of this.izlenen) this.#sirala(anahtar, satir);
      for (const [anahtar, satir] of this.cikis) this.#sirala(anahtar, satir);
    }
    this.nabiz = setInterval(() => this.#nabiz(), 600);
    this.#duyur('baglandi');
    return this;
  }

  /** Kart kendini tanıtana kadar sorar. Yanıt gelmezse kartta başka bir program vardır; mesajlaşma yine çalışır. */
  async #tanis(yol) {
    const bitis = Date.now() + yol.acilis;
    while (!this.yazilim && Date.now() < bitis && this.yol === yol) {
      await this.#yaz('?\n');
      for (let i = 0; i < 6 && !this.yazilim && this.yol === yol; i++) await bekle(50);
    }
  }

  async kes() {
    clearInterval(this.nabiz);
    clearTimeout(this.zamanlayici);
    this.zamanlayici = null;
    const yol = this.yol;
    this.yol = null;
    if (yol) {
      if (this.yazilim) { try { await yol.yaz('X\n'); await bekle(30); } catch { /* kart çekilmiş */ } }
      await yol.kapat();
    }
    this.tur = null;
    this.yazilim = null;
    this.bekleyen.clear();
    this.#durumYap('kapali');
  }

  #koptu() {
    clearInterval(this.nabiz);
    clearTimeout(this.zamanlayici);
    this.zamanlayici = null;
    const yol = this.yol;
    this.yol = null;
    this.bekleyen.clear();
    yol?.kapat().catch(() => {});
    this.tur = null;
    this.yazilim = null;
    this.#durumYap('kapali');
    this.#duyur('koptu');
  }

  /** Hat boşken "buradayım" der. Yolda kaybolmuş olabilecek bir komut varsa onu yineler: önce yanıtı gelmemiş bir okuma, sonra sırayla çıkışlar. */
  #nabiz() {
    if (!this.bagli || !this.yazilim || this.bekleyen.size) return;
    if (Date.now() - (this.sonYazma || 0) > 400) {
      const saglam = ([a]) => !this.hatali.has(a.slice(1)), okuma = [...this.izlenen].filter(saglam).find(([a]) => !this.duyulan.has(a));
      if (okuma) { this.#sirala(...okuma); return; }
      const cikis = [...this.cikis].filter(saglam);
      if (cikis.length) { this.tazelenen = ((this.tazelenen ?? -1) + 1) % cikis.length; this.#sirala('.', cikis[this.tazelenen][1]); return; }
    }
    this.#sirala('.', '.');
  }

  /* ---- gönderme: komutlar kuyruğa girer, aynı pinin eski komutunun yerine yenisi geçer */
  #sirala(anahtar, satir) {
    if (!this.yol || !this.bagli) return;
    this.bekleyen.delete(anahtar);
    this.bekleyen.set(anahtar, satir);
    if (!this.zamanlayici) this.zamanlayici = setTimeout(() => this.#bosalt(), Math.max(0, this.yol.aralik - (Date.now() - (this.sonYazma || 0))));
  }

  async #bosalt() {
    const yol = this.yol;
    if (!yol) { this.zamanlayici = null; return; }
    let paket = '';
    for (const [anahtar, satir] of this.bekleyen) {
      if (paket && paket.length + satir.length + 1 > yol.sinir) break;
      paket += `${satir}\n`;
      this.bekleyen.delete(anahtar);
      if (anahtar !== '.') this.#duyur('trafik', 'giden', satir);
    }
    this.sonYazma = Date.now();
    await this.#yaz(paket);
    this.zamanlayici = this.bekleyen.size && this.yol === yol ? setTimeout(() => this.#bosalt(), yol.aralik) : null;
  }

  async #yaz(metin) {
    try { if (metin) await this.yol?.yaz(metin); }
    catch { /* kart çekildiyse okuma tarafı kopmayı bildirir */ }
  }

  #cikisYaz(pin, satir) {
    const anahtar = `c${pin}`;
    if (this.cikis.get(anahtar) === satir && this.bagli) return; // değer değişmediyse hattı doldurma
    this.cikis.set(anahtar, satir);
    for (const on of ['i', 'u']) this.izlenen.delete(`${on}${pin}`);
    this.#sirala(anahtar, satir);
  }

  #izle(anahtar, satir) {
    if (this.izlenen.get(anahtar) === satir) return;
    this.izlenen.set(anahtar, satir);
    this.#sirala(anahtar, satir);
  }

  /* ---- gelen satırlar */
  #satir(s) {
    if (!s) return;
    const p = s.split(' ');
    const afi = /^AFI (\d+) ([a-z0-9]+)$/.exec(s);
    if (afi) {
      const yeniden = this.bagli && this.yazilim;
      this.yazilim = Number(afi[1]);
      this.tur = afi[2];
      this.#duyur('trafik', 'gelen', s);
      if (yeniden) { // kart kendi kendine yeniden başladı: durumunu geri ver
        this.#sirala('H', `H ${this.guvenlik}`);
        for (const [a, satir] of [...this.izlenen, ...this.cikis]) this.#sirala(a, satir);
      }
      return;
    }
    this.#duyur('trafik', 'gelen', s);
    if (this.yazilim && /^d \d+ [01]$/.test(s)) {
      const pin = Number(p[1]), v = Number(p[2]);
      this.duyulan.add(`i${pin}`);
      const eski = this.dijital.get(pin);
      this.dijital.set(pin, v);
      this.#duyur('dijital', pin, v, eski);
    } else if (this.yazilim && /^a \d+ \d+$/.test(s)) {
      this.duyulan.add(`a${p[1]}`);
      this.analog.set(Number(p[1]), Number(p[2]));
      this.#duyur('analog', Number(p[1]), Number(p[2]));
    } else if (this.yazilim && /^u \d+ -?\d+$/.test(s)) {
      this.duyulan.add(`u${p[1]}`);
      this.uzaklik.set(Number(p[1]), Number(p[2]));
      this.#duyur('mesafe', Number(p[1]), Number(p[2]));
    } else if (this.yazilim && s === 'h') {
      this.cikis.clear();
      this.#duyur('guvenlik');
    } else if (this.yazilim && s.startsWith('! ')) {
      const pin = /^! pin (-?\d+)/.exec(s); if (pin) this.hatali.add(pin[1]);
      this.#duyur('hata', s.slice(2));
    } else {
      this.#duyur('mesaj', s);
    }
  }

  /* ------------------------------------------------------------------ öğrencinin kullandığı işlevler */

  dijitalYaz(pin, acik) { const p = dijitalPin(pin, this.tur); this.#cikisYaz(p, `D ${p} ${acik && acik !== '0' ? 1 : 0}`); }
  /** Açıksa kapatır, kapalıysa açar. */
  tersCevir(pin) { const p = dijitalPin(pin, this.tur); this.dijitalYaz(p, this.cikis.get(`c${p}`) !== `D ${p} 1`); }
  /** @param deger 0-255 */
  pwmYaz(pin, deger) { const p = dijitalPin(pin, this.tur); this.#cikisYaz(p, `P ${p} ${Math.round(sinirla(sayi(deger), 0, 255))}`); }
  /** @param yuzde 0-100 */
  parlaklik(pin, yuzde) { this.pwmYaz(pin, sinirla(sayi(yuzde), 0, 100) * 2.55); }
  /** @param aci 0-180 */
  servoYaz(pin, aci) { const p = dijitalPin(pin, this.tur); this.#cikisYaz(p, `S ${p} ${Math.round(sinirla(sayi(aci, 90), 0, 180))}`); }
  servoBirak(pin) { const p = dijitalPin(pin, this.tur); this.#cikisYaz(p, `S ${p} -1`); }

  /** @param nota "Do", "Re"... ya da frekans (Hz) */
  nota(pin, nota, saniye = 0.3) {
    const p = dijitalPin(pin, this.tur);
    const hz = Math.round(NOTALAR[nota] ?? sayi(nota));
    this.cikis.delete(`c${p}`);
    this.#sirala(`t${p}`, `T ${p} ${hz} ${Math.round(sayi(saniye) * 1000)}`);
  }
  sus(pin) { const p = dijitalPin(pin, this.tur); this.#sirala(`t${p}`, `T ${p} 0 0`); }

  /** İki yönlü motor (L298N, L9110, DRV8833): hız -100 ile 100 arası, 0 durur. */
  motor(ileriPin, geriPin, hiz, hizPin = null) {
    const h = Math.round(sinirla(sayi(hiz), -100, 100));
    const g = Math.abs(h) * 2.55;
    if (hizPin !== null && hizPin !== undefined && hizPin !== '') {
      this.dijitalYaz(ileriPin, h > 0);
      this.dijitalYaz(geriPin, h < 0);
      this.pwmYaz(hizPin, g);
    } else {
      this.pwmYaz(ileriPin, h > 0 ? g : 0);
      this.pwmYaz(geriPin, h < 0 ? g : 0);
    }
  }

  /** İlk çağrıda pini izlemeye alır; sonraki çağrılar son bilinen değeri beklemeden verir. */
  dijitalOku(pin, icDirenc = true) {
    const p = dijitalPin(pin, this.tur);
    this.#izle(`i${p}`, `I ${p} ${icDirenc ? 1 : 0}`);
    return this.dijital.get(p) ?? (icDirenc ? 1 : 0);
  }
  /** Düğme pin ile GND arasındaysa basılıyken doğru olur. */
  basili(pin) { return this.dijitalOku(pin, true) === 0; }
  /** 0-1023 */
  analogOku(pin, aralik = 50) {
    const k = analogKanal(pin, this.tur);
    this.#izle(`a${k}`, `A ${k} ${aralik}`);
    return this.analog.get(k) ?? 0;
  }
  /** Santimetre; yankı yoksa -1 */
  mesafe(tetik, yanki, aralik = 100) {
    const t = dijitalPin(tetik, this.tur), y = dijitalPin(yanki, this.tur);
    this.#izle(`u${t}`, `U ${t} ${y} ${aralik}`);
    return this.uzaklik.get(t) ?? -1;
  }

  /** Kendi Arduino programına yazı yollar; satır sonunu kendisi ekler. */
  mesaj(metin) {
    this.mesajSirasi = (this.mesajSirasi || 0) + 1;
    this.#sirala(`m${this.mesajSirasi}`, String(metin).replace(/[\r\n]+/g, ' ').slice(0, 200));
  }

  /** Bütün çıkışları kapatır, izlemeleri bırakır, dinleyenleri ayırmaz. */
  dur() {
    this.#sifirla();
    this.#sirala('X', 'X');
  }

  /* ---- olay kısayolları */
  baglaninca(fn) { if (this.bagli) queueMicrotask(fn); return this.dinle('baglandi', fn); }
  kopunca(fn) { return this.dinle('koptu', fn); }
  mesajGelince(fn) { return this.dinle('mesaj', fn); }
  /** @param ne 'basilinca' | 'birakilinca' | 'degisince' */
  dugme(pin, ne, fn) {
    const p = () => dijitalPin(pin, this.tur);
    this.dijitalOku(pin, true);
    return this.dinle('dijital', (gelen, v, eski) => {
      if (gelen !== p() || eski === undefined || eski === v) return;
      if (ne === 'degisince' || (ne === 'basilinca') === (v === 0)) fn(v);
    });
  }
  analogDegisince(pin, fn, esik = 8) {
    const k = analogKanal(pin, this.tur);
    let son = null;
    this.analogOku(pin);
    return this.dinle('analog', (gelen, v) => {
      if (gelen !== k || (son !== null && Math.abs(v - son) < esik)) return;
      son = v;
      fn(v);
    });
  }
}
