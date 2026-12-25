import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { BLOKLAR, SECIMLER, RENKLER, SIRA } from '../../kaynak/blok/tanimlar.js';
import { Uretici, satirdakiBlok } from '../../kaynak/blok/uretici.js';
import { butunTanimlar, blocklyTanimi, dolu, yuvalar, aracKutusu } from '../../kaynak/blok/cevir.js';
import { sozdizimi, denetle } from '../../kaynak/blok/sozdizimi.js';
import { turBul, BILESENLER } from '../../kaynak/tasarim/katalog.js';
import { karsitlik } from '../../kaynak/tasarim/tema.js';

const bilesenler = new Map(BILESENLER.map((b) => [`${b.tur}1`, turBul(b.tur)]));
let sayac = 0;
/** Kısa yazım: blk('islem', {OP:'+'}, {A: 3, B: blk(...)}) */
export const blk = (type, fields = {}, girdi = {}, ek = {}) => ({ type, id: `b${++sayac}`, fields, inputs: Object.fromEntries(Object.entries(girdi).map(([k, v]) => [k, v?.type ? { block: v } : { shadow: typeof v === 'number' ? { type: 'sayi', id: `s${++sayac}`, fields: { NUM: v } } : { type: 'metin', id: `s${++sayac}`, fields: { TEXT: v } } }])), ...ek });
const alt = (...l) => l.reduceRight((n, b) => ({ ...b, ...(n ? { next: { block: n } } : {}) }), null);
const degisken = (...adlar) => adlar.map((name) => ({ name, id: `v_${name}` }));
const V = (ad) => ({ id: `v_${ad}` });
const uret = (bloklar, variables = [], ortam = {}) => new Uretici(BLOKLAR, { bilesenler, sozdizimi, ...ortam }).uret({ blocks: { blocks: bloklar }, variables });
const govde = (b, v, o) => uret([alt(blk('olay_basla'), b)], v, o).kod.split('// Sayfa açılınca\n')[1].trim();

/** Bloğu ilk değerleriyle doldurur: her açılır liste seçeneği ayrı ayrı denenebilir. */
function ornek(tip, sec = {}) {
  const d = structuredClone(dolu(tip)), b = blk(tip, {}, {}); b.inputs = d.inputs || {};
  for (const i of Object.values(b.inputs)) i.shadow.id = `s${++sayac}`;
  for (const y of yuvalar(BLOKLAR[tip].mesaj)) {
    const suz = { yazili: 'yazi1', degerli: 'kaydirici1', girdili: 'dugme1', resim: 'resim1', liste: 'liste1', grafik: 'grafik1', video: 'video1', cizim: 'tuval1', icerikli: 'kutu1' };
    if (y.tur === 'secim') b.fields[y.ad] = sec[y.ad] ?? SECIMLER[y.ilk][0][1];
    else if (y.tur === 'degisken') b.fields[y.ad] = V(y.ilk);
    else if (y.tur === 'bilesen') b.fields[y.ad] = suz[y.ilk] || 'dugme1';
    else if (y.tur === 'pin') b.fields[y.ad] = y.ilk.split(':')[1];
    else if (y.tur === 'kod') b.fields[y.ad] = BLOKLAR[tip].ilk?.[y.ad] ?? y.ilk.split(':').slice(1).join(':');
    else if (['poz', 'isaret', 'ifade', 'ifadehazir', 'sayfa', 'dosya', 'ses'].includes(y.tur)) b.fields[y.ad] = { poz: 'kollarYukarida', isaret: 'yumruk', ifade: 'gulumseme', ifadehazir: 'gulumseme', sayfa: 'index.html', dosya: 'resimler/a.png', ses: 'sesler/a.mp3' }[y.tur];
    else if (['yazi', 'sayialani', 'renkalani'].includes(y.tur)) b.fields[y.ad] = y.ilk;
    else if (y.tur === 'mantik') b.inputs[y.ad] = { block: blk('dogru_yanlis', { V: 'true' }) };
    else if (y.tur === 'liste') b.inputs[y.ad] = { block: blk('lists_create_with', {}, { ADD0: 1 }, { extraState: { itemCount: 1 } }) };
  }
  return b;
}
const yerlestir = (tip, b) => (BLOKLAR[tip].kok ? alt(b, blk('konsol', {}, { X: 'ok' })) : BLOKLAR[tip].deger ? alt(blk('olay_basla'), blk('konsol', {}, { X: b })) : tip === 'dongu_cik' ? alt(blk('olay_basla'), blk('tekrarla', {}, { N: 3, DO: b })) : alt(blk('olay_basla'), b));

