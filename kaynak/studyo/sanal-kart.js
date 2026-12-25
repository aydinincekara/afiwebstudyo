// Sanal kart: gerçek kart yazılımının tarayıcıdaki eşi. Aynı satırları anlar, aynı yanıtları verir.
// Kartı olmayan öğrenci projesini bununla dener; öğretmen tahtada gösterir.
import { dijitalPin, analogKanal } from '../calisma/kart.js';

const LED = { tur: 'led', parlaklik: 0, pwm: false }, PWM = { ...LED, pwm: true }, SERVO = { tur: 'servo', aci: 90, acik: false }, BUZZER = { tur: 'buzzer', frekans: 0, bitis: 0, sure: 0 }, DUGME = { tur: 'dugme', basili: false, icDirenc: true };
const PARCASI = { dijitalYaz: LED, tersCevir: LED, parlaklik: PWM, pwmYaz: PWM, motor: PWM, servoYaz: SERVO, servoBirak: SERVO, nota: BUZZER, sus: BUZZER, basili: DUGME, dugme: DUGME, dijitalOku: DUGME, analogOku: { tur: 'analog', deger: 512 }, analogDegisince: { tur: 'analog', deger: 512 }, mesafe: { tur: 'mesafe', cm: 40 } };
/** Programda pin numarasıyla geçen parçalar: komut gelmeden önce de ekranda, kapalı hâlleriyle görünürler. */
export function programdakiParcalar(kod, tur = 'uno') {
  const l = new Map(), ekle = (anahtar, pin, a) => { if (!l.has(anahtar)) l.set(anahtar, { ...a, anahtar, pin }); };
  for (const [, is, p, q] of kod.replace(/\/\*[\s\S]*?\*\/|(?<![:"'])\/\/[^\n]*/g, '').matchAll(/\bafi\.kart\.(\w+)\(\s*["']?(A?\d+)["']?\s*(?:,\s*["']?(A?\d+)["']?)?/g)) {
    const a = Object.hasOwn(PARCASI, is) && PARCASI[is]; if (!a) continue;
    if (a.tur === 'analog') { const c = analogKanal(p, tur); ekle(`a${c}`, c, a); continue; }
    const pin = dijitalPin(p, tur), ikinci = q === undefined ? null : dijitalPin(q, tur);
    if (a.tur === 'mesafe') ekle(`u${pin}`, pin, { ...a, yanki: ikinci });
    else for (const x of is === 'motor' ? [pin, ikinci] : [pin]) if (x >= 2 && x <= 39) ekle(`p${x}`, x, a);
  }
  return [...l.values()];
}

export class SanalKart {
  ad = 'sanal';
  aralik = 20;
  sinir = 200;
  acilis = 400;

  constructor(degisti) {
    this.degisti = degisti;
    this.aygitlar = new Map(); // ekranda görünen parçalar: "D13", "S9", "A0"...
    this.hatira = new Map(); // potansiyometre ve uzaklık, program yeniden başlasa da bırakıldığı yerde kalır
    this.acik = false;
    this.#bosalt();
  }

  #bosalt() { this.cikis = new Map(); this.giris = new Map(); this.analog = new Map(); this.mesafe = new Map(); this.guvenlik = 0; }

  async ac() {
    this.acik = true;
    this.#bosalt();
    this.sonSatir = performance.now();
    this.zamanlayici = setInterval(() => this.#don(), 20);
    queueMicrotask(() => this.#yolla('AFI 1 sanal'));
  }
  async kapat() { this.acik = false; clearInterval(this.zamanlayici); this.#kapatCikislar(); this.#haber(); }
  async yaz(metin) { for (const s of metin.split('\n')) if (s !== '') this.#satir(s); }

  #yolla(s) { if (this.acik) this.satirGelince?.(s); }
  #haber() { this.degisti?.(this); }
  /** Pini kullanan parçayı ekranda gösterir; aynı pinde önce başka bir parça varsa onun yerine geçer. */
  #aygit(anahtar, tur, pin, deger) {
    const eski = this.aygitlar.get(anahtar);
    if (eski && eski.tur === tur) Object.assign(eski, deger, { hazir: false });
    else this.aygitlar.set(anahtar, { anahtar, tur, pin, ...deger });
    this.#haber();
  }

  #uygun(pin) { return Number.isInteger(pin) && pin >= 2 && pin <= 39; }
  #kapatCikislar() {
    for (const a of this.aygitlar.values()) {
      if (a.tur === 'led') a.parlaklik = 0;
      else if (a.tur === 'servo') a.acik = false;
      else if (a.tur === 'buzzer') a.frekans = 0;
    }
    this.cikis.clear();
  }

  #satir(s) {
    this.sonSatir = performance.now();
    this.uyudu = false;
    if (s === '.') return;
    if (s === '?') { this.#yolla('AFI 1 sanal'); return; }
    const n = s.slice(1).trim().split(/\s+/).map(Number), [p, v, u] = n;
    const hata = (m, pin = p) => this.#yolla(`! pin ${pin}: ${m}`);
    switch (s[0]) {
      case 'D': case 'P': {
        if (!(n.length >= 2)) return;
        if (!this.#uygun(p)) { hata('bu pin kullanilamaz'); return; }
        const d = s[0] === 'D' ? (v ? 255 : 0) : Math.max(0, Math.min(255, v));
        this.giris.delete(p); this.cikis.set(p, d);
        this.#aygit(`p${p}`, 'led', p, { parlaklik: d / 255, pwm: s[0] === 'P' });
        break;
      }
      case 'S':
        if (!(n.length >= 2)) return;
        if (!this.#uygun(p)) { hata('bu pin kullanilamaz'); return; }
        this.giris.delete(p);
        if (v < 0) this.#aygit(`p${p}`, 'servo', p, { acik: false });
        else this.#aygit(`p${p}`, 'servo', p, { aci: Math.min(180, v), acik: true });
        break;
      case 'T':
        if (!(n.length >= 2)) return;
        if (!this.#uygun(p)) { hata('bu pin kullanilamaz'); return; }
        this.giris.delete(p);
        this.#aygit(`p${p}`, 'buzzer', p, { frekans: Math.max(0, v), bitis: v > 0 && u > 0 ? performance.now() + u : 0, sure: u || 0 });
        break;
      case 'I': {
        if (!this.#uygun(p)) { hata('bu pin kullanilamaz'); return; }
        const icDirenc = n.length < 2 || !!v, g = this.giris.get(p) || { v: icDirenc ? 1 : 0 };
        g.icDirenc = icDirenc; this.giris.set(p, g);
        this.#aygit(`p${p}`, 'dugme', p, { basili: icDirenc ? g.v === 0 : g.v === 1, icDirenc });
        this.#yolla(`d ${p} ${g.v}`);
        break;
      }
      case 'A':
        if (!(n.length >= 2)) return;
        if (v <= 0) { this.analog.delete(p); return; }
        if (!this.analog.has(p)) this.analog.set(p, { v: this.hatira.get(`a${p}`) ?? 512, son: -100, okundu: 0, yollandi: 0 });
        this.analog.get(p).aralik = Math.max(20, Math.min(5000, v));
        this.#aygit(`a${p}`, 'analog', p, { deger: this.analog.get(p).v });
        break;
      case 'U':
        if (!(n.length >= 3)) return;
        if (u <= 0) { this.mesafe.delete(p); return; }
        if (!this.mesafe.has(p)) this.mesafe.set(p, { cm: this.hatira.get(`u${p}`) ?? 40, son: -2, okundu: 0 });
        Object.assign(this.mesafe.get(p), { yanki: v, aralik: Math.max(60, Math.min(5000, u)) });
        this.#aygit(`u${p}`, 'mesafe', p, { yanki: v, cm: this.mesafe.get(p).cm });
        break;
      case 'H': this.guvenlik = p || 0; break;
      case 'X': this.#kapatCikislar(); this.giris.clear(); this.analog.clear(); this.mesafe.clear(); this.#haber(); break;
      default: this.#yolla('! bilinmeyen komut');
    }
  }

  #don() {
    const t = performance.now();
    for (const [k, a] of this.analog) {
      if (t - a.okundu < a.aralik) continue;
      a.okundu = t;
      if (Math.abs(a.v - a.son) < 3 && t - a.yollandi < 1000) continue;
      a.son = a.v; a.yollandi = t; this.#yolla(`a ${k} ${a.v}`);
    }
    for (const [k, m] of this.mesafe) {
      if (t - m.okundu < m.aralik) continue;
      m.okundu = t;
      if (m.cm !== m.son) { m.son = m.cm; this.#yolla(`u ${k} ${m.cm}`); }
    }
    let sustu = false;
    for (const a of this.aygitlar.values()) if (a.tur === 'buzzer' && a.frekans && a.bitis && t > a.bitis) { a.frekans = 0; sustu = true; }
    if (sustu) this.#haber();
    if (this.guvenlik && !this.uyudu && t - this.sonSatir > this.guvenlik) { this.uyudu = true; this.#kapatCikislar(); this.#haber(); this.#yolla('h'); }
  }

  /* ---- ekrandaki parçaların oynatılması */
  dugmeBas(pin, basili) {
    const g = this.giris.get(pin);
    if (!g) return;
    const v = basili === g.icDirenc ? 0 : 1;
    if (v === g.v) return;
    g.v = v;
    this.#aygit(`p${pin}`, 'dugme', pin, { basili });
    this.#yolla(`d ${pin} ${v}`);
  }
  analogYap(kanal, v) { const a = this.analog.get(kanal); if (a) { a.v = Math.round(v); this.hatira.set(`a${kanal}`, a.v); this.#aygit(`a${kanal}`, 'analog', kanal, { deger: a.v }); } }
  mesafeYap(tetik, cm) { const m = this.mesafe.get(tetik); if (m) { m.cm = Math.round(cm); this.hatira.set(`u${tetik}`, m.cm); this.#aygit(`u${tetik}`, 'mesafe', tetik, { cm: m.cm }); } }
  /** Programdaki parçaları dizer. Komut almış olanlara dokunmaz; bastan: yeni çalıştırma, hepsi kapalı başlar. */
  hazirla(parcalar, bastan = false) {
    if (bastan) this.aygitlar.clear();
    const yeni = new Map(parcalar.map((a) => [a.anahtar, a]));
    for (const [k, a] of this.aygitlar) if (a.hazir && yeni.get(k)?.tur !== a.tur) this.aygitlar.delete(k);
    for (const [k, a] of yeni) if (!this.aygitlar.has(k)) this.aygitlar.set(k, { ...a, ...(a.tur === 'analog' ? { deger: this.hatira.get(k) ?? a.deger } : a.tur === 'mesafe' ? { cm: this.hatira.get(k) ?? a.cm } : {}), hazir: true });
    this.#haber();
  }
}
