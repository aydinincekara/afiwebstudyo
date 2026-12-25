// Başlangıç sayfası, sürüm numarası ve proje geçmişi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ac, olana } from '../yardimci/tarayici.mjs';
import { SITELER, SABLONLAR } from '../../kaynak/studyo/sablonlar.js';

const EKRAN = process.env.EKRAN, { version: surum } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const menu = (s, ad) => s.locator('.acilir button', { hasText: ad }).click();
const gecmisAc = async (s) => { await s.click('#proje-adi'); await menu(s, 'Geçmiş'); await s.locator('.gecmis-resim iframe').waitFor(); };
const kapaklar = (s) => s.evaluate(() => AFI_STUDYO.S.proje.sayfalar[0].tasarim.cocuklar.map((x) => x.ad));

test('hazır siteler resimleriyle listelenir; resim üstüne gelince sonuna kadar kayar', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    assert.equal(await s.locator('.site').count(), SITELER.length); assert.equal(await s.locator('.sablon').count(), SABLONLAR.length); assert.equal(await s.locator('#projelerim').isVisible(), false);
    for (const g of await s.locator('.site img').all()) { await g.scrollIntoViewIfNeeded(); await olana(s, (e) => e.complete && e.naturalWidth === 768 && e.naturalHeight >= 576, await g.elementHandle()); }
    const g = s.locator('[data-sablon="yarisma"]'), kay = (id) => s.evaluate((x) => { const i = document.querySelector(`[data-sablon="${x}"] img`), k = i.parentElement; return { alt: Math.round(i.getBoundingClientRect().bottom - k.getBoundingClientRect().bottom), ust: Math.round(i.getBoundingClientRect().top - k.getBoundingClientRect().top) }; }, id); void g;
    assert.equal((await kay('kisisel')).ust, 0); await s.locator('[data-sablon="kisisel"]').hover(); await s.waitForFunction(() => { const i = document.querySelector('[data-sablon="kisisel"] img'); return Math.abs(i.getBoundingClientRect().bottom - i.parentElement.getBoundingClientRect().bottom) < 1; }, null, { timeout: 12000 });
    await s.locator('#k-surum').hover(); await s.waitForFunction(() => { const i = document.querySelector('[data-sablon="kisisel"] img'); return Math.abs(i.getBoundingClientRect().top - i.parentElement.getBoundingClientRect().top) < 1; }); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('Projelerim: küçük resim kod çalıştırmaz, dışarı istek yollamaz; ad değişir, çoğalır, silinir', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await s.click('[data-sablon="sergi"]'); await t.bekle(600); await s.evaluate(() => { const c = AFI_STUDYO.S.proje.sayfalar[0].tasarim.cocuklar; c.unshift({ ad: 'parca', tur: 'htmlParcasi', oz: { kod: '<img src="yok.png" onerror="window.parent.__kotu = 1"><img src="https://disari.example/a.png"><meta http-equiv="refresh" content="0;url=https://disari.example/"><scr' + 'ipt>window.parent.__kotu = 2</scr' + 'ipt>' }, stil: {} }); });
    await s.click('#marka'); const f = s.frameLocator('.proje-resim iframe'); await f.locator('h1').waitFor(); assert.equal(await f.locator('h1').textContent(), 'Güneşle basılan'); await olana(s, () => { const d = document.querySelector('.proje-resim iframe').contentDocument; return [...d.images].filter((x) => x.src.startsWith('blob:')).length === 6; });
    assert.equal(await f.locator('body').evaluate((e) => getComputedStyle(e.querySelector('h1')).fontFamily.includes('Young Serif')), true); await t.bekle(500); assert.equal(await s.evaluate(() => window.__kotu), undefined); assert.deepEqual(t.disari, []); assert.equal(await s.locator('.proje-resim').evaluate((e) => e.inert), true);
    const r = await s.locator('.proje-resim').boundingBox(), c = await s.locator('.proje-resim iframe').boundingBox(); assert.ok(Math.abs(r.width - c.width) < 1.5 && Math.abs(r.height - c.height) < 2, JSON.stringify([r, c]));
    const is = async (ad) => { await s.locator('.proje .ikon').first().click(); await menu(s, ad); };
    await is('Adını değiştir'); await s.keyboard.press('Control+A'); await s.keyboard.type('Bahar sergisi'); await s.keyboard.press('Enter'); await olana(s, () => document.querySelector('.proje b').textContent === 'Bahar sergisi'); await is('Çoğalt'); await olana(s, () => document.querySelectorAll('.proje').length === 2);
    assert.equal(await s.locator('.proje b').allTextContents().then((l) => l.sort().join()), 'Bahar sergisi,Bahar sergisi (kopya)'); if (EKRAN) await s.screenshot({ path: `${EKRAN}/b-projeler.png` });
    for (let i = 1; i >= 0; i--) { await is('Sil'); await s.locator('.pencere .tehlike').click(); await olana(s, (n) => document.querySelectorAll('.proje').length === n, i); } assert.equal(await s.locator('#projelerim').isVisible(), false);
    // Resme tıklamak da projeyi açar; çok proje olunca son sekizi görünür
    await s.evaluate(async () => { const v = await new Promise((r) => { const i = indexedDB.open('afi-web-studyo', 1); i.onsuccess = () => r(i.result); }), d = v.transaction('projeler', 'readwrite').objectStore('projeler'); for (let i = 0; i < 11; i++) d.put({ ...AFI_STUDYO.sablondan('kisisel', `Proje ${i}`), kimlik: `p${i}`, degisim: 1e12 + i }); }); await s.reload(); await olana(s, () => document.querySelectorAll('.proje').length === 8); await s.locator('#proje-hepsi', { hasText: 'Bütün projeleri göster (11)' }).click(); await olana(s, () => document.querySelectorAll('.proje').length === 11);
    await s.locator('.proje-resim').first().click({ force: true }); await olana(s, () => AFI_STUDYO.S.proje?.ad === 'Proje 10'); assert.deepEqual(t.hatalar.filter((h) => !/yok\.png|Content Security|disari\.example|Blocked script execution in 'about:srcdoc'/.test(h)), []);
  } finally { await t.kapat(); }
});

