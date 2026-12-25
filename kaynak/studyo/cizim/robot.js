// Robotik kulübü çizimleri: kıvılcımı tutan robot kolu ve her üyeye bir robot kafası.
import { svg, yol, dik, daire, cok } from './temel.js';

const K = '#17130A', B = '#FFFFFF', S = '#FFC928', L = '#E5372C';
const cizgi = (d, w, r = K) => yol(d, ` fill="none" stroke="${r}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
/** İçi beyaz, kenarı siyah kalın çubuk. */
const cubuk = (d, w) => cizgi(d, w + 22) + cizgi(d, w, B);
const mafsal = (x, y, r) => `${daire(x, y, r, K)}${daire(x, y, r - 16, S)}${daire(x, y, 9, K)}${cok(6, (i) => daire(x + Math.cos(i * 1.047) * (r - 30), y + Math.sin(i * 1.047) * (r - 30), 5, K))}`;
export const robotKol = () => svg(1000, 980, `<defs><pattern id="s" width="80" height="80" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="80" height="80" fill="${B}"/><rect width="40" height="80" fill="${K}"/></pattern></defs>
${yol('M430 980L488 800H812L870 980Z', ` fill="${K}"`)}${dik(470, 880, 360, 62, 'url(#s)')}
${cizgi('M610 760C470 700 380 560 470 420', 12)}${cubuk('M650 770L470 430', 96)}${cizgi('M622 690L520 498', 10)}${cok(4, (i) => daire(600 - i * 33, 700 - i * 62, 8, K))}
${cizgi('M480 380C560 280 660 260 742 250', 12)}${cubuk('M470 430L760 262', 70)}${cizgi('M530 396L690 303', 10)}
${mafsal(650, 780, 92)}${mafsal(470, 430, 78)}
<g transform="translate(774 254) rotate(-30)">${dik(-14, -52, 62, 104, K, ' rx="12"')}${dik(2, -36, 30, 72, S, ' rx="4"')}${cizgi('M48 -34C96 -96 160 -92 186 -58M48 34C96 96 160 92 186 58', 34)}${cizgi('M48 -34C96 -96 160 -92 186 -58M48 34C96 96 160 92 186 58', 14, B)}</g>
${yol('M905 78L838 206L896 200L850 316L988 158L922 164L962 82Z', ` fill="${L}" stroke="${K}" stroke-width="16" stroke-linejoin="round"`)}
<g stroke="${K}" stroke-width="12" stroke-linecap="round">${yol('M800 120L762 98M812 60L790 22M892 28L894 -8M990 268l-6 -4')}</g>`);

/** Robot kafası: 0-5 */
export function robotKafa(i) {
  const goz = [
    () => cok(2, (j) => `${daire(118 + j * 84, 142, 26, B)}${daire(122 + j * 84, 146, 12, K)}`),
    () => `${dik(84, 116, 152, 46, K, ' rx="23"')}${daire(126, 139, 12, L)}${dik(150, 134, 62, 10, B, ' rx="5"')}`,
    () => `${daire(160, 142, 42, B)}${daire(160, 142, 24, K)}${daire(150, 132, 8, B)}`,
    () => cok(2, (j) => cizgi(`M${100 + j * 84} 150q18 -30 36 0`, 12)),
    () => cok(2, (j) => `${dik(94 + j * 84, 118, 48, 48, K, ' rx="6"')}${cok(4, (k) => dik(102 + j * 84 + (k % 2) * 18, 126 + Math.floor(k / 2) * 18, 13, 13, k === (j ? 1 : 2) ? L : S))}`),
    () => `${daire(118, 142, 30, B)}${daire(118, 142, 30, 'none', ` stroke="${K}" stroke-width="9"`)}${daire(202, 142, 30, B)}${daire(202, 142, 30, 'none', ` stroke="${K}" stroke-width="9"`)}${cizgi('M148 142h24', 9)}${daire(124, 146, 10, K)}${daire(196, 146, 10, K)}`,
  ][i]();
  const agiz = [
    () => `${dik(108, 200, 104, 30, K, ' rx="6"')}${cok(5, (j) => dik(116 + j * 19, 206, 11, 18, B))}`,
    () => cizgi('M112 208h96', 12), () => cizgi('M118 208q42 34 84 0', 12),
    () => cizgi('M108 214l16 -14l18 18l18 -18l18 18l18 -18l16 14', 10), () => `${dik(124, 200, 72, 22, B, ' rx="11"')}${dik(124, 200, 36, 22, L, ' rx="11"')}`, () => cizgi('M130 212q30 22 60 0', 11),
  ][i]();
  const kafa = [dik(62, 78, 196, 178, S, ` rx="22" stroke="${K}" stroke-width="14"`), yol('M62 256V170C62 60 258 60 258 170V256Z', ` fill="${B}" stroke="${K}" stroke-width="14" stroke-linejoin="round"`), yol('M104 78H216L266 166L216 256H104L54 166Z', ` fill="${S}" stroke="${K}" stroke-width="14" stroke-linejoin="round"`), dik(52, 88, 216, 162, B, ` rx="64" stroke="${K}" stroke-width="14"`), dik(66, 82, 188, 172, B, ` stroke="${K}" stroke-width="14"`), daire(160, 164, 98, S, ` stroke="${K}" stroke-width="14"`)][i];
  const tepe = [cizgi('M160 78V44', 10) + daire(160, 36, 14, L, ` stroke="${K}" stroke-width="8"`), cizgi('M160 84l-14 -10l28 -10l-28 -10l28 -10l-14 -8', 8) + daire(160, 26, 11, K), cizgi('M124 78L104 34M196 78L216 34', 9) + daire(102, 30, 10, K) + daire(218, 30, 10, K), dik(128, 54, 64, 30, K, ' rx="8"') + daire(160, 50, 16, L), cizgi('M206 82V40M190 40h32M196 28h20', 9), dik(148, 30, 24, 40, K)][i];
  const yan = i % 2 ? `${dik(34, 142, 22, 50, K, ' rx="6"')}${dik(264, 142, 22, 50, K, ' rx="6"')}` : `${daire(50, 166, 17, K)}${daire(270, 166, 17, K)}`;
  return svg(320, 320, `${dik(132, 250, 56, 40, K)}${yol('M70 320C70 282 110 276 160 276S250 282 250 320Z', ` fill="${K}"`)}${yan}${tepe}${kafa}${goz}${agiz}`);
}
export const hepsi = () => ({ kol: robotKol(), ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`kafa${i}`, robotKafa(i)])) });
