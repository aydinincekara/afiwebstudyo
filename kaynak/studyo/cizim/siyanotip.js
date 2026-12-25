// Güneş baskısı (siyanotip) çizimleri: ışığa duyarlı mavi kâğıdın üstüne bırakılmış eşyaların beyaz izleri.
import { y1, zar, svg, yol, dik, daire, cok, nokta, yaprak } from './temel.js';

const IZ = '#EAF3FC', SOLUK = '#A9C8EA';
/** Fırçayla sürülmüş mavi alan: kenarları fırça izli. */
function kagit(w, h, tohum, pay = 26) {
  const r = zar(tohum), l = [], n = Math.round(h / 9);
  for (let x = pay; x <= w - pay; x += w / 34) l.push([x, pay * 0.7 + r() * 9 + (r() > 0.82 ? 8 : 0)]);
  for (let i = 0; i <= n; i++) l.push([w - pay * 0.55 - r() * 15 - (r() > 0.7 ? r() * 24 : 0), pay + (i / n) * (h - 2 * pay)]);
  for (let x = w - pay; x >= pay; x -= w / 34) l.push([x, h - pay * 0.7 - r() * 9 - (r() > 0.82 ? 8 : 0)]);
  for (let i = n; i >= 0; i--) l.push([pay * 0.55 + r() * 15 + (r() > 0.7 ? r() * 24 : 0), pay + (i / n) * (h - 2 * pay)]);
  const serit = cok(9, (i) => { const y = pay + ((i + r()) / 9) * (h - 2 * pay), a = r() * 14 - 7; return yol(`M${pay} ${y1(y)}Q${y1(w / 2)} ${y1(y + a)} ${w - pay} ${y1(y + a / 2)}`, ` stroke="${i % 2 ? '#2B66AE' : '#0A2A5A'}" stroke-width="${y1(h / 22 + r() * h / 18)}" opacity="${y1(0.16 + r() * 0.2)}"`); });
  return `<defs><linearGradient id="m" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#1B559B"/><stop offset="1" stop-color="#0C3169"/></linearGradient><clipPath id="k"><path d="M${nokta(l)}Z"/></clipPath><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${y1(Math.min(w, h) / 130)}"/></filter></defs>
<g clip-path="url(#k)" fill="none" stroke-linecap="round">${dik(0, 0, w, h, 'url(#m)')}${serit}</g>`;
}
/** Eşya kâğıda değdiği yerde net, kalktığı yerde bulanık iz bırakır. */
let sira = 0;
const iz = (ic, donusum) => { const id = `e${++sira}`; return `<g transform="${donusum}"><use href="#${id}" filter="url(#b)" opacity=".55"/><g id="${id}">${ic}</g></g>`; };

