// Projenin dosyalara dönüşmesi, zip'e girip geri açılması, ad değişince her yerde değişmesi, döngü koruması.
import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8, zipSync, strToU8 } from 'fflate';
import { projeYap, projeDuzelt, sayfaYap, derle, kodaCevir, adYansit, dosyaYolu, bilesenHaritasi } from '../../kaynak/studyo/proje.js';
import { zipYap, zipAc, tekHtml, kitaplikListesi, PROJE_DOSYASI } from '../../kaynak/studyo/zip.js';
import { bekciEkle, hataTurkce } from '../../kaynak/studyo/bekci.js';
import { parcala, birlestir, seyrelt, ozet } from '../../kaynak/studyo/gecmis.js';
import { surumleriOku } from '../../kaynak/studyo/yenilikler.js';
import { readFileSync } from 'node:fs';
import { HAZIR_BOLUMLER } from '../../kaynak/tasarim/bolumler.js';
import { PALETLER, YAZITIPLERI } from '../../kaynak/tasarim/tema.js';
import { SITELER } from '../../kaynak/studyo/siteler.js';
import * as M from '../../kaynak/tasarim/model.js';

const kitaplik = async (yol) => new TextEncoder().encode(`/* ${yol} */`);
const blok = (type, fields = {}, inputs = {}, next = null) => ({ type, id: `b${Math.random().toString(36).slice(2)}`, fields, inputs, ...(next ? { next: { block: next } } : {}) });

function ornek() {
  const p = projeYap('Işık Kumandası'), s = p.sayfalar[0], k = s.tasarim;
  const ekle = (tur, oz = {}) => { const d = M.yeni(k, tur); Object.assign(d.oz, oz); M.ekle(k, d, 'sayfa'); return d; };
  ekle('baslik', { metin: 'Merhaba <dünya>' }); const dugme = ekle('dugme', { metin: 'Aç' }); ekle('kamera'); ekle('kartDugmesi');
  s.bloklar.blocks.blocks.push({ ...blok('olay_bilesen', { B: dugme.ad, O: 'click' }), x: 0, y: 0, inputs: { DO: { block: blok('kod_js', { K: `${dugme.ad}.textContent = "Açıldı";` }) } } });
  return { p, s, dugme };
}

test('blok projesi: html, stil ve kod dosyaları doğru bağlanır', () => {
  const { p, dugme } = ornek(), r = derle(p), h = r.dosyalar.get('index.html');
  assert.deepEqual(r.sorunlar, []);
  assert.ok(h.includes('Merhaba &lt;dünya&gt;'), h);
  assert.ok(h.includes('<script src="afi/afi.js"></script>') && h.includes('<script src="index.js"></script>') && h.indexOf('afi/afi.js') < h.indexOf('index.js'));
  assert.ok(h.includes('href="stil.css"') && r.dosyalar.get('stil.css').includes('--ana'));
  assert.ok(r.dosyalar.get('index.js').includes(`${dugme.ad}.addEventListener("click"`), r.dosyalar.get('index.js'));
  assert.ok(r.gerek.afi && r.gerek.kamera && r.gerek.kart);
});

test('kamera ve kart olmayan site afi kitaplığını taşımaz', () => {
  const p = projeYap('Sade'); M.ekle(p.sayfalar[0].tasarim, M.yeni(p.sayfalar[0].tasarim, 'baslik'), 'sayfa');
  const r = derle(p);
  assert.equal(r.gerek.afi, false); assert.equal(r.dosyalar.has('index.js'), false);
  assert.ok(!r.dosyalar.get('index.html').includes('<script'));
  assert.deepEqual(kitaplikListesi(r.gerek), []);
});