test('her blok, her seçeneğiyle geçerli JavaScript üretir', () => {
  let n = 0;
  for (const [tip, t] of Object.entries(BLOKLAR)) {
    if (t.hazir) continue;
    const secimler = yuvalar(t.mesaj).filter((y) => y.tur === 'secim');
    const denenecek = [{}, ...secimler.flatMap((y) => (SECIMLER[y.ilk].length > 40 ? [] : SECIMLER[y.ilk].map(([, v]) => ({ [y.ad]: v }))))];
    for (const s of denenecek) {
      const r = uret([yerlestir(tip, ornek(tip, s))], degisken('puan', 'sayac', 'oge', 'mesaj', 'veri'));
      assert.doesNotThrow(() => parse(r.kod, { ecmaVersion: 2023, sourceType: 'script' }), `${tip} ${JSON.stringify(s)}\n${r.kod}`);
      assert.deepEqual(r.sorunlar, [], `${tip}: ${r.sorunlar[0]?.mesaj}`);
      assert.ok(!/undefined|NaN|\[object/.test(r.kod), `${tip}\n${r.kod}`);
      if (tip !== 'kod_css' && tip !== 'olay_basla') assert.ok(r.kod.split('\n').length > 3, `${tip} hiç kod üretmedi`);
      n++;
    }
  }
  assert.ok(n > 230, `${n} deneme`);
});

test('blok tanımları Blockly için tutarlı', () => {
  for (const j of butunTanimlar()) for (let i = 0; j[`message${i}`] !== undefined; i++) {
    const ref = new Set((j[`message${i}`].match(/%\d+/g) || [])); assert.equal(ref.size, (j[`args${i}`] || []).length, j.type);
  }
  assert.equal(blocklyTanimi('kart_parlaklik').message0, 'pin %1 parlaklığını %%%2 yap');
  const icindekiler = aracKutusu().contents.flatMap((k) => k.contents || []).filter((x) => x.kind === 'block').map((x) => x.type);
  for (const [tip, t] of Object.entries(BLOKLAR)) if (!t.gizli && !tip.startsWith('procedures') && !tip.startsWith('deg_')) assert.ok(icindekiler.includes(tip), `${tip} araç kutusunda yok`);
  assert.ok(aracKutusu(true).contents.flatMap((k) => k.contents || []).filter((x) => x.kind === 'block').length < icindekiler.length - 15, 'temel takım daha kısa');
  assert.ok(Object.values(SIRA).flat().length > 120);
});

test('blok renklerinde beyaz yazı okunur', () => { for (const [ad, r] of Object.entries(RENKLER)) assert.ok(karsitlik('#FFFFFF', r) >= 4.5, `${ad}: ${karsitlik('#FFFFFF', r).toFixed(2)}`); });

test('okunur kod: gerekmeyen parantez yok, gereken var', () => {
  const i = (OP, A, B) => blk('islem', { OP }, { A, B }), kon = (x) => govde(blk('konsol', {}, { X: x })).slice(12, -2);
  assert.equal(kon(i('+', 1, i('*', 2, 3))), '1 + 2 * 3');
  assert.equal(kon(i('*', i('+', 1, 2), 3)), '(1 + 2) * 3');
  assert.equal(kon(i('-', 5, i('-', 3, 1))), '5 - (3 - 1)');
  assert.equal(kon(i('/', 8, i('*', 2, 2))), '8 / (2 * 2)');
  assert.equal(kon(i('**', i('-', 0, 2), 2)), '(0 - 2) ** 2'); assert.equal(kon(i('**', -2, 2)), '(-2) ** 2');
  assert.equal(kon(i('-', 1, -1)), '1 - -1');
  assert.equal(kon(blk('degil', {}, { A: blk('karsilastir', { OP: '>' }, { A: 1, B: 2 }) })), '!(1 > 2)');
  assert.equal(kon(blk('ve_veya', { OP: '&&' }, { A: blk('ve_veya', { OP: '||' }, { A: blk('kart_bagli'), B: blk('kam_acik') }), B: blk('kart_bagli') })), '(afi.kart.bagli || afi.kamera.acik) && afi.kart.bagli');
  assert.equal(kon(blk('birlestir', {}, { A: 'Toplam: ', B: i('+', 1, 2) })), '"Toplam: " + (1 + 2)');
  assert.equal(kon(blk('birlestir', {}, { A: i('+', 1, 2), B: ' oldu' })), '1 + 2 + " oldu"');
});

test('üretilen hesaplar doğru sonuç verir', () => {
  const kon = (x) => { let s; new Function('console', 'afi', govde(blk('konsol', {}, { X: x })))({ log: (v) => { s = v; } }, { sayi: (v) => Number(String(v).replace(',', '.')) || 0 }); return s; };
  assert.equal(kon(blk('yuvarla', { T: '10' }, { X: 3.14 })), 3.1);
  assert.equal(kon(blk('sinirla', {}, { X: 150, A: 0, B: 100 })), 100);
  assert.equal(kon(blk('harfal', {}, { X: 'elma', N: 2 })), 'l');
  assert.equal(kon(blk('harfboy', { T: 'Upper' }, { X: 'ısı iki' })), 'ISI İKİ');
  assert.equal(kon(blk('islem', { OP: '+' }, { A: blk('kod_deger', { K: '"3"' }), B: 4 })), 7, 'yazı olan 3 ile sayı olan 4 toplanır');
  assert.equal(Math.round(kon(blk('matematik', { F: 'sin' }, { X: 90 }))), 1);
  assert.equal(kon(blk('liste_al', {}, { L: blk('lists_create_with', {}, { ADD0: 'a', ADD1: 'b' }, { extraState: { itemCount: 2 } }), N: 2 })), 'b');
});

test('beklemeler: async yalnızca gerektiğinde, işlevlerde de zincirleme', () => {
  const isle = (ad, STACK) => blk('procedures_defnoreturn', { NAME: ad }, { STACK }), cagir = (name) => blk('procedures_callnoreturn', {}, {}, { extraState: { name } });
  const k = uret([isle('yanip sön', alt(blk('kart_dijital', { PIN: '13', T: 'ac' }), blk('bekle', {}, { SN: 1 }))), isle('iki kez', cagir('yanip sön')), isle('hızlı', blk('konsol', {}, { X: 'x' })), alt(blk('olay_bilesen', { B: 'dugme1', O: 'click' }), cagir('iki kez')), alt(blk('olay_tus', { T: ' ' }), cagir('hızlı'))]).kod;
  assert.match(k, /async function yanipSon\(\) \{\n {2}afi\.kart\.dijitalYaz\(13, true\);\n {2}await afi\.bekle\(1\);\n\}/);
  assert.match(k, /async function ikiKez\(\) \{\n {2}await yanipSon\(\);/); assert.match(k, /\nfunction hizli\(\)/);
  assert.match(k, /addEventListener\("click", async \(\) => \{\n {2}await ikiKez\(\);/); assert.match(k, /tusBasilinca\(" ", \(\) => \{\n {2}hizli\(\);/);
  parse(k, { ecmaVersion: 2023, sourceType: 'script' });
});

test('döngüler: koşul dış dünyaya bakıyorsa nefes alır, hesapsa almaz', () => {
  assert.equal(govde(blk('iken', { T: 'iken' }, { K: blk('kart_basili', { PIN: '2' }), DO: blk('kart_dijital', { PIN: '13', T: 'ters' }) })), '(async () => {\n  while (afi.kart.basili(2)) {\n    afi.kart.tersCevir(13);\n    await afi.kare();\n  }\n})();');
  assert.equal(govde(blk('iken', { T: 'dek' }, { K: blk('karsilastir', { OP: '>' }, { A: blk('deg_al', { V: V('n') }), B: 9 }), DO: blk('deg_artir', { V: V('n') }, { X: 1 }) }), degisken('n')), 'while (!(n > 9)) {\n  n++;\n}');
  assert.match(govde(blk('tekrarla', {}, { N: 3, DO: blk('tekrarla', {}, { N: 2, DO: blk('konsol', {}, { X: 'x' }) }) })), /let i = 0; i < 3[\s\S]*let j = 0; j < 2/);
  assert.match(govde(blk('say', { V: V('n') }, { A: 10, Z: 1, S: 1 }), degisken('n')), /for \(n = 10; n >= 1; n--\)/);
});

test('değişken türü izlenir: hep sayıysa kod sade, değilse güvenli', () => {
  const v = degisken('puan'), art = blk('deg_artir', { V: V('puan') }, { X: 5 });
  assert.equal(govde(art, v), 'puan += 5;');
  assert.equal(govde(alt(blk('deg_ayarla', { V: V('puan') }, { X: blk('sayfa_yazi', { B: 'yaziKutusu1' }) }), art), v).split('\n')[1], 'puan = afi.sayi(puan) + 5;');
});

test('elle kod: değişkende, blokta, HTML ve CSS içinde; bozuk kod yalnızca kendi bloğunu atlatır', () => {
  assert.equal(govde(blk('deg_ayarla', { V: V('puan') }, { X: blk('kod_deger', { K: 'Math.max(puan, 100);' }) }), degisken('puan')), 'puan = Math.max(puan, 100);');
  const r = uret([alt(blk('olay_basla'), blk('kod_js', { K: '\n    dugme1.focus();\n    if (puan > 3) {\n      puan = 0;\n    }\n' }), blk('kod_js', { K: 'if (x {' }), blk('konsol', {}, { X: 'sürer' })), blk('kod_css', { K: '#dugme1 { color: red; }' })], degisken('puan'));
  assert.match(r.kod, /const dugme1 = document\.getElementById\("dugme1"\);/, 'elle kodda geçen bileşen de tanımlanır');
  assert.match(r.kod, /\ndugme1\.focus\(\);\nif \(puan > 3\) \{\n {2}puan = 0;\n\}\n/); assert.match(r.kod, /\/\/ Elle yazılan kodda hata var/); assert.match(r.kod, /console\.log\("sürer"\);/);
  assert.equal(r.sorunlar.length, 1); assert.equal(r.sorunlar[0].tur, 'hata'); assert.equal(r.css, '#dugme1 { color: red; }');
  assert.equal(govde(blk('kod_html', { B: 'kutu1', T: 'yaz', K: '<b>${puan}</b> `x`' }), degisken('puan')), 'kutu1.innerHTML = `<b>${puan}</b> \\`x\\``;');
  assert.match(govde(blk('kod_js', { K: 'const v = await afi.getir("a.json");' })), /^\(async \(\) => \{\n {2}const v = await/);
  const s = uret([alt(blk('olay_basla'), blk('konsol', {}, { X: blk('islem', { OP: '*' }, { A: blk('kod_deger', { K: 'a + b' }), B: 2 }) }))]); assert.match(s.kod, /\(a \+ b\) \* 2/);
});

test('sayfadan silinen bileşenin bloğu atlanır, gerisi çalışır', () => {
  const r = uret([alt(blk('olay_bilesen', { B: 'yok1', O: 'click' }), blk('konsol', {}, { X: 'a' })), alt(blk('olay_basla'), blk('sayfa_yaz', { B: 'yok2' }, { X: 'b' }), blk('konsol', {}, { X: blk('sayfa_yazi', { B: 'yok3' }) }))]);
  assert.deepEqual(r.sorunlar.map((s) => s.mesaj.match(/"(\w+)"/)[1]).sort(), ['yok1', 'yok2', 'yok3']); parse(r.kod, { ecmaVersion: 2023 }); assert.match(r.kod, /console\.log\(""\)/);
});

test('hangi modellerin yükleneceği kullanılan bloklardan bulunur', () => {
  const r = uret([alt(blk('poz_olunca', { P: 'tPozu', T: 'olunca' }), blk('kart_servo', { PIN: '9' }, { X: blk('el_cimdik', { T: 'herhangi' }) }))]);
  assert.match(r.kod, /afi\.kamera\.hazirla\("vucut", "el"\);/); assert.match(r.kod, /afi\.poz\.olunca\("tPozu", \(\) => \{\n {2}afi\.kart\.servoYaz\(9, afi\.el\.cimdik\(\)\);\n\}\);/);
  assert.match(uret([alt(blk('kam_kare'), blk('kam_simge', { N: 'sagEl' }, { M: '⭐', S: 100 }))]).kod, /hazirla\("el"\)/);
  assert.ok(!uret([blk('olay_basla')]).afi); assert.ok(r.afi);
});

test('adlar çakışmaz: bileşen, değişken ve işlev aynı adı alamaz', () => {
  const r = uret([blk('procedures_defnoreturn', { NAME: 'dugme1' }, { STACK: blk('deg_ayarla', { V: V('dugme1') }, { X: 1 }) }), alt(blk('olay_basla'), blk('sayfa_yaz', { B: 'dugme1' }, { X: 'a' }))], degisken('dugme1', 'için', 'for'));
  assert.match(r.kod, /const dugme1 =/); assert.match(r.kod, /let dugme12 = 0;/); assert.match(r.kod, /function dugme13\(/); assert.match(r.kod, /let icin = 0;\nlet for_ = 0;/); parse(r.kod, { ecmaVersion: 2023 });
});

test('blok ile kod satırı birbirini bulur; önizleme izleri satırları kaydırmaz', () => {
  const b2 = blk('kart_dijital', { PIN: '13', T: 'ac' }), b1 = blk('poz_olunca', { P: 'tPozu', T: 'olunca' }), l = [alt(b1, b2), alt(blk('olay_basla'), blk('konsol', {}, { X: 'x' }))];
  const r = uret(l), iz = uret(l, [], { iz: true }), satir = r.kod.split('\n').findIndex((s) => s.includes('dijitalYaz')) + 1;
  assert.equal(r.kod.slice(...r.araliklar.get(b2.id)), 'afi.kart.dijitalYaz(13, true);'); assert.equal(satirdakiBlok(r.kod, r.araliklar, satir), b2.id); assert.equal(satirdakiBlok(r.kod, r.araliklar, satir - 1), b1.id);
  assert.equal(iz.kod.split('\n').length, r.kod.split('\n').length); assert.match(iz.kod, new RegExp(`=> \\{ afi\\.iz\\("${b1.id}"\\);\\n`)); assert.ok(!r.kod.includes('afi.iz')); parse(iz.kod, { ecmaVersion: 2023 });
});

test('blok açıklaması kodda yorum olur; kapalı blok yazılmaz', () => {
  const b = blk('konsol', {}, { X: 'x' }); b.icons = { comment: { text: 'burada\nyazdır' } };
  assert.match(govde(alt(b, { ...blk('konsol', {}, { X: 'kapalı' }), disabledReasons: ['MANUALLY_DISABLED'] })), /^\/\/ burada\n\/\/ yazdır\nconsole\.log\("x"\);$/);
});

test('"Bu bloğu koda çevir": tek blok ya da altındaki zincir', () => {
  const b2 = blk('kart_dijital', { PIN: '13', T: 'ac' }), b3 = blk('bekle', {}, { SN: 1 }), kok = alt(blk('olay_bilesen', { B: 'dugme1', O: 'click' }), b2, b3), u = new Uretici(BLOKLAR, { bilesenler }), d = { blocks: { blocks: [kok] }, variables: [] };
  assert.deepEqual(u.parca(d, b2.id, false), { deger: false, kod: 'afi.kart.dijitalYaz(13, true);' }); assert.equal(u.parca(d, b2.id).kod, 'afi.kart.dijitalYaz(13, true);\nawait afi.bekle(1);');
});

test('söz dizimi hataları Türkçe anlatılır', () => {
  assert.equal(denetle('let a = 1;'), null); assert.equal(sozdizimi('puan + 1', 'deger'), null);
  assert.match(sozdizimi('if (a) {', 'deyim'), /yarım kalmış/); assert.match(sozdizimi('let a = "elma;\n', 'deyim'), /tırnağı eksik/); assert.match(sozdizimi('a\nb )', 'deyim'), /^2\. satır: .*parantez/);
  assert.match(sozdizimi('a; b', 'deger'), /noktalı virgül/); assert.match(sozdizimi('a\nb', 'deger'), /tek bir değer/); assert.match(sozdizimi('“a”', 'deger'), /düz tırnak/); assert.match(sozdizimi('let let = 1', 'deyim'), /ait|izin|sözcük/);
});
