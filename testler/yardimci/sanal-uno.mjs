// Gerçek kart yazılımını (hex) sanal bir ATmega328P üzerinde çalıştırır.
// Yalnızca testler içindir: servo darbesi, PWM oranı ve ses frekansı mikrosaniye düzeyinde ölçülür.
import {
  CPU, avrInstruction, AVRTimer, timer0Config, timer1Config, timer2Config,
  AVRIOPort, portBConfig, portCConfig, portDConfig, AVRUSART, usart0Config,
  AVRADC, adcConfig, AVRClock, clockConfig,
} from 'avr8js';

const HZ = 16e6;

export function hexCoz(metin, boyut = 0x8000) {
  const program = new Uint8Array(boyut).fill(0xff);
  let ust = 0;
  for (const satir of metin.split(/\r?\n/)) {
    if (satir[0] !== ':') continue;
    const n = parseInt(satir.slice(1, 3), 16);
    const adres = parseInt(satir.slice(3, 7), 16);
    const tur = satir.slice(7, 9);
    if (tur === '00') for (let i = 0; i < n; i++) program[ust + adres + i] = parseInt(satir.slice(9 + i * 2, 11 + i * 2), 16);
    else if (tur === '02') ust = parseInt(satir.slice(9, 13), 16) << 4;
    else if (tur === '04') ust = parseInt(satir.slice(9, 13), 16) << 16;
    else if (tur === '01') break;
  }
  return program;
}

export class SanalUno {
  constructor(hexMetni) {
    this.program = hexCoz(hexMetni);
    this.voltaj = new Array(8).fill(0); // dış dünya: kart yeniden başlasa da kablolardaki gerilim değişmez
    this.disPinler = new Map();
    this.kenarlar = new Map(); // pin -> [{us, v}]
    this.satirlar = [];
    this.gelen = [];
    this.onBayt = null;
    this.mesafeler = []; // {tetik, yanki, cm}
    this.sifirla();
  }

  sifirla() {
    this.cpu = new CPU(new Uint16Array(this.program.buffer), 2048);
    this.saat = new AVRClock(this.cpu, HZ, clockConfig);
    this.zamanlayicilar = [timer0Config, timer1Config, timer2Config].map((c) => new AVRTimer(this.cpu, c));
    this.b = new AVRIOPort(this.cpu, portBConfig);
    this.c = new AVRIOPort(this.cpu, portCConfig);
    this.d = new AVRIOPort(this.cpu, portDConfig);
    this.adc = new AVRADC(this.cpu, adcConfig);
    this.usart = new AVRUSART(this.cpu, usart0Config, HZ);
    // avr8js 0.21.1 kusuru: UCSR0B'ye her yazışta bekleyen "bayt geldi" işaretini siler ve bayt kaybolur.
    // Gerçek yongada bu işaret yalnızca bayt okununca ya da alıcı kapatılınca silinir (ATmega328P veri sayfası, UCSRnA).
    const { UCSRA, UCSRB } = usart0Config, yazB = this.cpu.writeHooks[UCSRB];
    this.cpu.writeHooks[UCSRB] = (v, eski, ...ek) => {
      const bekliyor = this.cpu.data[UCSRA] & 0x80, sonuc = yazB(v, eski, ...ek);
      if (bekliyor && v & 0x10) this.cpu.setInterruptFlag(this.usart.RXC);
      return sonuc;
    };
    let satir = '';
    this.usart.onByteTransmit = (b) => {
      this.onBayt?.(b);
      const h = String.fromCharCode(b);
      if (h === '\n') { this.satirlar.push(satir.replace(/\r$/, '')); satir = ''; } else satir += h;
    };
    for (const [port, ilk] of [[this.b, 8], [this.c, 14], [this.d, 0]]) {
      port.addListener((yeni, eski) => {
        for (let i = 0; i < 8; i++) {
          if (((yeni ^ eski) >> i) & 1) this.#kenar(ilk + i, (yeni >> i) & 1);
        }
      });
    }
    this.voltaj.forEach((v, i) => { this.adc.channelValues[i] = v; });
    for (const [p, v] of this.disPinler) this.girisYap(p, v);
    this.gelen.length = 0;
    this.sonrakiBayt = 0;
    this.olaylar = [];
  }