test('zip: iner, açılır ve aynı projeye döner', async () => {
  const { p } = ornek();
  p.sayfalar.push(sayfaYap('hakkinda.html', 'Hakkında')); p.dosyalar['resimler/kedi.png'] = new Uint8Array([137, 80, 78, 71, 0, 255]); p.dosyalar['ek.css'] = 'body { color: red; }'; p.dosyalar['not.txt'] = 'ğüşiöç';
  p.pozlar.vucut = [{ ad: 'Zafer', ornekler: [[1, 2], [2, 3], [3, 4]] }];
  const z = await zipYap(p, kitaplik, { 'BASLAT.bat': '@echo off', 'afi/sunucu.ps1': '# sunucu' });
  assert.equal(z.ad, 'isik-kumandasi.zip');
  const d = unzipSync(z.veri), adlar = Object.keys(d);
  for (const a of ['index.html', 'index.js', 'stil.css', 'ek.css', 'pozlar.js', 'hakkinda.html', 'resimler/kedi.png', 'afi/afi.js', 'afi/mediapipe/wasm/vision_wasm_internal.wasm', 'BASLAT.bat', 'afi/sunucu.ps1', 'BENIOKU.txt', PROJE_DOSYASI]) assert.ok(adlar.includes(a), `${a} yok: ${adlar}`);
  assert.ok(!adlar.some((a) => /face|efficientdet/.test(a)), 'kullanılmayan model girmemeli');
  const g = zipAc(z.veri, z.ad);
  assert.deepEqual(g.dosyalar, p.dosyalar); assert.deepEqual(g.sayfalar, p.sayfalar); assert.deepEqual(g.pozlar, p.pozlar);
  assert.deepEqual([...derle(g).dosyalar], [...derle(p).dosyalar]);
});

test('sıradan bir site zip\'i kod projesi olarak açılır; tehlikeli yollar atılır', () => {
  const z = zipSync({ 'site/index.html': strToU8('<h1>a</h1>'), 'site/js/a.js': strToU8('let a = 1'), 'site/r.png': new Uint8Array([1, 2]), '__MACOSX/x': strToU8('x'), 'site/../../kotu.js': strToU8('x') });
  const p = zipAc(z, 'Benim Site.zip');
  assert.equal(p.mod, 'kod'); assert.equal(p.ad, 'Benim Site');
  assert.deepEqual(Object.keys(p.dosyalar).sort(), ['index.html', 'js/a.js', 'r.png']);
  assert.throws(() => zipAc(new Uint8Array([1, 2, 3])), /açılamadı/);
  assert.throws(() => zipAc(zipSync({ 'a.txt': strToU8('a') })), /index\.html/);
});

test('tek dosyalık site: stil, kod ve resim gömülür', async () => {
  const p = projeYap('Tek'), k = p.sayfalar[0].tasarim;
  p.dosyalar['resimler/a.png'] = new Uint8Array([1, 2, 3]);
  const r = M.yeni(k, 'resim'); r.oz.kaynak = 'resimler/a.png'; M.ekle(k, r, 'sayfa'); const d = M.yeni(k, 'dugme'); M.ekle(k, d, 'sayfa');
  p.sayfalar[0].bloklar.blocks.blocks.push(blok('olay_bilesen', { B: d.ad, O: 'click' }, { DO: { block: blok('kod_js', { K: 'document.title = "</script>";' }) } }));
  const { html } = await tekHtml(p, kitaplik);
  assert.ok(!/(src|href)="(?!data:|#)[^"]*\.(png|css|js)"/.test(html), html.slice(0, 1500));
  assert.ok(html.includes('data:image/png;base64,AQID')); assert.equal(html.match(/<\/script>/g).length, html.match(/<script>/g).length);
  await assert.rejects(tekHtml(ornek().p, kitaplik), /tek dosyaya sığmaz/);
});

test('koda çevir: kopya proje aynı siteyi üretir, bloklar gider', () => {
  const { p } = ornek(), k = kodaCevir(p);
  assert.equal(k.mod, 'kod'); assert.notEqual(k.kimlik, p.kimlik); assert.ok(k.dosyalar['index.html'].includes('Merhaba'));
  const r = derle(k); assert.ok(r.gerek.kamera && r.gerek.kart && r.gerek.algilayici.has('vucut'));
  assert.ok(!k.dosyalar['index.js'].includes('bloklardan yazar'), k.dosyalar['index.js'].slice(0, 200));
  assert.ok(r.gerek.yazitipi.length === derle(p).gerek.yazitipi.length);
});

test('ad değişince bloklarda, elle kodda ve ek dosyalarda da değişir', () => {
  const { p, s, dugme } = ornek(); const eski = dugme.ad;
  p.dosyalar['ek.js'] = `${eski}.hidden = true; const x = "${eski}"; ${eski}2.a = 1; document.querySelector("#${eski}");`; p.dosyalar['ek.css'] = `#${eski} { color: red } #${eski}2 { color: blue }`;
  dugme.ad = 'lamba'; adYansit(p, s, eski, 'lamba');
  const b = s.bloklar.blocks.blocks[0]; assert.equal(b.fields.B, 'lamba'); assert.equal(b.inputs.DO.block.fields.K, 'lamba.textContent = "Açıldı";');
  assert.equal(p.dosyalar['ek.js'], `lamba.hidden = true; const x = "${eski}"; ${eski}2.a = 1; document.querySelector("#lamba");`);
  assert.equal(p.dosyalar['ek.css'], `#lamba { color: red } #${eski}2 { color: blue }`);
  assert.deepEqual(derle(p).sorunlar, []); assert.ok(bilesenHaritasi(s).has('lamba'));
});

