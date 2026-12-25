// Elle kod: bloğun içine JavaScript, değişkene ifade, HTML ve CSS yazma; hatalar bloğunu gösterir; koda geçiş.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, olana } from '../yardimci/tarayici.mjs';

const EKRAN = process.env.EKRAN;
const onizleme = (s) => s.frameLocator('#o-kagit iframe');
async function kur(s, id = null) { if (id) await s.click(`[data-sablon="${id}"]`); else { await s.click('#k-yeni'); await s.keyboard.press('Enter'); await olana(s, () => AFI_STUDYO.S.sekme === 'tasarim' && AFI_STUDYO.tasarimci.belge?.getElementById('afi-stil')?.textContent.length > 100); } }
const parca = (s, tur) => s.evaluate((t) => document.querySelector(`.arac[data-tur="${t}"]`).dispatchEvent(new MouseEvent('dblclick', { bubbles: true })), tur);
/** Bloğun üstündeki kod alanına tıklar, pencereye yazar, onaylar. */
async function kodYaz(s, tip, kod, { sira = 0, onay = true } = {}) {
  const p = await s.evaluate(([t, i]) => { const b = AFI_STUDYO.blok().ws.getAllBlocks().filter((x) => x.type === t)[i]; AFI_STUDYO.blok().goster(b.id); const r = b.getField('K').getSvgRoot().getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [tip, sira]);
  await s.mouse.click(p.x, p.y); await s.locator('.kod-pencere .cm-content').waitFor(); await s.waitForTimeout(80); await s.keyboard.press('Control+A'); await s.keyboard.insertText(kod); if (onay) { await s.keyboard.press('Control+Enter'); await s.locator('.kod-pencere').waitFor({ state: 'detached' }); }
}
const blokEkle = (s, tanim) => s.evaluate((t) => AFI_STUDYO.blok().blokEkle(t).id, tanim);
const uretilen = (s) => s.evaluate(() => AFI_STUDYO.S.derleme.sayfalar[0].kod);

test('bloğa JavaScript, değişkene ifade, HTML ve CSS yazılır', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await kur(s); for (const x of ['baslik', 'dugme', 'kutu']) await parca(s, x); await s.evaluate(() => { const k = AFI_STUDYO.S.proje.sayfalar[0].tasarim.cocuklar.find((c) => c.tur === 'dugme'); AFI_STUDYO.tasarimci.sec(k.ad); }); await s.click('[data-sekme="blok"]');
    await blokEkle(s, { type: 'olay_bilesen', fields: { B: 'dugme1', O: 'click' }, next: { block: { type: 'deg_ayarla', fields: { V: { name: 'puan', type: '' } }, inputs: { X: { shadow: { type: 'serbest', fields: { TEXT: '0' } }, block: { type: 'kod_deger', fields: { K: '0' } } } }, next: { block: { type: 'kod_js', fields: { K: '' }, next: { block: { type: 'kod_html', fields: { B: 'kutu1', T: 'yaz', K: '' } } } } } } } });
    await blokEkle(s, { type: 'kod_css', fields: { K: '' } });
    await kodYaz(s, 'kod_deger', 'puan + 5'); await kodYaz(s, 'kod_js', 'for (let i = 0; i < 2; i++) {\n  puan = puan * 2;\n}\nbaslik1.textContent = `Puan ${puan}`;'); await kodYaz(s, 'kod_html', '<b id="kalin">Toplam ${puan}</b>'); await kodYaz(s, 'kod_css', '#kalin {\n  color: rgb(10, 20, 30);\n}');
    await olana(s, () => AFI_STUDYO.S.derleme.dosyalar.get('stil.css').includes('#kalin')); const k = await uretilen(s);
    assert.match(k, /puan = puan \+ 5;/); assert.match(k, /kutu1\.innerHTML = `<b id="kalin">Toplam \$\{puan\}<\/b>`;/); if (EKRAN) await s.screenshot({ path: `${EKRAN}/k-1.png` });
    await t.bekle(900); const f = onizleme(s); await f.locator('#dugme1').click(); assert.equal(await f.locator('#baslik1').textContent(), 'Puan 20'); await f.locator('#dugme1').click(); assert.equal(await f.locator('#kalin').textContent(), 'Toplam 100');
    assert.equal(await f.locator('#kalin').evaluate((e) => getComputedStyle(e).color), 'rgb(10, 20, 30)');

    // Esc pencereyi kapatır; yazılan kod bir dokunuşla geri getirilir
    await kodYaz(s, 'kod_js', 'baslik1.textContent = "vazgeç";', { onay: false }); await s.keyboard.press('Escape'); await s.locator('.kod-pencere').waitFor({ state: 'detached' }); assert.doesNotMatch(await uretilen(s), /vazgeç/); await s.locator('.bildirim', { hasText: 'kaydedilmedi' }).locator('button').click(); await olana(s, () => /vazgeç/.test(AFI_STUDYO.S.derleme.sayfalar[0].kod), null, { ne: 'geri getir' });

    // Yazım hatası: yalnızca o blok atlanır, uyarı bloğun üstünde ve Sorunlar'da
    await kodYaz(s, 'kod_js', 'puan = puan * (2;', { onay: false }); await t.bekle(700); if (EKRAN) await s.screenshot({ path: `${EKRAN}/k-2.png` }); assert.ok(await s.locator('.kod-pencere .cm-lintRange-error').count()); await s.keyboard.press('Control+Enter');
    await olana(s, () => AFI_STUDYO.S.sorunlar.some((x) => x.tur === 'hata' && x.yer.blok)); assert.ok(await s.evaluate(() => !!AFI_STUDYO.blok().ws.getAllBlocks().find((b) => b.type === 'kod_js').warning || AFI_STUDYO.blok().ws.getAllBlocks().find((b) => b.type === 'kod_js').hasIcon('warning')));
    await s.click('[data-panel="sorun"]'); assert.match(await s.locator('#p-sorun .sorun-hata').textContent(), /Elle yazılan kodda hata/); assert.match(await uretilen(s), /kutu1\.innerHTML/);

    // Çalışma hatası: Türkçe anlatılır, tıklayınca bloğu seçilir
    await kodYaz(s, 'kod_js', 'let a = 1;\nolmayanSey.textContent = "x";'); await t.bekle(1100); await f.locator('#dugme1').click(); await s.click('[data-panel="konsol"]'); await s.locator('.konsol-hata').waitFor();
    assert.match(await s.locator('.konsol-hata .konsol-metin').textContent(), /"olmayanSey" diye bir şey tanımlı değil/); await s.locator('.konsol-hata button').click(); if (EKRAN) await s.screenshot({ path: `${EKRAN}/k-3.png` });
    assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getAllBlocks().find((b) => b.pathObject.svgRoot.classList.contains('blocklySelected'))?.type), 'kod_js');

    // Sonsuz döngü sayfayı dondurmaz
    await kodYaz(s, 'kod_js', 'while (true) puan++;'); await t.bekle(1100); await f.locator('#dugme1').click({ noWaitAfter: true, timeout: 9000 }).catch(() => {}); await olana(s, () => [...document.querySelectorAll('.konsol-hata')].some((e) => /hiç bitmediği/.test(e.textContent)), null, { ms: 12000, ne: 'döngü koruması' });
    assert.deepEqual(t.disari, []);
  } finally { await t.kapat(); }
});

