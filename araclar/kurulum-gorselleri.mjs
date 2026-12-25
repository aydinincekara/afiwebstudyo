// Kurulum sihirbazının resimlerini ve program simgesini üretir: node araclar/kurulum-gorselleri.mjs
// Kukla ve lambalar stüdyonun kendi çiziminden gelir. Çıktı: kurulum/gorsel/ (yalnızca görünüm değişince yeniden çalıştırılır)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { ac } from '../testler/yardimci/tarayici.mjs';

const kok = new URL('..', import.meta.url).pathname, hedef = `${kok}kurulum/gorsel/`;
await mkdir(hedef, { recursive: true });
const t = await ac({ en: 1200, boy: 800 }), s = t.sayfa;

/* ---- stüdyonun kuklası, kolları yukarıda */
await s.click('[data-sablon="poz-led"]'); await t.bekle(900);
const kukla = await s.evaluate(async () => {
  const k = AFI_STUDYO.kukla; k.hedef = null; k.yuz.gulumseme = 80; k.d.sag = [166, -4]; k.d.sol = [166, -4]; await new Promise((r) => setTimeout(r, 200));
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1920; c.height = 1740; x.translate(0, 300); k.ciz(x, 1920, 1440, false, { saydam: true }); return c.toDataURL(); // eller kadrajın üstüne taşar, 300 piksel pay
});
await t.kapat();

const y = await ac({ en: 700, boy: 900 }), p = y.sayfa, font = (await readFile(`${kok}kutuphane/yazitipleri/barlow-600-latin-ext.woff2`)).toString('base64'), font2 = (await readFile(`${kok}kutuphane/yazitipleri/barlow-600-latin.woff2`)).toString('base64');
await p.setContent('<!doctype html><title>görsel</title><body></body>');
await p.evaluate(async ([font, font2]) => {
  for (const f of [new FontFace('B', `url(data:font/woff2;base64,${font2})`, { unicodeRange: 'U+0000-00FF' }), new FontFace('B', `url(data:font/woff2;base64,${font})`, { unicodeRange: 'U+0100-02FF' })]) { await f.load(); document.fonts.add(f); }
  window.BLOK = { ust: new Path2D('M2 0H8L10 4H18L20 0H38A2 2 0 0 1 40 2V16A2 2 0 0 1 38 18H20L18 22H10L8 18H2A2 2 0 0 1 0 16V2A2 2 0 0 1 2 0Z'), alt: new Path2D('M2 21H8L10 25H18L20 21H30A2 2 0 0 1 32 23V37A2 2 0 0 1 30 39H20L18 43H10L8 39H2A2 2 0 0 1 0 37V23A2 2 0 0 1 2 21Z') };
  window.amblem = (c, x, y, boy, mavi = '#4F67FF') => { c.save(); c.translate(x, y); c.scale(boy / 43, boy / 43); c.fillStyle = mavi; c.fill(BLOK.ust); c.fillStyle = '#FFC53D'; c.fill(BLOK.alt); c.restore(); };
  window.tuval = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
  window.b64 = (u) => { let m = ''; for (let i = 0; i < u.length; i += 32768) m += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(m); };
  /** 24 bit BMP (NSIS yalnızca bunu okur) */
  window.bmp = (c) => { const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data, s = (w * 3 + 3) & ~3, u = new Uint8Array(54 + s * h), v = new DataView(u.buffer); u[0] = 66; u[1] = 77; v.setUint32(2, u.length, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, s * h, true); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (j * w + i) * 4, b = 54 + (h - 1 - j) * s + i * 3; u[b] = d[a + 2]; u[b + 1] = d[a + 1]; u[b + 2] = d[a]; } return b64(u); };
}, [font, font2]);

