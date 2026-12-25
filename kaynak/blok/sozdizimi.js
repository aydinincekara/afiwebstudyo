// Elle yazılan JavaScript'i çalıştırmadan önce denetler ve hatayı Türkçe anlatır.
import { parse, parseExpressionAt } from 'acorn';

const AYAR = { ecmaVersion: 2023, allowAwaitOutsideFunction: true };
const ACIKLAMA = [
  [/Unexpected token/, 'Burada beklenmeyen bir işaret var. Fazla ya da eksik parantez, virgül olabilir.'],
  [/Unterminated string/, 'Yazının kapanış tırnağı eksik.'],
  [/Unterminated template/, 'Yazının kapanış ` işareti eksik.'],
  [/Unterminated regular|Invalid regular/, 'Tek başına duran / işareti yanlış yerde.'],
  [/Unterminated comment/, 'Açıklama /* ile açılmış ama */ ile kapanmamış.'],
  [/has already been declared/, 'Bu ad daha önce tanımlanmış. Başka bir ad kullan ya da let yazmadan değiştir.'],
  [/Assigning to rvalue|Invalid left-hand/, 'Eşittir işaretinin soluna yalnızca bir değişken yazılır. Karşılaştırmak için === kullan.'],
  [/keyword|reserved|disallowed as a lexically/, "Bu sözcük JavaScript'e ait, ad olarak kullanılamaz."],
  [/await/, '"await" yalnızca async bir işlevin içinde kullanılır.'],
  [/Unsyntactic (break|continue)/, 'break ve continue yalnızca döngü içinde çalışır.'],
  [/return/, '"return" yalnızca bir işlevin içinde kullanılır.'],
  [/Invalid number|Identifier directly after number/, 'Bir ad rakamla başlayamaz.'],
  [/Unexpected character/, 'Kodda tanınmayan bir işaret var. Eğik tırnak (“ ”) yerine düz tırnak (") kullan.'],
];
export function hataAnlat(h, kod = '') {
  const m = h.message.replace(/ \(\d+:\d+\)$/, '');
  if (h.pos >= kod.trimEnd().length && /Unexpected token/.test(m)) return 'Kod yarım kalmış. Kapanmamış bir parantez ya da süslü ayraç var.';
  return ACIKLAMA.find(([re]) => re.test(m))?.[1] || m;
}

/** Sorun yoksa null; varsa { mesaj, satir, sutun, konum } */
export function denetle(kod, tur = 'deyim') {
  try {
    if (tur === 'deger') {
      if (!kod.trim()) return { mesaj: 'Bir değer yaz.', satir: 1, sutun: 0, konum: 0 };
      const d = parseExpressionAt(kod, 0, AYAR), artan = kod.slice(d.end).replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '').trim();
      if (artan) return { mesaj: artan.startsWith(';') ? 'Değer yuvasına noktalı virgül konmaz.' : 'Bu yuvaya tek bir değer yazılır. Birkaç satır için "JavaScript" bloğunu kullan.', satir: kod.slice(0, d.end).split('\n').length, sutun: 0, konum: d.end };
    } else parse(kod, { ...AYAR, sourceType: 'script', allowReturnOutsideFunction: tur === 'govde' });
    return null;
  } catch (h) { if (!(h instanceof SyntaxError)) throw h; return { mesaj: hataAnlat(h, kod), satir: h.loc?.line || 1, sutun: h.loc?.column || 0, konum: h.pos || 0 }; }
}
/** Üreticinin beklediği biçim: hata mesajı ya da null */
export const sozdizimi = (kod, tur) => { const h = denetle(kod, tur); return h ? (h.satir > 1 ? `${h.satir}. satır: ` : '') + h.mesaj : null; };
