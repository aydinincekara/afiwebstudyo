// Türkçe adlardan kodda kullanılabilir ad üretir: "Selam düğmesi" -> "selamDugmesi"
const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u', Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U', Â: 'A', Î: 'I', Û: 'U' };
const YASAK = new Set(('break case catch class const continue debugger default delete do else enum export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void while with yield await async of get set '
  + 'afi window document location name top self parent status history event close open stop print length origin screen alert confirm prompt fetch Math Number String Array Object Date JSON Promise Map Set console undefined NaN Infinity eval arguments').split(' '));

export const sadelestir = (s) => String(s).replace(/[çğıöşüâîûÇĞİÖŞÜÂÎÛ]/g, (h) => HARF[h]).normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function kimlik(ad, yoksa = 'ad') {
  const p = sadelestir(ad).split(/[^A-Za-z0-9_$]+/).filter(Boolean);
  let k = p.map((s, i) => (i ? s[0].toUpperCase() + s.slice(1) : s[0].toLowerCase() + s.slice(1))).join('');
  if (!k) k = yoksa;
  if (/^\d/.test(k)) k = `_${k}`;
  if (YASAK.has(k)) k = `${k}_`;
  return k;
}
/** Dosya ve klasör adı: "Poz ile LED" -> "poz-ile-led" */
export const dosyaAdi = (ad, yoksa = 'proje') => sadelestir(ad).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || yoksa;

/** Bileşen adı kurallara uymuyorsa nedenini söyler, uyuyorsa null döner. */
export function adSorunu(ad, dolu = new Set()) {
  if (!ad) return 'Bir ad yaz.';
  if (/[çğıöşüÇĞİÖŞÜ]/.test(ad)) return `Kodda Türkçe harf kullanılmaz. Şunu dene: ${kimlik(ad)}`;
  if (/\s/.test(ad)) return `Adda boşluk olmaz. Şunu dene: ${kimlik(ad)}`;
  if (!/^[A-Za-z_$][\w$]*$/.test(ad)) return 'Ad bir harfle başlar; harf, rakam ve alt çizgiden oluşur.';
  if (YASAK.has(ad)) return `"${ad}" JavaScript'in kendi sözcüğü. Başka bir ad seç.`;
  if (dolu.has(ad)) return `"${ad}" adında başka bir bileşen var.`;
  return null;
}
/** dugme -> dugme1, dugme2... kullanılmayan ilki */
export function bosAd(on, dolu) { for (let i = 1; ; i++) if (!dolu.has(on + i)) return on + i; }
