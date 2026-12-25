import test from 'node:test';
import assert from 'node:assert/strict';
import { BILESENLER, STILLER, turBul } from '../../kaynak/tasarim/katalog.js';
import { HAZIR_BOLUMLER, BOLUM_GRUPLARI, minik } from '../../kaynak/tasarim/bolumler.js';
import * as M from '../../kaynak/tasarim/model.js';
import { sayfaHtml, stilCss, bilesenCss, dugumHtml, gerekenler } from '../../kaynak/tasarim/uretici.js';
import { PALETLER, YAZITIPLERI, karsitlik, okunurYap, okunmayanlar, paletAl, yaziTipiDosyalari } from '../../kaynak/tasarim/tema.js';
import { bloklariKoy } from '../../kaynak/studyo/kisayazim.js';
import { projeYap, derle, bosBloklar } from '../../kaynak/studyo/proje.js';
import { existsSync, readFileSync } from 'node:fs';
import { kimlik, dosyaAdi, adSorunu, bosAd } from '../../kaynak/tasarim/ad.js';

const sayfaYap = (...turler) => { const k = M.kokYap(); for (const t of turler) M.ekle(k, M.yeni(k, t)); return { baslik: 'Deneme', tasarim: k }; };

test('ad üretimi: Türkçe adlar kodda kullanılabilir hale gelir', () => {
  for (const [a, b] of [['Selam düğmesi', 'selamDugmesi'], ['İlk Proje', 'ilkProje'], ['çılgın şeker üçgen Iğdır', 'cilginSekerUcgenIgdir'], ['3 boyutlu', '_3Boyutlu'], ['', 'ad'], ['puan', 'puan'], ['new', 'new_'], ['name', 'name_']]) assert.equal(kimlik(a), b);
  assert.equal(dosyaAdi('Poz ile LED!'), 'poz-ile-led'); assert.equal(dosyaAdi('***'), 'proje');
  assert.match(adSorunu('düğme'), /dugme/); assert.match(adSorunu('a b'), /boşluk/); assert.match(adSorunu('window'), /kendi sözcüğü/); assert.match(adSorunu('a', new Set(['a'])), /başka bir bileşen/); assert.equal(adSorunu('topum'), null);
  assert.equal(bosAd('dugme', new Set(['dugme1', 'dugme3'])), 'dugme2');
});

test('her bileşen ve hazır bölüm geçerli HTML üretir, kimlikler tekildir', () => {
  const k = M.kokYap();
  for (const b of BILESENLER) M.ekle(k, M.yeni(k, b.tur));
  for (const h of HAZIR_BOLUMLER) { M.ekle(k, M.cogalt(k, h.parca)); M.ekle(k, M.cogalt(k, h.parca)); }
  const html = sayfaHtml({ baslik: 'Hepsi', tasarim: k }), kimlikler = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(kimlikler).size, kimlikler.length); assert.equal(kimlikler.length, [...M.gez(k)].length - 1, 'her bileşenin bir kimliği var');
  assert.ok(!/undefined|\[object|NaN|null/.test(html), html.match(/.{30}(undefined|\[object|NaN|null).{30}/)?.[0]);
  const yigin = []; for (const [, kapan, ad, kendi] of html.replace(/<!doctype[^>]*>/i, '').matchAll(/<(\/?)([a-z0-9-]+)(?:"[^"]*"|[^">])*?(\/?)>/gi)) { if (kendi || /^(meta|link|input|img|hr|br|path|circle)$/.test(ad)) continue; if (kapan) assert.equal(yigin.pop(), ad); else yigin.push(ad); }
  assert.deepEqual(yigin, []);
});