test('dosya yolları temiz ve çakışmasız', () => {
  const p = projeYap('a');
  assert.equal(dosyaYolu(p, 'Şirin Kedi Resmi.PNG', 'image/png'), 'resimler/sirin-kedi-resmi.png');
  p.dosyalar['resimler/sirin-kedi-resmi.png'] = new Uint8Array(1);
  assert.equal(dosyaYolu(p, 'şirin kedi resmi.png', 'image/png'), 'resimler/sirin-kedi-resmi-2.png');
  assert.equal(dosyaYolu(p, '???.mp3', 'audio/mpeg'), 'sesler/dosya.mp3');
});

test('bozuk ya da yabancı proje dosyası açıklamayla geri çevrilir', () => {
  assert.throws(() => projeDuzelt({}), /AFİ Web Stüdyo projesi değil/); assert.throws(() => projeDuzelt({ afiWeb: 99 }), /daha yeni bir sürümüyle yapılmış/); assert.throws(() => projeDuzelt({ afiWeb: 99, surum: '1.4.0' }), /sürümüyle \(1\.4\.0\) yapılmış/); assert.throws(() => projeDuzelt({ afiWeb: 99, surum: '<b>' }), /sürümüyle yapılmış/);
  const p = projeDuzelt({ afiWeb: 1, ad: 'x' }); assert.equal(p.sayfalar.length, 1); assert.deepEqual(p.pozlar, { vucut: [], el: [], yuz: [] });
  const bos = projeDuzelt({ afiWeb: 1, ad: 'x', sayfalar: [{ dosya: 'index.html', baslik: 'x', tasarim: M.kokYap(), bloklar: {} }] }); assert.deepEqual(bos.sayfalar[0].bloklar.blocks.blocks, [], '0.1 sürümünde bütün blokları silinmiş sayfa');
});

test('ek.js içindeki yazım hatası dosyası ve satırıyla bildirilir', () => {
  const p = projeYap('h'); p.dosyalar['ek.js'] = 'let a = 1;\nlet b = (2;\n';
  const s = derle(p).sorunlar; assert.equal(s.length, 1); assert.equal(s[0].dosya, 'ek.js'); assert.equal(s[0].satir, 2, JSON.stringify(s));
});

test('döngü koruması: satırlar kaymaz, döngüler durur, sıradan kod değişmez', () => {
  const k = 'let i = 0;\nwhile (true) i++;\nfor (const a of [1,2]) {\n  i += a;\n}\ndo { i--; } while (i > 0)\nfor (let j = 0; j < 3; j++) for (let l = 0; l < 3; l++) i++;\n', y = bekciEkle(k);
  assert.equal(y.split('\n').length, k.split('\n').length);
  assert.equal(y.match(/__bekci\(\)/g).length, 5);
  new Function('__bekci', y);
  assert.equal(bekciEkle('const a = 1;'), 'const a = 1;'); assert.equal(bekciEkle('while ('), 'while (');
  let n = 0; assert.throws(() => new Function('__bekci', y)(() => { if (++n > 50) throw new Error('SONSUZ_DONGU'); }), /SONSUZ_DONGU/);
});

test('tarayıcı hataları Türkçe anlatılır', () => {
  for (const [h, b] of [['Uncaught Error: SONSUZ_DONGU', /hiç bitmediği/], ['Uncaught ReferenceError: pua is not defined', /"pua" diye bir şey tanımlı değil/], ["Uncaught TypeError: Cannot read properties of null (reading 'textContent')", /Olmayan bir şeyin "textContent"/], ['Uncaught TypeError: foo.bar is not a function', /"foo.bar" bir işlev değil/], ['Uncaught Error: Kendi hatam', /^Kendi hatam$/]]) assert.match(hataTurkce(h), b);
});