/* ---- eşyalar: hepsi (0,0) çevresinde, yaklaşık 200 birim boyunda */
/** Eğrelti: küçük yapraklardan oluşan bir tüy, sapın iki yanında küçülerek tekrarlanır. */
const EGRELTI_TUY = `<defs><g id="t">${cok(12, (i) => { const t = (i + 0.6) / 12, b = 10.5 * (1 - t * 0.72) * Math.min(1, 0.62 + t * 3); return [1, -1].map((s) => yol(yaprak(b, 2.9), ` transform="translate(${y1(t * 80)} 0) rotate(${s * 58})"`)).join(''); })}${yol('M0 0L84 0', ` stroke="${IZ}" stroke-width="1.3"`)}</g></defs>`;
export const egrelti = (n = 24) => { const yer = (t) => [310 * t, -70 * Math.sin(t * 1.9)], en = (t) => (t < 0.22 ? 0.7 + t * 1.36 : 1 - ((t - 0.22) / 0.78) ** 1.3);
  return `${EGRELTI_TUY}<g fill="${IZ}">${cok(n, (i) => { const t = (i + 0.7) / n, [x, y] = yer(t), [x2, y2] = yer(t + 0.01), a = Math.atan2(y2 - y, x2 - x) * 57.3; return [1, -1].map((s) => `<use href="#t" transform="translate(${y1(x)} ${y1(y)}) rotate(${y1(a + s * (76 - t * 30))}) scale(${Math.max(0.05, Math.round(en(t) * 100) / 100)})"/>`).join(''); })}${yol(`M-70 6L${nokta(Array.from({ length: 21 }, (_, i) => yer(i / 20)))}`, ` fill="none" stroke="${IZ}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`)}</g>`; };
export const ginkgo = () => { const l = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = (-158 + 136 * t) * Math.PI / 180, r = 92 + 5 * Math.sin(t * 34) - (Math.abs(t - 0.5) < 0.05 ? 34 : 0); l.push([Math.cos(a) * r, Math.sin(a) * r]); } return `${yol(`M0 0C-26 -8 -60 -22 ${nokta(l)}C60 -22 26 -8 0 0Z`, ` fill="${IZ}"`)}<g stroke="#5C93CF" stroke-width="1" opacity=".65">${cok(15, (i) => { const a = (-152 + 124 * i / 14) * Math.PI / 180; return Math.abs(i - 7) < 1 ? '' : yol(`M${y1(Math.cos(a) * 16)} ${y1(Math.sin(a) * 16)}L${y1(Math.cos(a) * 82)} ${y1(Math.sin(a) * 82)}`); })}</g>${yol('M0 0C4 26 -4 56 12 88', ` fill="none" stroke="${IZ}" stroke-width="4.500" stroke-linecap="round"`)}`; };
export const tuy = () => { const r = zar(9), ust = [], alt = []; for (let i = 0; i <= 30; i++) { const t = i / 30, g = 30 * Math.sin(Math.PI * t ** 0.72) ** 0.75; ust.push([-110 + 220 * t + (i % 7 === 5 ? 6 : 0), -g + (i % 7 === 5 ? 11 : r() * 2)]); alt.unshift([-110 + 220 * t + (i % 8 === 3 ? 6 : 0), g * 0.78 - (i % 8 === 3 ? 9 : r() * 2)]); } return `${yol(`M${nokta([...ust, ...alt])}Z`, ` fill="${SOLUK}" opacity=".85"`)}<g stroke="${IZ}" stroke-width="1.500" fill="none">${cok(34, (i) => { const x = -100 + i * 6, g = 28 * Math.sin(Math.PI * ((x + 110) / 220) ** 0.72) ** 0.75; return yol(`M${x} 0L${y1(x + 13)} ${y1(-g)}M${x} 0L${y1(x + 12)} ${y1(g * 0.76)}`); })}</g>${yol('M-168 7C-120 2 40 -3 112 0', ` fill="none" stroke="${IZ}" stroke-width="4" stroke-linecap="round"`)}`; };
export const papatya = (n = 15) => `${yol('M0 40C8 110 -10 150 4 206', ` stroke="${IZ}" stroke-width="5" fill="none" stroke-linecap="round"`)}<g fill="${IZ}">${cok(n, (i) => yol(yaprak(74, 11, 0.22), ` transform="rotate(${y1(i * 360 / n)}) translate(17 0)" opacity="${i % 3 ? 1 : 0.8}"`))}${daire(0, 0, 20, SOLUK)}${cok(18, (i) => daire(Math.cos(i * 2.4) * Math.sqrt(i) * 4.1, Math.sin(i * 2.4) * Math.sqrt(i) * 4.1, 1.7, '#fff'))}</g>`;
export const dal = (n = 9) => `<g fill="${IZ}">${cok(n, (i) => { const t = (i + 1) / (n + 0.4), x = -120 + 240 * t, s = i % 2 ? 1 : -1; return yol(yaprak(62 - 22 * t, 14 - 4 * t, 0.36), ` transform="translate(${y1(x)} ${y1(10 * Math.sin(t * 5))}) rotate(${y1(s * (50 - 16 * t))})" opacity="${i % 3 === 1 ? 0.78 : 1}"`); })}${yol(yaprak(40, 8), ' transform="translate(112 -8) rotate(-8)"')}${yol('M-140 -4C-70 18 10 -14 116 -8', ` fill="none" stroke="${IZ}" stroke-width="4" stroke-linecap="round"`)}</g>`;
export const anahtar = () => `<g fill="none" stroke="${IZ}" stroke-width="13"><circle cx="-78" cy="0" r="30"/><circle cx="-78" cy="0" r="7" fill="${IZ}" stroke="none"/>${yol('M-48 0H104M70 0V34M92 0V26')}</g>${dik(-42, -13, 9, 26, IZ)}${dik(-28, -11, 6, 22, IZ)}`;
export const makas = () => `<g fill="${IZ}">${[1, -1].map((s) => `<g transform="scale(1 ${s}) rotate(13)">${yol('M-6 -7L112 -3Q120 0 110 4L-6 7Z')}${yol('M-6 0C-34 -6 -50 -10 -62 -22', ` fill="none" stroke="${IZ}" stroke-width="12"`)}<ellipse cx="-88" cy="-34" rx="33" ry="21" transform="rotate(24 -88 -34)" fill="none" stroke="${IZ}" stroke-width="11"/></g>`).join('')}</g>${daire(0, 0, 5, '#1B559B')}`;
export const dantel = () => `<g fill="none" stroke="${IZ}">${[92, 74, 40, 20].map((r, i) => `<circle r="${r}" stroke-width="${[2, 5, 3, 6][i]}"/>`).join('')}${cok(16, (i) => `<g transform="rotate(${i * 22.5})">${yol('M0 -40C-13 -50 -13 -64 0 -74C13 -64 13 -50 0 -40', ' stroke-width="3"')}<circle cy="-92" r="13" stroke-width="4"/><circle cy="-92" r="4" fill="${IZ}" stroke="none"/><circle cy="-57" r="3.500" fill="${IZ}" stroke="none"/></g>`)}${cok(8, (i) => yol(yaprak(18, 4), ` transform="rotate(${i * 45}) translate(21 0)" fill="${IZ}" stroke="none"`))}</g>`;
export const cetvel = () => `${dik(-140, -22, 280, 44, SOLUK, ' opacity=".34" rx="4"')}<g stroke="${IZ}" stroke-width="2">${cok(51, (i) => yol(`M${-125 + i * 5} -22v${i % 10 ? (i % 5 ? 9 : 14) : 21}`))}</g>${daire(126, 6, 6, '#1B559B', ` stroke="${IZ}" stroke-width="2"`)}`;

