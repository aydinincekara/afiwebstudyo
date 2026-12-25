// Tasarım yüzeyi: sahnede serbest yerleştirme, kaplar, klavye, sayfalar, resim yükleme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, olana, surukle } from '../yardimci/tarayici.mjs';

const EKRAN = process.env.EKRAN;
async function kur() {
  const t = await ac(), s = t.sayfa; await s.click('#k-yeni'); await s.keyboard.press('Enter'); await olana(s, () => AFI_STUDYO.S.sekme === 'tasarim' && AFI_STUDYO.tasarimci.belge?.getElementById('afi-stil')?.textContent.length > 100);
  const sayfaIci = (fn, a) => s.evaluate(([f, x]) => new Function('S', 'T', 'a', `const kok = S.proje.sayfalar[S.sayfa].tasarim; const bul = (ad, d = kok) => d.ad === ad ? d : (d.cocuklar || []).map((c) => bul(ad, c)).find(Boolean); return ${f}`)(AFI_STUDYO.S, AFI_STUDYO.tasarimci, x), [fn, a]);
  const yer = (ad, ox = 0.5, oy = 0.5) => s.evaluate(([a, x, y]) => { const r = AFI_STUDYO.tasarimci.oge(a).getBoundingClientRect(), u = document.querySelector('.yuzey-ust').getBoundingClientRect(), o = AFI_STUDYO.tasarimci.olcek; return { x: u.x + (r.x + r.width * x) * o, y: u.y + (r.y + r.height * y) * o }; }, [ad, ox, oy]);
  const arac = async (tur) => { const l = s.locator(`.arac[data-tur="${tur}"]`); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const cek = async (ad) => { if (EKRAN) await s.screenshot({ path: `${EKRAN}/t-${ad}.png` }); };
  return { t, s, sayfaIci, yer, arac, cek };
}

test('sahne: bırakılan yerde durur, hizalanır, oklarla kayar, köşesinden büyür, kaba taşınır', async () => {
  const { t, s, sayfaIci, yer, arac, cek } = await kur();
  try {
    await s.locator('.arac[data-tur="sahne"]').dblclick(); await surukle(s, await arac('simge'), await yer('sahne1', 0.3, 0.4)); await t.bekle(80);
    let y = await sayfaIci('bul("simge1").yer'); assert.ok(Math.abs(y.x + y.w / 2 - 30) < 2 && Math.abs(y.y + y.h / 2 - 40) < 2.5, JSON.stringify(y));
    await surukle(s, await arac('dugme'), await yer('sahne1', 0.7, 0.8)); await t.bekle(80);
    // Simgenin orta çizgisine yakın bırakılan düğme ona hizalanır
    const p = await yer('dugme1'), h = await yer('sahne1', 0.7, 0.4); await s.mouse.move(p.x, p.y); await s.mouse.down(); await s.mouse.move(h.x, h.y + 3, { steps: 12 }); await cek('hiza'); assert.ok(await s.locator('.cizgiler .yat').count(), 'hizalama çizgisi'); await s.mouse.up(); await t.bekle(80);
    y = await sayfaIci('[bul("simge1").yer, bul("dugme1").yer]'); assert.ok(Math.abs(y[0].y + y[0].h / 2 - (y[1].y + y[1].h / 2)) < 0.01, 'ortalar aynı hizada');
    // Klavye: ok yarım, Ctrl+ok beş adım, Shift+ok boyut
    const x0 = y[1].x; await s.keyboard.press('ArrowRight'); await s.keyboard.press('ArrowRight'); await s.keyboard.press('Control+ArrowLeft'); await s.keyboard.press('Shift+ArrowRight'); y = await sayfaIci('bul("dugme1").yer'); assert.ok(Math.abs(y.x - (x0 - 4)) < 0.01 && y.w === 18.5, JSON.stringify([x0, y]));
    // Köşeden büyüt
    const k = await s.locator('.tut-gd').boundingBox(); await surukle(s, { x: k.x + 7, y: k.y + 7 }, { x: k.x + 67, y: k.y + 37 }); await t.bekle(80); const b = await sayfaIci('bul("dugme1").yer'); assert.ok(b.w > y.w + 4 && b.h > y.h + 4 && b.x === y.x, JSON.stringify([y, b])); await cek('sahne');
    // Sahneden çıkarıp sayfaya bırak: yeri silinir, sıraya girer
    await s.locator('.arac[data-tur="kutu"]').scrollIntoViewIfNeeded(); await sayfaIci('T.sec("sayfa")'); await s.locator('.arac[data-tur="baslik"]').dblclick(); await sayfaIci('T.oge("baslik1").scrollIntoView({ block: "center" })'); await t.bekle(100); await sayfaIci('T.sec("simge1")'); await surukle(s, await yer('simge1'), await yer('baslik1', 0.3, 0.95)); await t.bekle(100);
    assert.deepEqual(await sayfaIci('kok.cocuklar.map((c) => c.ad)'), ['sahne1', 'baslik1', 'simge1']); assert.equal(await sayfaIci('"yer" in bul("simge1")'), false);
    for (let i = 0; i < 3; i++) await s.keyboard.press('Control+Z'); await s.keyboard.press('Control+Y'); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('hazır bölüm, iç içe kap, kopyala-yapıştır, çoğalt, sil', async () => {
  const { t, s, sayfaIci, yer, arac, cek } = await kur();
  try {
    await s.locator('.bolum-grubu summary', { hasText: 'İçerik' }).click(); await s.locator('.bolum-karti', { hasText: 'Üç kutu' }).dblclick(); await t.bekle(200); await cek('bolum'); assert.equal(await sayfaIci('kok.cocuklar[0].cocuklar[1].cocuklar.length'), 3);
    const kutu = await sayfaIci('kok.cocuklar[0].cocuklar[1].cocuklar[1].ad'); await surukle(s, await arac('dugme'), await yer(kutu, 0.5, 0.88)); await t.bekle(80); assert.equal(await sayfaIci(`bul("${kutu}").cocuklar.at(-1).ad`), 'dugme1', 'düğme ortadaki kutunun sonuna girdi');
    await s.keyboard.press('Escape'); assert.equal(await sayfaIci('T.secili'), kutu); await s.keyboard.press('Control+C'); await s.keyboard.press('Control+V'); await t.bekle(80); const l = await sayfaIci('kok.cocuklar[0].cocuklar[1].cocuklar.map((c) => c.ad)'); const adlar = await sayfaIci('JSON.stringify([...(function* g(d) { yield d.ad; for (const c of d.cocuklar || []) yield* g(c); })(kok)])').then(JSON.parse); assert.equal(new Set(adlar).size, adlar.length, 'adlar benzersiz'); assert.ok(l.length >= 3);
    await s.keyboard.press('Delete'); await s.keyboard.press('Control+D'); await t.bekle(60); assert.equal(await s.locator('.secim').isVisible(), true); await sayfaIci(`T.sec("${kutu}")`); await s.locator('.panel-bas [aria-label="Sil"]').click(); assert.equal(await sayfaIci(`!!bul("${kutu}")`), false); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('görünüm: renk, ölçü ve elle CSS sayfaya ve kod aynasına yansır; tema değişir', async () => {
  const { t, s, sayfaIci, cek } = await kur();
  try {
    await s.locator('.arac[data-tur="baslik"]').dblclick(); const stil = (p) => sayfaIci(`T.belge.defaultView.getComputedStyle(T.oge("baslik1"))["${p}"]`);
    await s.locator('.oz', { hasText: 'Yazı rengi' }).locator('[aria-label="Tema: ana renk"]').click(); assert.equal(await stil('color'), 'rgb(48, 72, 240)'); await s.locator('[data-anahtar="st-boyut"]').fill('52'); assert.equal(await stil('fontSize'), '52px'); assert.match(await s.locator('.ayna').textContent(), /color: var\(--ana\);[\s\S]*font-size: min\(52px, 13vw\)/);
    await s.locator('[data-anahtar="st-css"]').click(); await s.locator('.kod-pencere .cm-content').waitFor(); await t.bekle(80); await s.keyboard.insertText('letter-spacing: 3px;'); await s.keyboard.press('Control+Enter'); await t.bekle(150); assert.equal(await stil('letterSpacing'), '3px'); await cek('gorunum');
    await s.locator('.oz', { hasText: 'Yazı boyutu' }).locator('.oz-sifir').click(); assert.notEqual(await stil('fontSize'), '52px'); await sayfaIci('T.sec("sayfa")'); await s.locator('.paletler button', { hasText: 'Nar' }).click(); assert.equal(await stil('color'), 'rgb(179, 18, 63)'); await s.locator('.yazitipleri button', { hasText: 'Yuvarlak' }).click(); assert.match(await stil('fontFamily'), /Baloo 2/); await olana(s, () => AFI_STUDYO.tasarimci.belge.fonts.check('700 30px "Baloo 2"'), null, { ne: 'yazı tipi yüklendi' }); await cek('tema'); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('sayfa ekle, bağlantı ver, adını değiştir; fotoğraf küçülür ve konumu silinir', async () => {
  const { t, s, sayfaIci, cek } = await kur();
  try {
    await s.click('#sayfa-sec'); await s.locator('.acilir button', { hasText: 'Yeni sayfa' }).click(); await s.keyboard.press('Control+A'); await s.keyboard.type('Gezi Notlarım'); await s.keyboard.press('Enter'); await olana(s, () => AFI_STUDYO.S.sayfa === 1); assert.equal(await sayfaIci('S.proje.sayfalar[1].dosya'), 'gezi-notlarim.html');
    await s.click('#sayfa-sec'); await s.locator('.acilir button', { hasText: 'index.html' }).click(); await t.bekle(300); await s.locator('.arac[data-tur="baglanti"]').dblclick(); await s.locator('[data-anahtar="oz-adres"]').fill('gezi-notlarim.html'); await s.keyboard.press('Tab');
    await s.click('#sayfa-sec'); await s.locator('.acilir button', { hasText: 'gezi-notlarim' }).click(); await t.bekle(200); await s.click('#sayfa-sec'); await s.locator('.acilir button', { hasText: 'Sayfanın adını' }).click(); await s.keyboard.press('Control+A'); await s.keyboard.type('Gezi'); await s.keyboard.press('Enter'); await t.bekle(200); assert.equal(await sayfaIci('S.proje.sayfalar[0].tasarim.cocuklar[0].oz.adres'), 'gezi.html', 'bağlantı da güncellendi');
    // GPS bilgisi taşıyan büyük fotoğraf
    const jpeg = Buffer.from(await s.evaluate(async () => { const c = new OffscreenCanvas(3000, 1500), x = c.getContext('2d'); x.fillStyle = '#3048F0'; x.fillRect(0, 0, 3000, 1500); return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg' })).arrayBuffer())]; })), exif = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x20]), Buffer.from('Exif\0\0GPSLatitude=41.0082;xx'), Buffer.alloc(3)]).subarray(0, 34), foto = Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)]);
    await s.locator('.arac[data-tur="resim"]').dblclick(); const [sec] = await Promise.all([s.waitForEvent('filechooser'), s.locator('[data-anahtar="oz-kaynak"]').click()]); await sec.setFiles({ name: 'Tatil Fotoğrafı.JPG', mimeType: 'image/jpeg', buffer: foto }); await olana(s, () => Object.keys(AFI_STUDYO.S.proje.dosyalar).some((d) => d.startsWith('resimler/')));
    const r = await s.evaluate(async () => { const [ad, v] = Object.entries(AFI_STUDYO.S.proje.dosyalar).find(([d]) => d.startsWith('resimler/')), b = await createImageBitmap(new Blob([v])); return { ad, w: b.width, gps: new TextDecoder('latin1').decode(v).includes('GPSLatitude') }; }); assert.deepEqual(r, { ad: 'resimler/tatil-fotografi.jpg', w: 1920, gps: false }); await cek('resim');
    await olana(s, () => AFI_STUDYO.tasarimci.oge('resim1')?.naturalWidth === 1920, null, { ne: 'resim yüzeyde görünür' }); await s.click('#sag-dugme'); await olana(s, () => document.querySelector('#o-kagit iframe')?.contentDocument?.querySelector('#resim1')?.naturalWidth === 1920, null, { ne: 'resim önizlemede görünür' }); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('bloklarıyla gelen bölüm: düğmesi hemen çalışır; tabloya Excel\'den yapıştırılır', async () => {
  const { t, s, sayfaIci, cek } = await kur();
  try {
    await s.locator('.bolum-grubu summary', { hasText: 'Etkileşimli' }).click(); await s.locator('.bolum-karti', { hasText: 'Sekmeler' }).dblclick(); await s.locator('.bildirim', { hasText: 'bloklarıyla geldi' }).waitFor(); assert.ok(await sayfaIci('S.proje.sayfalar[0].bloklar.blocks.blocks.length') >= 3); await s.click('#sag-dugme'); await olana(s, () => document.querySelector('#o-kagit iframe')?.contentDocument?.querySelector('.dugme')); await t.bekle(900);
    const f = s.frameLocator('#o-kagit iframe'), gorunen = () => f.locator('[id^="icerik"]').evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => e.id).join()); await f.locator('#sekme2').click(); await t.bekle(150); assert.equal(await gorunen(), 'icerik2'); await f.locator('#sekme3').click(); await t.bekle(150); assert.equal(await gorunen(), 'icerik3'); await s.locator('.bildirim button', { hasText: 'Blokları gör' }).click(); assert.equal(await sayfaIci('S.sekme'), 'blok');
    // Tablo: düzenleyicide hücreye yapıştırılan satırlar tabloyu büyütür
    await s.click('[data-sekme="tasarim"]'); await sayfaIci('T.sec("sayfa")'); await s.locator('.arac[data-tur="tablo"]').scrollIntoViewIfNeeded(); await s.locator('.arac[data-tur="tablo"]').dblclick(); await s.locator('.oz button', { hasText: /[Tt]abloyu düzenle/ }).click(); await s.locator('.tablo-duzen input').first().focus();
    await s.evaluate(() => { const d = new DataTransfer(); d.setData('text/plain', 'Şehir\tNüfus\tBölge\nVan\t1.127.612\tDoğu\nİzmir\t4.493.242\tEge\nKonya\t2.330.024\tİç\nRize\t346.977\tKuzey\n'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }); await t.bekle(150); await cek('tablo'); await s.locator('.pencere footer .ana').click(); await t.bekle(200);
    assert.deepEqual(await sayfaIci('bul(T.secili).oz.satirlar'), [['Şehir', 'Nüfus', 'Bölge'], ['Van', '1.127.612', 'Doğu'], ['İzmir', '4.493.242', 'Ege'], ['Konya', '2.330.024', 'İç'], ['Rize', '346.977', 'Kuzey']]); assert.equal(await sayfaIci('T.belge.querySelectorAll(".tablo tbody tr").length'), 4); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('kendi renklerin: seçilen renkler sayfaya geçer, okunmayan renk için öneri tek tıkla uygulanır', async () => {
  const { t, s, sayfaIci, cek } = await kur();
  try {
    await s.locator('.arac[data-tur="yazi"]').dblclick(); await sayfaIci('T.sec("sayfa")'); await s.locator('.paletler button', { hasText: 'Kendi renklerin' }).click(); const renk = async (ad, v) => { await s.locator('.ozel-dort label', { hasText: ad }).locator('input').evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await t.bekle(80); };
    await renk('Zemin', '#fff0b3'); await renk('Yazı', '#e0c060'); assert.equal(await sayfaIci('T.belge.defaultView.getComputedStyle(T.belge.body).backgroundColor'), 'rgb(255, 240, 179)'); assert.match(await s.locator('.renk-uyari').textContent(), /okun/); await cek('renk'); await s.locator('.renk-uyari .baglanti').first().click(); await t.bekle(120); assert.equal(await s.locator('.renk-uyari').textContent(), ''); assert.notEqual((await sayfaIci('S.proje.tema.renkler.yazi')).toUpperCase(), '#E0C060'); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});
