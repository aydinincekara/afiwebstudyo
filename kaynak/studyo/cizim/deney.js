// Deney defteri çizimi: üç huni, üç toprak, üç bardak. Çizgiler elle çizilmiş gibi hafifçe titrer.
import { y1, zar, svg, yol, dik, daire, cok, egri } from './temel.js';
import { YAZI } from './yazilar.js';

const K = '#2B2B33';
const r = zar(41), tit = (n = 3) => (r() - 0.5) * 2 * n;
/** Noktalar arasını titrek bir kalemle iki kez geçer. */
const kalem = (l, w = 4, f = 'none', renk = K) => { const d = (n) => egri(l.flatMap(([x, y], i) => { const s = l[i + 1]; return s ? [[x + tit(n), y + tit(n)], [(x + s[0]) / 2 + tit(n), (y + s[1]) / 2 + tit(n)]] : [[x + tit(n), y + tit(n)]]; })); return `${f !== 'none' ? yol(`M${l.map((p) => p.map(y1).join(' ')).join('L')}Z`, ` fill="${f}"`) : ''}${yol(d(1.6), ` fill="none" stroke="${renk}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`)}${yol(d(2.6), ` fill="none" stroke="${renk}" stroke-width="${y1(w * 0.45)}" opacity=".6" stroke-linecap="round"`)}`; };
const TOPRAK = {
  kum: ['#E9C877', () => cok(70, () => { const y = r() * 120, g = 118 - y * 0.62; return daire(tit(g), 44 + y, 1.6 + r() * 1.6, r() > 0.5 ? '#B98F35' : '#FFF0C2'); })],
  bahce: ['#8A5A3B', () => cok(38, () => { const y = r() * 116, g = 114 - y * 0.62; return r() > 0.35 ? daire(tit(g), 48 + y, 2 + r() * 5, r() > 0.5 ? '#5B3822' : '#B98762') : yol(`M${y1(tit(g))} ${y1(46 + y)}q${y1(tit(12))} ${y1(8 + r() * 6)} ${y1(tit(18))} ${y1(14 + r() * 5)}`, ' stroke="#E6CDB0" stroke-width="2.500" fill="none" stroke-linecap="round"'); })],
  kil: ['#C4603C', () => cok(7, (i) => yol(`M${y1(-90 + i * 28 + tit(8))} ${y1(52 + r() * 12)}l${y1(tit(12))} ${y1(16 + r() * 10)}l${y1(tit(16))} ${y1(16 + r() * 14)}l${y1(tit(12))} ${y1(8 + r() * 10)}`, ' stroke="#84371B" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"'))],
};
export const huniler = () => svg(1240, 700, `${[['kum', 210, 0.82], ['bahce', 620, 0.52], ['kil', 1030, 0.2]].map(([ad, x, su]) => { const [f, tane] = TOPRAK[ad], H = 200 * su, [w, d] = YAZI[ad];
  return `<g transform="translate(${x} 0)"><g>${yol('M-128 78L128 78L34 226L34 296L-34 296L-34 226Z', ' fill="#FFFFFF" opacity=".75"')}${yol('M-116 98L116 98L42 214L-42 214Z', ` fill="${f}"`)}<clipPath id="h${x}"><path d="M-116 98L116 98L42 214L-42 214Z"/></clipPath><g clip-path="url(#h${x})"><g transform="translate(0 52)">${tane()}</g></g></g>
${kalem([[-138, 70], [-34, 226], [-34, 300]], 5)}${kalem([[138, 70], [34, 226], [34, 300]], 5)}${kalem([[-146, 70], [146, 70]], 5)}${kalem([[-36, 300], [36, 300]], 4)}
${cok(su > 0.7 ? 3 : su > 0.4 ? 2 : 1, (i) => yol('M0 -13C5 -4 9 1 9 7A9 9 0 0 1 -9 7C-9 1 -5 -4 0 -13Z', ` fill="#3E9BD6" transform="translate(${y1(tit(8))} ${330 + i * 34})"`))}
${yol(`M-96 ${620 - H}Q-48 ${612 - H} 0 ${620 - H}T96 ${620 - H}V612Q96 622 86 622H-86Q-96 622 -96 612Z`, ' fill="#8CCBEF"')}${yol(`M-96 ${620 - H}Q-48 ${612 - H} 0 ${620 - H}T96 ${620 - H}`, ' fill="none" stroke="#3E9BD6" stroke-width="5"')}
${kalem([[-104, 400], [-104, 600], [-92, 626], [92, 626], [104, 600], [104, 400]], 5)}${cok(4, (i) => kalem([[-104, 580 - i * 42], [-104 + (i % 2 ? 40 : 26), 580 - i * 42]], 3))}
${yol(d, ` transform="translate(${y1(-w / 2)} 684)" fill="${K}"`)}</g>`; }).join('')}`);
export const hepsi = () => ({ genis_huniler: huniler() });
void dik;
