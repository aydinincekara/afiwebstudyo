// Portfolyo sitesindeki örnek işler: dört afiş, bir desen ve bir afişin eskizden duvara yolculuğu.
import { y1, zar, svg, yol, dik, daire, cok, egri } from './temel.js';
import { YAZI } from './yazilar.js';

const harf = (ad, x, y, o, f, ek = '') => yol(YAZI[ad][1], ` transform="translate(${x} ${y}) scale(${o})" fill="${f}"${ek}`);
const DAMLA = 'M0 -58C10 -34 30 -18 30 6A30 30 0 0 1 -30 6C-30 -18 -10 -34 0 -58Z';

/* ---- Dünya Su Günü: S damlıyor, U doluyor */
function suAfisi({ zemin = '#0E5563', kagit = '#F3F7EC', su = '#3CC7DA', derin = '#1690B4' } = {}) {
  const dalga = (y, a) => `M0 ${y}${cok(5, (i) => `q30 ${i % 2 ? a : -a} 60 0t60 0`)}V800H0Z`;
  return `${dik(0, 0, 600, 800, zemin)}${harf('S', 92, 372, 0.865, kagit)}
<clipPath id="u"><path d="${YAZI.U[1]}" transform="translate(93 712) scale(.865)"/></clipPath>${harf('U', 93, 712, 0.865, kagit)}<g clip-path="url(#u)">${yol(dalga(520, 13), ` fill="${su}"`)}${yol(dalga(596, 11), ` fill="${derin}"`)}</g>
<g transform="translate(300 452)">${yol(DAMLA, ` fill="${su}"`)}${yol('M-15 8A15 15 0 0 0 -2 21', ` stroke="${kagit}" stroke-width="5" fill="none" stroke-linecap="round"`)}</g>${harf('suTarih', 93, 766, 0.5, kagit)}${harf('suAlt', 508 - 467.4 * 0.5, 766, 0.5, kagit)}`;
}
/* ---- Kütüphane haftası: kitap sırtlarından bir gece şehri */
function kutuphane() {
  const r = zar(21), R = ['#E9573F', '#F3B63B', '#2FA39A', '#EDE7FA', '#7C61D6', '#F08FB0'], l = []; let x = 34, i = 0;
  while (x < 556) { const w = 40 + r() * 34, h = 210 + r() * 230 - Math.abs(x - 330) * 0.12, f = R[(i * 5 + 2) % 6], koyu = f === '#7C61D6' || f === '#E9573F' || f === '#2FA39A'; const cam = cok(Math.floor((h - 70) / 30), (j) => cok(Math.max(1, Math.floor((w - 16) / 15)), (k) => (r() > 0.42 ? dik(x + 9 + k * 15, 720 - h + 40 + j * 30, 8, 13, koyu ? '#FFE28A' : '#1D1540', koyu ? '' : ' opacity=".75"') : ''))); l.push(`${dik(x, 720 - h, w - 3, h, f)}${dik(x, 720 - h + 14, w - 3, 5, koyu ? '#FFFFFF' : '#1D1540', ' opacity=".55"')}${dik(x, 700, w - 3, 5, koyu ? '#FFFFFF' : '#1D1540', ' opacity=".55"')}${cam}`); if (i === 4) l.push(`<g transform="translate(${y1(x + w / 2)} ${y1(720 - h)})" fill="#1D1540">${yol('M-20 0C-22 -22 -12 -30 -6 -32L-8 -46L0 -40L8 -46L9 -32C16 -26 18 -12 18 0Z')}${yol('M16 -4C34 -2 36 -20 28 -28', ' fill="none" stroke="#1D1540" stroke-width="5" stroke-linecap="round"')}</g>`); x += w; i++; }
  return `${dik(0, 0, 600, 800, '#2A2060')}${daire(462, 150, 58, '#FFE28A')}${daire(440, 138, 50, '#2A2060')}${cok(26, () => daire(r() * 600, r() * 330, 1.4 + r() * 1.4, '#EDE7FA', ' opacity=".8"'))}${harf('kutup1', 40, 118, 0.62, '#FFFFFF')}${harf('kutup2', 40, 172, 0.62, '#FFFFFF')}${l.join('')}${dik(0, 720, 600, 80, '#1D1540')}`;
}
/* ---- Sessiz mod: telefon da uyur */
const sessizMod = () => `${dik(0, 0, 600, 800, '#B9C8FA')}${harf('sessiz', 40, 118, 1.06, '#1B1A3D')}${harf('mod', 40, 192, 1.06, '#1B1A3D')}
${yol('M482 74a58 58 0 1 0 50 88a48 48 0 1 1 -50 -88Z', ' fill="#FFF6CF"')}<g transform="translate(300 470) rotate(-7)">${dik(-170, -150, 340, 190, '#FFFFFF', ' rx="60"')}${yol('M-150 -90C-110 -76 -90 -120 -60 -110M120 -120C130 -90 150 -90 156 -70', ' stroke="#D5DDF7" stroke-width="7" fill="none" stroke-linecap="round"')}
<g transform="translate(0 40)">${dik(-92, -160, 184, 380, '#1B1A3D', ' rx="26"')}${dik(-80, -140, 160, 340, '#2E2C63', ' rx="12"')}<g stroke="#B9C8FA" stroke-width="7" fill="none" stroke-linecap="round">${yol('M-46 -66Q-30 -52 -14 -66M14 -66Q30 -52 46 -66M-9 -34Q0 -28 9 -34')}</g></g></g>
${yol('M-20 520C120 470 200 560 320 520S540 470 620 520V820H-20Z', ' fill="#3048F0"')}${cok(38, (i) => { const x = 26 + (i % 8) * 78 + (Math.floor(i / 8) % 2) * 39, y = 596 + Math.floor(i / 8) * 46; return daire(x, y, 8, '#8FA2FF'); })}${yol('M-20 520C120 470 200 560 320 520S540 470 620 520V562C540 512 440 520 320 562S120 512 -20 562Z', ' fill="#FFFFFF"')}`;
/* ---- Kedi alfabesi: harfler kulak ve kuyruk çıkarır */
function kediAlfabesi() {
  const kulak = (x, y, o, f) => yol('M-24 6L-19 -34L6 -6Z', ` transform="translate(${x} ${y}) scale(${o} 1)" fill="${f}"`), goz = (x, y, f) => `${daire(x - 24, y, 11, f)}${daire(x + 24, y, 11, f)}${dik(x - 26.500, y - 9, 5, 18, '#16130A', ' rx="2.500"')}${dik(x + 21.500, y - 9, 5, 18, '#16130A', ' rx="2.500"')}`;
  const kare = (x, y, f, ic) => `<g transform="translate(${x} ${y})">${dik(0, 0, 300, 400, f)}${ic}</g>`, S = '#16130A';
  return kare(0, 0, '#FFC23D', `${harf('kK', 40, 316, 0.8, S)}${kulak(82, 146, 1.15, S)}${kulak(214, 146, -1.15, S)}${goz(98, 178, '#FFFFFF')}${yol('M250 300C292 296 286 236 262 240', ` fill="none" stroke="${S}" stroke-width="17" stroke-linecap="round"`)}`)
    + kare(300, 0, '#2FA39A', `${harf('kE', 46, 316, 0.8, '#FFF7E8')}${kulak(86, 146, 1.15, '#FFF7E8')}${kulak(208, 146, -1.15, '#FFF7E8')}${goz(148, 168, '#FFC23D')}${yol('M52 268C8 268 14 330 44 330', ' fill="none" stroke="#FFF7E8" stroke-width="17" stroke-linecap="round"')}`)
    + kare(0, 400, '#EFA2C0', `${harf('kD', 44, 316, 0.8, S)}${kulak(84, 146, 1.15, S)}${kulak(186, 146, -1.15, S)}${goz(134, 170, '#FFFFFF')}<g stroke="#FFFFFF" stroke-width="4" stroke-linecap="round">${yol('M60 200h30M62 212l28 -4M176 200h28M176 208l26 4')}</g>`)
    + kare(300, 400, '#E9573F', `${yol('M78 316V166H222V316Z', ' fill="#FFF7E8" opacity="0"')}<svg x="0" y="116" width="300" height="220" viewBox="0 116 300 220" overflow="hidden">${harf('kİ', 71, 316, 0.8, '#FFF7E8')}</svg>${daire(150, 76, 34, '#FFC23D')}<g fill="none" stroke="#B97A10" stroke-width="4" stroke-linecap="round">${yol('M120 68C136 52 164 52 180 70M118 82C140 64 166 74 178 94M136 106C130 88 150 76 172 102M182 88C214 120 232 96 262 118')}</g>`);
}
/* ---- Mahalle deseni: yan yana tekrarlanan evler */
function mahalle() {
  const K = '#22223B', R = [['#F26B4E', '#F6C445'], ['#2B6E6A', '#F7F1E3'], ['#F6C445', '#F26B4E'], ['#F7F1E3', '#2B6E6A']];
  const ev = (x, y, n) => { const [d, c] = R[n % 4], ic = [
    `${dik(28, 62, 38, 48, c)}${dik(84, 62, 38, 48, c)}${dik(28, 84, 38, 4, d)}${dik(84, 84, 38, 4, d)}${dik(44, 62, 4, 48, d)}${dik(100, 62, 4, 48, d)}`,
    `${dik(40, 56, 70, 58, c)}${yol('M58 114C56 92 64 86 70 84L68 72L76 78L84 72L83 84C92 90 94 104 92 114Z', ` fill="${K}"`)}${yol('M92 108C106 108 106 94 100 90', ` stroke="${K}" stroke-width="5" fill="none" stroke-linecap="round"`)}`,
    `${daire(75, 84, 30, c)}${dik(72.500, 54, 5, 60, d)}${dik(45, 81.500, 60, 5, d)}`,
    `${dik(30, 58, 90, 40, c)}${dik(30, 104, 90, 7, K)}${[46, 75, 104].map((a) => `${yol(`M${a} 104C${a - 14} 92 ${a - 10} 78 ${a} 72C${a + 10} 78 ${a + 14} 92 ${a} 104Z`, ' fill="#2B6E6A"')}`).join('')}`,
  ][(n * 3 + (y ? 1 : 0)) % 4]; const cati = n % 2 ? yol('M0 40L75 4L150 40Z', ` fill="${K}"`) : `${dik(0, 26, 150, 14, K)}${yol('M112 26V6M100 12L124 6', ` stroke="${K}" stroke-width="4"`)}`; return `<g transform="translate(${x} ${y})">${dik(0, 0, 150, 150, n % 2 ? '#BFE0DC' : '#FBE3B4')}${dik(0, 38, 150, 112, d)}${cati}${ic}${dik(0, 144, 150, 6, K)}</g>`; };
  return cok(32, (i) => ev((i % 8) * 150, Math.floor(i / 8) * 150, i + Math.floor(i / 8) * 2 + (Math.floor(i / 8) % 2)));
}