test('sürüm numarası tek yerden gelir: değişiklikler, kitaplık ve zip aynı sürümü yazar', async () => {
  const kok = new URL('../../', import.meta.url), { version } = JSON.parse(readFileSync(new URL('package.json', kok), 'utf8')), l = surumleriOku(readFileSync(new URL('DEGISIKLIKLER.md', kok), 'utf8'));
  assert.equal(l[0].surum, version, 'DEGISIKLIKLER.md en üstte bu sürümü anlatır'); assert.ok(l.every((x) => /^\d+\.\d+\.\d+$/.test(x.surum) && x.tarih && x.maddeler.length && x.maddeler.every((m) => m.ad && m.yazi)));
  assert.ok(readFileSync(new URL('kutuphane/afi.js', kok), 'utf8').includes(`"${version}"`), 'npm run paketle'); assert.equal(JSON.parse(readFileSync(new URL('package-lock.json', kok), 'utf8')).packages[''].version, version);
  for (const f of ['kilavuz.html', 'README.md', 'BENIOKU.txt']) { const m = readFileSync(new URL(f, kok), 'utf8'); assert.ok(m.includes(`AFI-Web-Studyo-Kurulum-${version}.exe`), f); assert.deepEqual([...m.matchAll(/(?:Kurulum|studyo)-(\d+\.\d+\.\d+)\.(?:exe|zip)/g)].filter((x) => x[1] !== version), [], f); }
  const z = unzipSync((await zipYap(ornek().p, kitaplik)).veri), b = JSON.parse(strFromU8(z[PROJE_DOSYASI])); assert.match(strFromU8(z['BENIOKU.txt']), /AFİ Web Stüdyo \S+ ile yapıldı\./); assert.ok(b.surum); assert.equal(b.afiWeb, 2);
  assert.equal(projeDuzelt({ afiWeb: 1, ad: 'eski' }).ad, 'eski', 'önceki sürümün projesi açılır');
  // Kılavuzda ve yeniliklerde yazan sayılar doğru
  const k = readFileSync(new URL('kilavuz.html', kok), 'utf8'), y = readFileSync(new URL('DEGISIKLIKLER.md', kok), 'utf8'); for (const m of [k, y]) { assert.ok(m.includes(`${HAZIR_BOLUMLER.length} hazır bölüm`)); assert.match(m, new RegExp(`${Object.keys(PALETLER).length} (hazır )?renk takımı ve ${Object.keys(YAZITIPLERI).length} yazı tipi`)); } assert.equal(SITELER.length, 9, 'kılavuz "dokuz hazır site" diyor'); assert.equal(HAZIR_BOLUMLER.filter((h) => h.bloklar).length, 7, 'yenilikler "yedisi bloklarıyla" diyor');
});

test('geçmiş: proje parçalara ayrılır ve aynen geri kurulur; aynı resim bir kez saklanır', async () => {
  const { p } = ornek(); p.dosyalar['resimler/a.png'] = new Uint8Array(5000).fill(7); p.dosyalar['resimler/b.png'] = new Uint8Array(5000).fill(7); p.dosyalar['uzun.svg'] = '<svg>'.repeat(900); p.dosyalar['kisa.txt'] = 'ğüş';
  const a = parcala(p); assert.equal(a.icerik.size, 3, 'gövde, bir resim, bir uzun dosya'); const g = await birlestir(a.govde, async (o) => a.icerik.get(o)); const { degisim, ...asil } = p; void degisim; assert.deepEqual(g, asil);
  p.degisim += 5000; assert.equal(parcala(p).govde, a.govde, 'yalnızca saat değişince yeni hâl sayılmaz'); p.ad = 'Başka'; assert.notEqual(parcala(p).govde, a.govde);
  await assert.rejects(birlestir(a.govde, async (o) => (o === a.govde ? a.icerik.get(o) : undefined)), /geçmişte yok/);
  assert.notEqual(ozet('ab'), ozet('ba')); assert.notEqual(ozet('a'), ozet(new Uint8Array([97])));
});

test('geçmiş dolunca yeniler sık, eskiler seyrek kalır', () => {
  const simdi = 1e12, l = []; for (let i = 200; i >= 0; i--) l.push({ no: 200 - i, zaman: simdi - i * 180000 });
  let k = []; for (const x of l) { k.push(x); const g = new Set(seyrelt(k, 24, x.zaman)); k = k.filter((y) => !g.has(y)); }
  assert.equal(k.length, 24); assert.equal(k[0].no, 0); assert.equal(k.at(-1).no, 200); assert.ok(k.filter((x) => simdi - x.zaman < 1800000).length >= 5, 'son yarım saatten en az beş hâl'); assert.ok(k.filter((x) => simdi - x.zaman > 7200000).length >= 5, 'iki saatten eskilerden de kalır'); assert.deepEqual(seyrelt(k, 24), []);
});