  #kenar(pin, v) {
    const us = this.us;
    if (!this.kenarlar.has(pin)) this.kenarlar.set(pin, []);
    this.kenarlar.get(pin).push({ us, v });
    const m = this.mesafeler.find((x) => x.tetik === pin);
    if (m && !v) { // tetik darbesi bitti: yankıyı planla
      if (m.cm > 0) {
        this.olaylar.push({ us: us + 450, is: () => this.girisYap(m.yanki, 1) });
        this.olaylar.push({ us: us + 450 + m.cm * 58, is: () => this.girisYap(m.yanki, 0) });
      }
    }
  }

  get us() { return this.cpu.cycles / (HZ / 1e6); }
  get ms() { return this.us / 1000; }

  #port(pin) { return pin < 8 ? [this.d, pin] : pin < 14 ? [this.b, pin - 8] : [this.c, pin - 14]; }

  /** 0 = kapalı, 1 = açık, 2 = giriş, 3 = iç dirençli giriş */
  pinDurumu(pin) { const [p, i] = this.#port(pin); return p.pinState(i); }
  girisYap(pin, v) { this.disPinler.set(pin, v); const [p, i] = this.#port(pin); p.setPin(i, !!v); }
  analogYap(kanal, deger) { this.voltaj[kanal] = (deger / 1023) * 5; this.adc.channelValues[kanal] = this.voltaj[kanal]; }

  yaz(metin) { for (const b of Buffer.from ? Buffer.from(metin, 'latin1') : new TextEncoder().encode(metin)) this.gelen.push(b); }
  baytYaz(baytlar) { for (const b of baytlar) this.gelen.push(b); }

  calistir(ms) {
    const bitis = this.cpu.cycles + ms * (HZ / 1000);
    const baytSuresi = (HZ / 115200) * 10; // gerçek hat hızı: 10 bit
    while (this.cpu.cycles < bitis) {
      avrInstruction(this.cpu);
      this.cpu.tick();
      if (this.gelen.length && this.cpu.cycles >= this.sonrakiBayt && !this.usart.rxBusy && this.usart.rxEnable) {
        this.usart.writeByte(this.gelen.shift());
        this.sonrakiBayt = this.cpu.cycles + baytSuresi;
      }
      if (this.olaylar.length) {
        const us = this.us;
        for (let i = 0; i < this.olaylar.length; i++) {
          if (this.olaylar[i].us <= us) { this.olaylar.splice(i, 1)[0].is(); i--; }
        }
      }
    }
  }

  /** Komutu yollar, süre kadar çalıştırır, bu arada gelen satırları döndürür. */
  komut(satir, ms = 5) {
    const n = this.satirlar.length;
    this.yaz(`${satir}\n`);
    this.calistir(ms);
    return this.satirlar.slice(n);
  }

  /** Pinin son `ms` içindeki darbeleri: açık kalma süreleri ve tekrar aralığı (mikrosaniye). */
  darbeler(pin, ms) {
    this.kenarlar.set(pin, []);
    this.calistir(ms);
    const k = this.kenarlar.get(pin) || [];
    const acik = [], aralik = [];
    let son = null;
    for (const e of k) {
      if (e.v) { if (son !== null) aralik.push(e.us - son); son = e.us; } else if (son !== null) acik.push(e.us - son);
    }
    const ort = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
    return { adet: acik.length, acik: ort(acik), aralik: ort(aralik), acikEnAz: Math.min(...acik), acikEnCok: Math.max(...acik) };
  }
}