export const suGunu = () => svg(600, 800, suAfisi());
export const kutuphaneHaftasi = () => svg(600, 800, kutuphane());
export const sessiz = () => svg(600, 800, sessizMod());
export const kediler = () => svg(600, 800, kediAlfabesi());
export const mahalleDeseni = () => svg(1200, 600, mahalle());

/* ---- Su Günü afişinin yolculuğu */
export const eskiz = () => { const r = zar(3), kalem = (d, w = 3, o = 0.9) => yol(d, ` fill="none" stroke="#3A3A40" stroke-width="${w}" opacity="${o}" stroke-linecap="round" stroke-linejoin="round"`), S = 0.42;
  const kare = (x, y, ic) => `<g transform="translate(${x} ${y})">${kalem('M0 3L252 0L255 336L-3 339Z', 2.4)}${ic}</g>`;
  const har = (ad, x, y) => cok(3, () => `<path d="${YAZI[ad][1]}" transform="translate(${y1(x + r() * 5 - 2.5)} ${y1(y + r() * 5 - 2.5)}) scale(${S})" fill="none" stroke="#3A3A40" stroke-width="${y1(2.6 / S)}" opacity=".55"/>`), tara = (x, y, w, h) => kalem(cok(Math.round(w / 9), (i) => `M${y1(x + i * 9 + r() * 3)} ${y1(y + h)}L${y1(x + i * 9 + 14 + r() * 4)} ${y1(y + r() * 6)}`), 2, 0.5);
  return svg(900, 600, `${dik(0, 0, 900, 600, '#F6F6F2')}${cok(18, (i) => dik(0, 32 + i * 32, 900, 1, '#C9D6E6'))}${kare(36, 60, `${har('S', 26, 160)}${har('U', 26, 318)}<g transform="translate(126 170) scale(.42)">${kalem(DAMLA, 6)}</g>`)}${kare(322, 60, `<g transform="translate(126 170) scale(2.3)">${kalem(DAMLA, 1.3)}${kalem('M-14 8A15 15 0 0 0 -2 21', 1.2)}</g>${tara(76, 190, 92, 50)}`)}${kare(608, 60, `${har('U', 26, 250)}${kalem('M34 160q22 -10 44 0t44 0t44 0t44 0', 2.6)}${tara(40, 176, 160, 62)}`)}${yol('M52 440C120 460 220 452 270 436', ' fill="none" stroke="#E9573F" stroke-width="6" stroke-linecap="round"')}${kalem('M330 446L420 452M340 470L520 474M330 496L460 498M620 446L760 450M620 470L720 474', 3, 0.5)}${yol('M34 40C100 22 210 24 290 46C330 200 326 330 296 412C200 428 96 426 30 408C16 280 18 140 34 40Z', ' fill="none" stroke="#E9573F" stroke-width="4" opacity=".9"')}`); };