/* ---- yan resim: oda, yanan iki lamba, kukla ve algı hattı. Boylar: sihirbazın Segoe UI 9 ile ekran ölçeği %100, 125, 150 ve 200 iken ayırdığı yer */
const BOYLAR = { 96: [191, 362, 175, 66], 120: [245, 482, 225, 88], 144: [300, 603, 275, 109], 192: [381, 772, 350, 140] };
for (const dpi of [96, 120, 144, 192]) {
  const veri = await p.evaluate(async ([kukla, [W, H]]) => {
    const [c, x] = tuval(W, H), r = new Image(); r.src = kukla; await r.decode(); x.scale(W / 164, H / 314);
    x.fillStyle = '#DDE2FB'; x.fillRect(0, 0, 164, 314); x.fillStyle = '#C6CEF6'; x.fillRect(0, 238, 164, 76);
    for (const [ux, renk] of [[30, '#FFC53D'], [134, '#4F67FF']]) {
      const g = x.createRadialGradient(ux, 62, 4, ux, 62, 58); g.addColorStop(0, `${renk}B0`); g.addColorStop(1, `${renk}00`); x.fillStyle = g; x.fillRect(0, 0, 164, 140);
      x.save(); x.translate(ux - 17, -6); x.scale(34 / 80, 34 / 80); x.strokeStyle = x.fillStyle = '#1B1A3D'; x.lineWidth = 4; x.stroke(new Path2D('M40 0v98')); x.fill(new Path2D('M28 98h24v16H28z')); x.fillStyle = renk; const cam = new Path2D('M40 112c19 0 30 13 30 30 0 13-8 20-13 27-3 4-4 9-4 9H27s-1-5-4-9c-5-7-13-14-13-27 0-17 11-30 30-30z'); x.fill(cam); x.lineWidth = 4; x.stroke(cam); x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D('M32 150l8-12 8 12')); x.restore();
    }
    const kw = 250, olcek = kw / 1920; x.drawImage(r, 82 - kw / 2, 69 - 300 * olcek, kw, 1740 * olcek);
    x.fillStyle = '#1B1A3D'; x.fillRect(0, 262, 164, 52);
    // algı hattı: göz, algı, blok, kart
    const dilim = 41; ['#3048F0', '#4B35C9', '#B4530A', '#0F6B80'].forEach((renk, i) => { x.fillStyle = renk; x.fillRect(i * dilim, 256, dilim, 7); if (i < 3) { x.beginPath(); x.moveTo((i + 1) * dilim, 256.8); x.lineTo((i + 1) * dilim + 3, 257.8); x.lineTo((i + 1) * dilim + 3, 261.2); x.lineTo((i + 1) * dilim, 262.2); x.fill(); } });
    for (let i = 2; i >= 0; i--) { x.fillStyle = ['#3048F0', '#4B35C9', '#B4530A'][i]; x.beginPath(); x.moveTo((i + 1) * dilim - 1, 257); x.lineTo((i + 1) * dilim + 3, 258); x.lineTo((i + 1) * dilim + 3, 261); x.lineTo((i + 1) * dilim - 1, 262); x.fill(); }
    amblem(x, 14, 277, 22); x.fillStyle = '#fff'; x.font = '600 15.500px B'; x.textBaseline = 'alphabetic'; x.fillText('AFİ Web Stüdyo', 42, 293.500);
    return bmp(c);
  }, [kukla, BOYLAR[dpi]]);
  await writeFile(`${hedef}yan-${dpi}.bmp`, Buffer.from(veri, 'base64'));
  await writeFile(`${hedef}baslik-${dpi}.bmp`, Buffer.from(await p.evaluate(([, , w, h]) => { const [c, x] = tuval(w, h); x.scale(w / 150, h / 57); x.fillStyle = '#fff'; x.fillRect(0, 0, 150, 57); amblem(x, 104, 12, 33); return bmp(c); }, BOYLAR[dpi]), 'base64'));
}

/* ---- simge: küçük boylarda yalnız bloklar, büyüklerde koyu kare içinde */
const boylar = [16, 20, 24, 32, 40, 48, 64, 128, 256];
const kareler = await p.evaluate((boylar) => boylar.map((b) => {
  const [c, x] = tuval(b, b);
  if (b < 32) { const h = b * 0.94; amblem(x, (b - h * 40 / 43) / 2, (b - h) / 2, h, '#4F67FF'); }
  else { x.fillStyle = '#1B1A3D'; x.beginPath(); x.roundRect(0, 0, b, b, b * 0.22); x.fill(); const h = b * (b < 64 ? 0.68 : 0.62); amblem(x, (b - h * 40 / 43) / 2 + b * 0.01, (b - h) / 2, h); }
  if (b === 256) return { b, png: c.toDataURL().split(',')[1] };
  const d = x.getImageData(0, 0, b, b).data, maske = Math.ceil(b / 32) * 4, u = new Uint8Array(40 + b * b * 4 + maske * b), v = new DataView(u.buffer); v.setUint32(0, 40, true); v.setInt32(4, b, true); v.setInt32(8, b * 2, true); v.setUint16(12, 1, true); v.setUint16(14, 32, true); v.setUint32(20, b * b * 4, true);
  for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) { const a = (j * b + i) * 4, k = 40 + ((b - 1 - j) * b + i) * 4; u[k] = d[a + 2]; u[k + 1] = d[a + 1]; u[k + 2] = d[a]; u[k + 3] = d[a + 3]; if (d[a + 3] < 128) u[40 + b * b * 4 + (b - 1 - j) * maske + (i >> 3)] |= 128 >> (i & 7); }
  return { b, png: b64(u) };
}), boylar);
const govde = kareler.map((k) => Buffer.from(k.png, 'base64')), bas = Buffer.alloc(6 + 16 * govde.length); bas.writeUInt16LE(1, 2); bas.writeUInt16LE(govde.length, 4);
let yer = bas.length; govde.forEach((g, i) => { const b = kareler[i].b, k = 6 + i * 16; bas[k] = bas[k + 1] = b === 256 ? 0 : b; bas.writeUInt16LE(1, k + 4); bas.writeUInt16LE(32, k + 6); bas.writeUInt32LE(g.length, k + 8); bas.writeUInt32LE(yer, k + 12); yer += g.length; });
await writeFile(`${hedef}simge.ico`, Buffer.concat([bas, ...govde]));
await y.kapat(); console.log('kurulum/gorsel/ hazır');