test('sağ tık: bloğu koda çevir, geri al; yuvaya elle kod yaz', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await kur(s, 'poz-led'); await olana(s, () => AFI_STUDYO.blok()?.ws.getAllBlocks().length > 5); await t.bekle(400);
    const sagTik = async (tip, metin) => { const p = await s.evaluate((x) => { const b = AFI_STUDYO.blok().ws.getAllBlocks().find((y) => y.type === x), r = b.pathObject.svgPath.getBoundingClientRect(); return { x: r.x + r.width - 8, y: r.y + r.height / 2 - 4 }; }, tip); await s.mouse.click(p.x, p.y, { button: 'right' }); await t.bekle(150); if (EKRAN) await s.screenshot({ path: `${EKRAN}/k-menu-${tip}.png` }); await s.locator('.blocklyMenuItem', { hasText: metin }).click(); await t.bekle(200); };
    const once = await uretilen(s); await sagTik('sayfa_yaz', 'Bu bloğu koda çevir');
    assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getAllBlocks().find((b) => b.type === 'kod_js').getFieldValue('K')), 'durum.textContent = "Işık açık";'); await t.bekle(300); assert.equal((await uretilen(s)).replace(/\s/g, ''), once.replace(/\s/g, ''), 'kod aynı kalır');
    await s.click('#b-geri'); await t.bekle(200); assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getAllBlocks().filter((b) => b.type === 'kod_js').length), 0); assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getTopBlocks().length), 2, 'geri alınca dizi eski hâlinde');
    await sagTik('sayi', 'elle kod yaz'); await s.locator('.kod-pencere .cm-content').waitFor(); await s.keyboard.press('Control+A'); await s.keyboard.type('50 + 25'); await s.keyboard.press('Control+Enter'); await olana(s, () => /ampul\.style\.opacity = \(50 \+ 25\) \/ 100;/.test(AFI_STUDYO.S.derleme.sayfalar[0].kod));
    assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('koda geç: kopya açılır, HTML düzenlenir, önizleme değişir; blok projesi olduğu gibi kalır', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await kur(s, 'poz-led'); await t.bekle(900); await s.click('[data-sekme="kod"]'); await s.locator('.dosya', { hasText: 'index.html' }).click(); if (EKRAN) await s.screenshot({ path: `${EKRAN}/k-4.png` }); await s.click('.koda-gec button'); await s.locator('.pencere .ana').click();
    await olana(s, () => AFI_STUDYO.S.proje.mod === 'kod'); await t.bekle(900); await s.locator('.dosya', { hasText: 'index.html' }).click(); await t.bekle(200);
    await s.evaluate(() => { const v = AFI_STUDYO.S.proje.dosyalar['index.html']; window.__yeni = v.replace('Kolunu kaldır, ışık yansın', 'Elle değişti'); }); await s.click('.kod-duz .cm-content'); await s.keyboard.press('Control+A'); const y = await s.evaluate(() => window.__yeni); await s.keyboard.insertText(y);
    await olana(s, () => document.querySelector('#o-kagit iframe')?.contentDocument?.querySelector('h1')?.textContent === 'Elle değişti', null, { ne: 'önizleme değişti' }); if (EKRAN) await s.screenshot({ path: `${EKRAN}/k-5.png` });
    // Kod projesinde de kamera ve kart çalışır
    await onizleme(s).locator('afi-kamera button').click(); await s.evaluate(() => AFI_STUDYO.kukla.poz('kollarYukarida')); await olana(s, () => AFI_STUDYO.kartPaneli.sanal.aygitlar.get('p13')?.parlaklik === 1);
    await s.click('#marka'); await s.locator('.proje').first().waitFor(); const adlar = await s.locator('.proje b').allTextContents(); assert.deepEqual(adlar.sort(), ['Poz ile ışık', 'Poz ile ışık (kod)']);
    assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});