export const renkler = () => svg(900, 600, `${dik(0, 0, 900, 600, '#E8EAEC')}${[{ zemin: '#F3F7EC', kagit: '#0E5563', su: '#3CC7DA', derin: '#1690B4' }, { zemin: '#F2B63C', kagit: '#1D1540', su: '#FFFFFF', derin: '#D7ECF2' }, {}].map((c, i) => `<svg x="${36 + i * 284}" y="118" width="260" height="${y1(260 * 4 / 3)}" viewBox="0 0 600 800">${suAfisi(c).replaceAll('id="u"', `id="u${i}"`).replaceAll('url(#u)', `url(#u${i})`)}</svg>`).join('')}${yol('M864 486l-10 26l-16 -14', ' fill="none" stroke="#0E5563" stroke-width="0"')}${dik(604, 492, 260, 8, '#E9573F')}`);
export const duvar = () => svg(1200, 700, `${dik(0, 0, 1200, 700, '#DCE3DF')}${dik(0, 380, 1200, 230, '#BFCBC5')}${dik(0, 376, 1200, 8, '#A9B7B0')}${dik(0, 610, 1200, 90, '#8C7F74')}${dik(0, 600, 1200, 14, '#F2F4F2')}
<g transform="translate(330 60)">${dik(8, 10, 330, 440, '#000000', ' opacity=".16"')}<svg width="330" height="440" viewBox="0 0 600 800">${suAfisi()}</svg>${[[-14, -10, -38], [290, -12, 36], [-16, 420, 34], [292, 424, -36]].map(([x, y, a]) => dik(0, 0, 54, 18, '#F6E9B8', ` opacity=".9" transform="translate(${x} ${y}) rotate(${a} 27 9)"`)).join('')}</g>
<g transform="translate(800 330)">${dik(0, 0, 190, 92, '#F4F6F5', ' rx="16"')}${dik(14, 14, 162, 34, '#C8D3CE', ' rx="12"')}${yol('M112 -4V-34a15 15 0 0 1 30 0v8', ' fill="none" stroke="#8FA09A" stroke-width="11" stroke-linecap="round"')}${dik(66, 92, 58, 180, '#E3E9E6')}${yol(DAMLA, ' fill="#3CC7DA" transform="translate(142 6) scale(.3)"')}</g>
<g transform="translate(150 260)">${daire(0, 0, 38, '#6B4226')}${yol('M-46 44Q0 26 46 44L58 200H-58Z', ' fill="#E9573F"')}${dik(-34, 196, 28, 150, '#2A2060')}${dik(8, 196, 28, 150, '#2A2060')}${yol('M44 62C88 90 118 60 132 16', ' fill="none" stroke="#E9573F" stroke-width="26" stroke-linecap="round"')}${daire(134, 6, 14, '#C98B62')}${daire(4, 4, 30, '#C98B62')}${yol('M-34 6C-36 -36 34 -42 40 0C20 -16 -10 -18 -34 6Z', ' fill="#6B4226"')}</g>`);
export const hepsi = () => ({ suGunu: suGunu(), kutuphaneHaftasi: kutuphaneHaftasi(), sessiz: sessiz(), kediler: kediler(), genis_mahalle: mahalleDeseni(), genis_eskiz: eskiz(), genis_renkler: renkler(), genis_duvar: duvar() });
void egri;
