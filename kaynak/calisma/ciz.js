// Çizim yüzeyi: tuvale ya da kamera görüntüsünün üstüne çizer.
// Bütün yerler yüzdedir: x 0 sol, 100 sağ; y 0 üst, 100 alt. Kameradan gelen noktalarla aynı ölçü.
import { yerlestir } from './iskelet.js';

const yuzeyler = new WeakMap();

export class Yuzey {
  constructor(tuval, oranAl = null) {
    this.tuval = tuval;
    this.ctx = tuval.getContext('2d');
    this.oranAl = oranAl;
    this.kalemUcu = null;
  }
  get en() { return this.tuval.width; }
  get boy() { return this.tuval.height; }
  #yer(x, y) {
    const oran = this.oranAl?.();
    const p = { x: Number(x) / 100, y: Number(y) / 100 };
    return oran ? yerlestir(this.en, this.boy, oran)(p) : [p.x * this.en, p.y * this.boy];
  }
  #boy(v) { return (Math.max(0, Number(v)) / 100) * this.boy; }

  temizle(renk) {
    this.ctx.clearRect(0, 0, this.en, this.boy);
    if (renk) { this.ctx.fillStyle = renk; this.ctx.fillRect(0, 0, this.en, this.boy); }
    this.kalemUcu = null;
  }
  daire(x, y, yaricap = 5, renk = '#3048F0') {
    this.ctx.beginPath(); this.ctx.arc(...this.#yer(x, y), this.#boy(yaricap), 0, Math.PI * 2);
    this.ctx.fillStyle = renk; this.ctx.fill();
  }
  dikdortgen(x, y, en = 20, boy = 10, renk = '#3048F0') {
    const [a, b] = this.#yer(x, y), [c, d] = this.#yer(Number(x) + Number(en), Number(y) + Number(boy));
    this.ctx.fillStyle = renk; this.ctx.fillRect(a, b, c - a, d - b);
  }
  cizgi(x1, y1, x2, y2, renk = '#3048F0', kalinlik = 1) {
    const c = this.ctx;
    c.beginPath(); c.moveTo(...this.#yer(x1, y1)); c.lineTo(...this.#yer(x2, y2));
    c.lineCap = 'round'; c.strokeStyle = renk; c.lineWidth = Math.max(1, this.#boy(kalinlik)); c.stroke();
  }
  /** Kalemi (x, y) noktasına götürür; önceki noktadan buraya iz bırakır. */
  kalem(x, y, renk = '#3048F0', kalinlik = 1.5) {
    if (this.kalemUcu) this.cizgi(...this.kalemUcu, x, y, renk, kalinlik);
    this.kalemUcu = [Number(x), Number(y)];
  }
  kalemKaldir() { this.kalemUcu = null; }
  yazi(metin, x, y, boyut = 8, renk = '#1B1A3D') {
    const c = this.ctx;
    c.font = `600 ${this.#boy(boyut)}px "Segoe UI", system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = renk;
    c.fillText(String(metin), ...this.#yer(x, y));
  }
  simge(simge, x, y, boyut = 15, aci = 0) {
    const c = this.ctx;
    c.save();
    c.translate(...this.#yer(x, y));
    if (aci) c.rotate((aci * Math.PI) / 180);
    c.font = `${this.#boy(boyut)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1B1A3D';
    c.fillText(String(simge), 0, 0);
    c.restore();
  }
  resim(kaynak, x, y, en = 20) {
    const r = typeof kaynak === 'string' ? document.getElementById(kaynak) : kaynak;
    const w0 = r?.naturalWidth || r?.width, h0 = r?.naturalHeight || r?.height;
    if (!w0 || !h0) return;
    const [mx, my] = this.#yer(x, y);
    const w = (Number(en) / 100) * this.en, h = (w * h0) / w0;
    this.ctx.drawImage(r, mx - w / 2, my - h / 2, w, h);
  }
}

/** Tuval, <afi-kamera> ya da bunların adı verilebilir. */
export function yuzeyAl(hedef) {
  const e = typeof hedef === 'string' ? document.getElementById(hedef) : hedef;
  if (!e) throw new Error(`"${hedef}" adında bir çizim yüzeyi yok.`);
  if (e.cizimYuzeyi) return e.cizimYuzeyi;
  if (!(e instanceof HTMLCanvasElement)) throw new Error(`"${e.id}" bir çizim yüzeyi değil. Sayfaya "Çizim tuvali" ya da "Kamera" ekle.`);
  if (!yuzeyler.has(e)) yuzeyler.set(e, new Yuzey(e));
  return yuzeyler.get(e);
}