test('sürüm numarası her yerde aynı; yenilikler açılır; güncellemeden sonra bir kez haber verir', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    assert.equal(await s.locator('#k-surum').textContent(), `Sürüm ${surum}`); await t.bekle(300); assert.equal(await s.locator('.bildirim').count(), 0, 'ilk açılışta güncellendi denmez');
    await s.click('#k-surum'); assert.match(await s.locator('.yenilikler h3').first().textContent(), new RegExp(`^Sürüm ${surum.replaceAll('.', '\\.')}`)); assert.ok(await s.locator('.yenilikler .surum').count() >= 3); await s.keyboard.press('Escape');
    await s.click('[data-sablon="kisisel"]'); await olana(s, () => AFI_STUDYO.S.proje); assert.equal(await s.locator('#u-surum').textContent(), surum); await s.click('#diger'); assert.match(await s.locator('.acilir button', { hasText: 'Yenilikler' }).textContent(), new RegExp(`Sürüm ${surum.replaceAll('.', '\\.')}`)); await s.keyboard.press('Escape');
    await s.keyboard.press('Control+S'); await olana(s, (v) => AFI_STUDYO.S.proje.surum === v && AFI_STUDYO.S.proje.afiWeb === 2, surum); await s.click('#marka'); await s.locator('.proje').waitFor();
    // 0.1 sürümünden gelen: kayıtlı projesi var, sürüm bilgisi yok
    await s.evaluate(() => localStorage.removeItem('afi-web:surum')); await s.reload(); await s.locator('.bildirim', { hasText: `Stüdyo ${surum} sürümüne güncellendi.` }).waitFor(); await s.locator('.bildirim button', { hasText: 'Yenilikleri gör' }).click(); await s.locator('.yenilikler').waitFor(); await s.reload(); await s.locator('.proje').waitFor(); await t.bekle(400); assert.equal(await s.locator('.bildirim').count(), 0, 'ikinci kez söylenmez'); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('geçmiş: ad verilen hâle dönülür, vazgeçilir, kopyası açılır; silinen sayfa geri gelir', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await s.click('[data-sablon="hikaye"]'); await olana(s, () => AFI_STUDYO.tasarimci.belge?.querySelector('h1')); await gecmisAc(s); await s.fill('.gecmis-sakla input', 'Bitmiş hâli'); await s.keyboard.press('Enter'); await s.locator('.gecmis-liste b', { hasText: 'Bitmiş hâli' }).waitFor(); assert.equal(await s.locator('.gecmis-liste button').count(), 2, 'aynı hâl iki kez saklanmaz, adı değişir'); await s.keyboard.press('Escape');
    // Seçili bileşenle projeden çıkıp geri dön: hata olmaz, aynı sekme ve sayfa açılır
    await s.click('#sayfa-sec'); await menu(s, 'magara.html'); await t.bekle(300); await s.evaluate(() => AFI_STUDYO.tasarimci.sec('anahtariAl')); await s.click('#marka'); await s.locator('.proje-ac').click(); await olana(s, () => AFI_STUDYO.S.proje && AFI_STUDYO.tasarimci.belge?.querySelector('h1')?.textContent === 'Suyun ışıdığı yer'); assert.deepEqual(await s.evaluate(() => [AFI_STUDYO.S.sekme, AFI_STUDYO.S.sayfa]), ['tasarim', 3]); await s.click('#sayfa-sec'); await menu(s, 'index.html'); await t.bekle(300); assert.deepEqual(t.hatalar, []);
    // Sayfa sil, bölüm sil
    await s.click('#sayfa-sec'); await menu(s, 'sabah.html'); await t.bekle(300); await s.click('#sayfa-sec'); await menu(s, 'Sayfayı sil'); assert.match(await s.locator('.pencere p').textContent(), /geçmişinden dönebilirsin/); await s.locator('.pencere .tehlike').click(); await olana(s, () => AFI_STUDYO.S.proje.sayfalar.length === 5); await s.click('#sayfa-sec'); await menu(s, 'index.html'); await t.bekle(300);
    await s.evaluate(() => { AFI_STUDYO.tasarimci.sec('sahne'); AFI_STUDYO.tasarimci.sil(); }); await olana(s, () => AFI_STUDYO.S.proje.sayfalar[0].tasarim.cocuklar.length === 1); await gecmisAc(s); await s.locator('.gecmis-liste button', { hasText: 'Bitmiş hâli' }).click(); await olana(s, () => document.querySelector('.gecmis-resim iframe')?.contentDocument?.querySelector('h1')?.textContent === 'Fenerdeki ışık'); assert.match(await s.locator('.gecmis-bilgi').textContent(), /“Bitmiş hâli”, .*6 sayfa, \d+ bileşen, \d+ blok/); if (EKRAN) await s.screenshot({ path: `${EKRAN}/b-gecmis.png` });
    await s.locator('.pencere .dugme', { hasText: 'Bu hâline dön' }).click(); await olana(s, () => AFI_STUDYO.S.proje.sayfalar.length === 6); assert.deepEqual(await kapaklar(s), ['sahne', 'metin']); assert.equal(await s.evaluate(() => AFI_STUDYO.S.sekme), 'tasarim'); await olana(s, () => { const b = AFI_STUDYO.tasarimci.belge?.getElementById('sahne'); return b && getComputedStyle(b).backgroundImage.includes('blob:'); }, null, { ne: 'resimler de geri geldi' });
    await s.locator('.bildirim button', { hasText: 'Vazgeç' }).click(); await olana(s, () => AFI_STUDYO.S.proje.sayfalar.length === 5); const kimlik = await s.evaluate(() => AFI_STUDYO.S.proje.kimlik);
    await gecmisAc(s); await s.locator('.gecmis-liste button', { hasText: 'Bitmiş hâli' }).click(); await t.bekle(200); await s.locator('.pencere .dugme', { hasText: 'Kopya olarak aç' }).click(); await olana(s, (k) => AFI_STUDYO.S.proje.kimlik !== k, kimlik); assert.equal(await s.evaluate(() => AFI_STUDYO.S.proje.ad), 'Dallanan hikâye (Bitmiş hâli)'); assert.equal(await s.evaluate(() => AFI_STUDYO.S.proje.sayfalar.length), 6);
    // Projeyi silince geçmişi de gider
    await s.click('#marka'); await olana(s, () => document.querySelectorAll('.proje').length === 2); for (let i = 1; i >= 0; i--) { await s.locator('.proje .ikon').first().click(); await menu(s, 'Sil'); await s.locator('.pencere .tehlike').click(); await olana(s, (n) => document.querySelectorAll('.proje').length === n, i); }
    await olana(s, () => new Promise((r) => { const i = indexedDB.open('afi-web-gecmis', 1); i.onsuccess = () => { const x = i.result.transaction(['anlar', 'icerik']), a = x.objectStore('anlar').count(), b = x.objectStore('icerik').count(); x.oncomplete = () => { i.result.close(); r(a.result === 0 && b.result === 0); }; }; }), null, { ne: 'geçmiş boşaldı' }); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});