const ESERLER = {
  egrelti: [51, () => iz(egrelti(), 'translate(150 560) rotate(-52) scale(1.5)')],
  ginkgo: [62, () => iz(ginkgo(), 'translate(330 250) rotate(28) scale(1.5)') + iz(ginkgo(), 'translate(190 470) rotate(-40) scale(1.15)') + iz(ginkgo(), 'translate(400 520) rotate(160) scale(.8)')],
  dantel: [73, () => iz(dantel(), 'translate(262 318) scale(2.05)')],
  makas: [84, () => iz(makas(), 'translate(250 330) rotate(-58) scale(1.9)') + iz(dal(7), 'translate(388 330) rotate(-84) scale(1.25)')],
  tuy: [95, () => iz(tuy(), 'translate(270 330) rotate(-66) scale(1.75)') + iz(anahtar(), 'translate(150 160) rotate(-20) scale(.95)')],
  papatya: [16, () => iz(papatya(), 'translate(210 250) rotate(-12) scale(1.45)') + iz(papatya(13), 'translate(378 410) rotate(14) scale(1)') + iz(cetvel(), 'translate(186 578) rotate(-7) scale(.95)')],
};
export const ESER_ADLARI = Object.keys(ESERLER);
/** Tek bir baskı: dikey kâğıt, 520 × 660. */
export const baski = (ad) => svg(520, 660, dik(0, 0, 520, 660, '#F4F8FC') + kagit(520, 660, ESERLER[ad][0]) + ESERLER[ad][1]());
/** Sergi kapağı: geniş kâğıt, sağda eğrelti ve yapraklar; sol taraf yazıya kalır. */
export const kapak = () => svg(1600, 900, `<defs><linearGradient id="z" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#1E5BA4"/><stop offset=".55" stop-color="#134583"/><stop offset="1" stop-color="#0A2A5A"/></linearGradient><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs>${dik(0, 0, 1600, 900, 'url(#z)')}
<g fill="none" stroke-linecap="round">${(() => { const r = zar(5); return cok(14, (i) => { const y = (i + r()) * 66; return yol(`M-20 ${y1(y)}Q800 ${y1(y + r() * 60 - 30)} 1620 ${y1(y + r() * 40 - 20)}`, ` stroke="${i % 2 ? '#3672BB' : '#08234C'}" stroke-width="${y1(30 + r() * 50)}" opacity="${y1((0.1 + r() * 0.14) * 10) / 10}"`); }); })()}</g>
${iz(egrelti(26), 'translate(880 930) rotate(-44) scale(2.95)')}${iz(ginkgo(), 'translate(1420 250) rotate(24) scale(1.7)')}${iz(ginkgo(), 'translate(1010 215) rotate(-34) scale(1.05)')}${iz(papatya(17), 'translate(1450 660) rotate(-16) scale(1.55)')}${iz(tuy(), 'translate(720 180) rotate(-14) scale(1.05)')}${iz(anahtar(), 'translate(1185 800) rotate(-12) scale(1.05)')}`, ' preserveAspectRatio="xMaxYMid slice"');