test('yazı ve öznitelikler kaçışlanır; HTML parçası olduğu gibi kalır', () => {
  const s = sayfaYap('yazi', 'yaziKutusu', 'htmlParcasi'); const [y, k, h] = s.tasarim.cocuklar;
  y.oz.metin = '<script>alert(1)</script> & "x"'; k.oz.ipucu = 'a"onfocus="x'; h.oz.kod = '<b>kalın</b>';
  const c = sayfaHtml(s); assert.ok(c.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp;')); assert.ok(c.includes('placeholder="a&quot;onfocus=&quot;x"')); assert.ok(c.includes('<b>kalın</b>'));
});

test('görünüm özellikleri CSS olur; yalnızca kullanılan türlerin kuralları yazılır', () => {
  const s = sayfaYap('dugme'); s.tasarim.cocuklar[0].stil = { renk: '#111111', boyut: 24, kenar: 3, css: 'letter-spacing: 1px;' };
  const c = stilCss([s], { palet: 'nar' });
  assert.match(c, /#dugme1 \{\n {2}color: #111111;\n {2}font-size: 24px;\n {2}border-width: 3px;\n {2}border-style: solid;\n {2}letter-spacing: 1px;\n\}/);
  assert.ok(c.includes(PALETLER.nar.ana)); assert.ok(c.includes('.dugme {')); assert.ok(!c.includes('.kaydirici')); assert.ok(!c.includes('.sahne'));
  assert.equal((c.match(/\{/g) || []).length, (c.match(/\}/g) || []).length);
});

test('her görünüm özelliği üretilir', () => {
  const d = { ad: 'k', tur: 'kutu', oz: {}, stil: Object.fromEntries(Object.entries(STILLER).map(([a, s]) => [a, s.tur === 'renk' ? '#123456' : s.tur === 'sayi' ? 5 : s.tur === 'olcu' ? '50%' : s.tur === 'resim' ? 'resimler/a.svg' : s.secenekler.at(-1)[0]])) };
  const c = bilesenCss(d); for (const s of Object.values(STILLER)) assert.ok(c.includes(`${s.css}:`), s.css);
});

test('etiketli girdinin genişliği etiketle birlikte uygulanır', () => {
  const s = sayfaYap('yaziKutusu'); s.tasarim.cocuklar[0].stil = { en: '50%', renk: '#222222' };
  assert.match(bilesenCss(s.tasarim.cocuklar[0]), /\.alan:has\(> #yaziKutusu1\) \{\n {2}width: 50%;\n\}\n#yaziKutusu1 \{\n {2}color: #222222;/);
});

test('ağaç: ekleme, taşıma, silme; kap kendi içine taşınamaz', () => {
  const k = M.kokYap(); const a = M.ekle(k, M.yeni(k, 'kutu')), b = M.ekle(k, M.yeni(k, 'kutu')), d = M.ekle(k, M.yeni(k, 'dugme'), 'kutu1');
  assert.equal(M.ustBul(k, 'dugme1').ad, 'kutu1');
  assert.ok(M.tasi(k, 'dugme1', 'kutu2', 0)); assert.equal(M.ustBul(k, 'dugme1').ad, 'kutu2');
  assert.ok(M.tasi(k, 'kutu2', 'kutu1', 0)); assert.equal(M.tasi(k, 'kutu1', 'kutu2', 0), false);
  M.ekle(k, M.yeni(k, 'yazi'), 'dugme1'); assert.equal(M.ustBul(k, 'yazi1').ad, 'kutu2', 'kap olmayan bileşene bırakılan, yanına konur');
  M.sil(k, 'kutu2'); assert.deepEqual([...M.adlar(k)], ['sayfa', 'kutu1']); assert.ok(a && b && d);
});

test('aynı kapta aşağı taşırken sıra kaymaz', () => {
  const k = M.kokYap(); for (let i = 0; i < 4; i++) M.ekle(k, M.yeni(k, 'yazi'));
  M.tasi(k, 'yazi1', 'sayfa', 3); assert.deepEqual(k.cocuklar.map((c) => c.ad), ['yazi2', 'yazi3', 'yazi1', 'yazi4']);
  M.tasi(k, 'yazi4', 'sayfa', 0); assert.deepEqual(k.cocuklar.map((c) => c.ad), ['yazi4', 'yazi2', 'yazi3', 'yazi1']);
});

test('sahnede bileşen yüzde ile yerleşir, dışına çıkmaz; sahneden çıkınca yeri silinir', () => {
  const k = M.kokYap(); M.ekle(k, M.yeni(k, 'sahne')); const t = M.ekle(k, M.yeni(k, 'simge'), 'sahne1', 0, { x: 98, y: -20 });
  assert.equal(t.yer.x, 90); assert.equal(t.yer.y, 0); assert.match(bilesenCss(t), /left: 90%;/);
  M.tasi(k, 'simge1', 'sayfa', 0); assert.equal(t.yer, undefined);
});

test('bölüm yalnızca sayfaya konur', () => {
  const k = M.kokYap(); M.ekle(k, M.yeni(k, 'yazi')); M.ekle(k, M.yeni(k, 'kutu')); M.ekle(k, M.yeni(k, 'bolum'), 'kutu1', 0);
  assert.equal(M.ustBul(k, 'bolum1').ad, 'sayfa'); assert.deepEqual(k.cocuklar.map((c) => c.ad), ['yazi1', 'kutu1', 'bolum1']);
});

test('tasarım yüzeyi işaretleri zip çıktısına sızmaz', () => {
  const s = sayfaYap(...BILESENLER.map((b) => b.tur)); assert.ok(!sayfaHtml(s).includes('data-ad'));
  for (const c of s.tasarim.cocuklar) assert.equal((dugumHtml(c, true).match(new RegExp(`data-ad="${c.ad}"`, 'g')) || []).length, 1, `${c.ad} bir kez işaretlenir`);
});

test('hangi dosyaların gerektiği bulunur', () => {
  assert.deepEqual(gerekenler(sayfaYap('dugme').tasarim), { afi: false, kamera: false });
  assert.deepEqual(gerekenler(sayfaYap('kamera').tasarim), { afi: true, kamera: true });
});

test('bütün renk takımlarında yazılar okunur (WCAG AA)', () => {
  for (const [ad, p] of Object.entries(PALETLER)) for (const [on, arka, ne] of [[p.yazi, p.zemin, 'yazı'], [p.yazi, p.yuzey, 'kutu yazısı'], [p.soluk, p.zemin, 'soluk yazı'], [p.anaYazi, p.ana, 'düğme'], [p.ana, p.zemin, 'bağlantı'], ['#1B1A3D', p.vurgu, 'vurgulu düğme']]) assert.ok(karsitlik(on, arka) >= 4.5, `${ad}, ${ne}: ${karsitlik(on, arka).toFixed(2)}`);
});
assert.ok(turBul('dugme'));

test('büyük yazı ve piksel genişlik telefona sığar; bölümün iç boşluğu yanlara dokunmaz', () => {
  const s = sayfaYap('baslik', 'kutu', 'bolum'), [b, k, o] = s.tasarim.cocuklar; b.stil = { boyut: 150 }; k.stil = { en: '420px', kapla: 2 }; o.stil = { ic: 30, icEn: 700, zeminResim: 'resimler/a.svg' };
  assert.match(bilesenCss(b), /font-size: min\(150px, 13vw\);/); assert.match(bilesenCss(k), /width: min\(420px, 100%\);\n {2}grid-column: span 2;/);
  assert.match(bilesenCss(o), /padding-block: 30px;\n {2}--genislik: 700px;\n {2}background-image: url\("resimler\/a\.svg"\);\n {2}background-size: cover;/);
});

test('tablo, çubuk grafik, açılır soru ve ses: içerikleri doğru yazılır', () => {
  const k = M.kokYap(), koy = (tur, oz) => { const d = M.yeni(k, tur, { oz }); M.ekle(k, d); return dugumHtml(d).replace(/>\s+</g, '><'); };
  const t = koy('tablo', { ad: 'Puan <durumu>', satirlar: [['Takım', 'Puan'], ['Ay & Yıldız', '12']], solBaslik: true }); assert.match(t, /<caption>Puan &lt;durumu&gt;<\/caption>/); assert.match(t, /<thead><tr><th[^>]*>Takım/); assert.match(t, /<tbody><tr><th[^>]*>Ay &amp; Yıldız<\/th><td>12<\/td>/);
  const c = koy('cubuk', { veriler: ['Kitap: 10', 'Film: 5', 'yazı', 'Boş: -3'], birim: ' kişi', vurgu: 'Kitap' }); assert.match(c, /class="one"[^>]*--d: 100%[^>]*><span>Kitap<\/span><b>10 kişi<\/b>/); assert.match(c, /--d: 50%[^>]*><span>Film/); assert.ok(!/NaN|--d: -/.test(c), c);
  assert.match(koy('soru', { soru: 'Neden?', cevap: 'Bir\nİki', acik: true }), /<details[^>]* open[^>]*><summary>Neden\?<\/summary><p>Bir<br>İki<\/p>/); assert.match(koy('sesCalar', { kaynak: 'sesler/a.mp3' }), /<audio[^>]* src="sesler\/a\.mp3"[^>]* controls/);
});

test('çok sayfalı sitede aynı adlı bileşenler birbirinin görünümünü almaz', () => {
  const p = projeYap('İki sayfa'); p.sayfalar.push({ ...p.sayfalar[0], dosya: 'hakkimda.html', baslik: 'Hakkımda', tasarim: M.kokYap(), bloklar: bosBloklar() });
  const [a, b] = p.sayfalar.map((s) => { const x = M.yeni(s.tasarim, 'baslik'), y = M.yeni(s.tasarim, 'yaziKutusu'); M.ekle(s.tasarim, x); M.ekle(s.tasarim, y); y.stil = { en: '50%' }; return x; });
  a.stil = { boyut: 30 }; b.stil = { boyut: 90 }; const r = derle(p), c = r.dosyalar.get('stil.css'); assert.equal(a.ad, b.ad);
  assert.match(c, /\.s-index #baslik1 \{\n {2}font-size: 30px;/); assert.match(c, /\.s-hakkimda #baslik1 \{\n {2}font-size: min\(90px, 13vw\);/); assert.equal(c.match(/#yaziKutusu1\)/g).length, 1, 'aynı görünüm bir kez yazılır'); assert.ok(!c.includes('.s-index .alan'));
  assert.ok(r.dosyalar.get('index.html').includes('<body class="s-index">') && r.dosyalar.get('hakkimda.html').includes('<body class="s-hakkimda">'));
  p.sayfalar.pop(); assert.ok(derle(p).dosyalar.get('index.html').includes('<body>') && !derle(p).dosyalar.get('stil.css').includes('.s-index'), 'tek sayfada sade kalır');
});

test('sekme simgesi bütün sayfalara girer', () => {
  const p = projeYap('Simge'); assert.ok(!derle(p).dosyalar.get('index.html').includes('rel="icon"')); p.tema.simge = '🐝<'; const h = derle(p).dosyalar.get('index.html'), a = /<link rel="icon" href="([^"]+)">/.exec(h)[1];
  assert.match(decodeURIComponent(a), /^data:image\/svg\+xml,<svg [^>]+><text [^>]+>🐝<\/text><\/svg>$/);
});

test('kendi renklerin: türetilen renkler okunur, okunmayan seçim önerisiyle bildirilir', () => {
  for (const zemin of ['#FFFFFF', '#FFF0B3', '#101018', '#2E4A3B', '#FF6B4A']) { const p = paletAl({ palet: 'ozel', renkler: { zemin, yazi: okunurYap('#777777', zemin, 9), ana: okunurYap('#3048F0', zemin), vurgu: '#FFC53D' } }); for (const [a, b, ne] of [[p.yazi, p.zemin, 'yazı'], [p.anaYazi, p.ana, 'düğme'], [p.vurguYazi, p.vurgu, 'vurgu'], [p.soluk, p.zemin, 'soluk']]) assert.ok(karsitlik(a, b) >= 4.5, `${zemin} ${ne} ${karsitlik(a, b).toFixed(2)}`); }
  const kotu = okunmayanlar({ palet: 'ozel', renkler: { zemin: '#FFFFFF', yazi: '#CCCCCC', ana: '#3048F0', vurgu: '#FFC53D' } }); assert.deepEqual(kotu.map((x) => x.renk), ['yazi']); assert.ok(karsitlik(kotu[0].onerilen, '#FFFFFF') >= 4.5); assert.deepEqual(okunmayanlar({ palet: 'kobalt' }), []);
  assert.equal(paletAl({ palet: 'yok-boyle' }).ana, PALETLER.kobalt.ana);
});

test('yazı tiplerinin dosyaları ve izin yazıları yerinde', () => {
  const kok = new URL('../../kutuphane/yazitipleri/', import.meta.url).pathname, izin = readFileSync(`${kok}OFL.txt`, 'utf8');
  for (const k of Object.keys(YAZITIPLERI)) for (const f of yaziTipiDosyalari(k)) assert.ok(existsSync(kok + f), f);
  for (const aile of ['Barlow', 'Nunito', 'Baloo', 'Archivo', 'Dela Gothic', 'Familjen', 'Syne', 'Young Serif', 'Newsreader', 'Alfa Slab', 'Literata', 'Patrick Hand', 'Caveat', 'Courier Prime', 'Pixelify']) assert.ok(izin.includes(aile), `OFL.txt içinde ${aile} yok`);
});

test('hazır bölümler: gruplu, küçük resimli; bloklarıyla gelenler iki kez eklenince de sorunsuz çalışır', () => {
  for (const h of HAZIR_BOLUMLER) { assert.ok(BOLUM_GRUPLARI.includes(h.grup) && h.ad && h.aciklama, h.ad); assert.match(minik(h.minik), /^<svg [\s\S]+<\/svg>$/); }
  assert.equal(new Set(HAZIR_BOLUMLER.map((h) => h.ad)).size, HAZIR_BOLUMLER.length); assert.ok(HAZIR_BOLUMLER.filter((h) => h.bloklar).length >= 6);
  const asil = (n, y, m = new Map()) => { if (n.ad) m.set(n.ad, y.ad); (n.cocuklar || []).forEach((c, i) => asil(c, y.cocuklar[i], m)); return m; };
  for (const h of HAZIR_BOLUMLER) {
    const p = projeYap(h.ad), s = p.sayfalar[0];
    for (let i = 0; i < 2; i++) { const d = M.cogalt(s.tasarim, h.parca); M.ekle(s.tasarim, d); if (h.bloklar) { const m = asil(h.parca, d), dolu = new Set(s.bloklar.variables.map((x) => x.name)); bloklariKoy(s, h.bloklar((x) => { assert.ok(m.has(x), `${h.ad}: "${x}" adında bileşen yok`); return m.get(x); }, (v) => (dolu.has(v) ? `${v}${i + 1}` : v))); } }
    const r = derle(p); assert.deepEqual(r.sorunlar, [], h.ad); for (const x of r.sayfalar) if (x.kod) new (Object.getPrototypeOf(async () => {}).constructor)(x.kod);
  }
});
