// Poz Öğret: kuklayla iki poz öğretilir, tanınır, bloğu eklenir ve kart çalışır. Kamera kapalıyken de açıklama verilir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, olana } from '../yardimci/tarayici.mjs';

const EKRAN = process.env.EKRAN;
test('iki poz öğret, tanıt, bloğa bağla, adını değiştir', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await s.click('#k-yeni'); await s.keyboard.press('Enter'); await olana(s, () => AFI_STUDYO.S.sekme === 'tasarim' && AFI_STUDYO.tasarimci.belge?.getElementById('afi-stil')?.textContent.length > 100);
    for (const x of ['kamera', 'yazi', 'kartDugmesi']) await s.evaluate((y) => document.querySelector(`.arac[data-tur="${y}"]`).dispatchEvent(new MouseEvent('dblclick', { bubbles: true })), x);
    await s.click('[data-sekme="ogret"]');
    const topla = async (ad, kur) => {
      await s.click('.yeni-sinif'); await s.keyboard.press('Control+A'); await s.keyboard.type(ad); await s.keyboard.press('Enter'); await s.evaluate(kur); await t.bekle(700);
      const b = await s.locator('.sinif', { hasText: ad }).locator('.topla').boundingBox(); await s.mouse.move(b.x + 20, b.y + 10); await s.mouse.down(); for (let i = 0; i < 22; i++) { await s.evaluate((j) => { const d = AFI_STUDYO.kukla.d; d.sag[0] += Math.sin(j) * 3; d.sol[0] += Math.cos(j) * 3; }, i); await t.bekle(95); } await s.mouse.up(); await t.bekle(150);
      assert.ok(await s.evaluate((a) => AFI_STUDYO.S.proje.pozlar.vucut.find((p) => p.ad === a).ornekler.length, ad) >= 15, 'en az 15 örnek');
    };
    await topla('Robot', () => { const k = AFI_STUDYO.kukla; k.hedef = null; k.d.sag = [88, 85]; k.d.sol = [88, -85]; }); await topla('Boş duruş', () => AFI_STUDYO.kukla.poz('duz')); if (EKRAN) await s.screenshot({ path: `${EKRAN}/o-1.png` });
    await olana(s, () => /Tanındı: Boş duruş/.test(document.querySelector('.ogret-sonuc').textContent)); await s.evaluate(() => { const k = AFI_STUDYO.kukla; k.hedef = null; k.d.sag = [90, 82]; k.d.sol = [86, -84]; }); await olana(s, () => /Tanındı: Robot/.test(document.querySelector('.ogret-sonuc').textContent)); if (EKRAN) await s.screenshot({ path: `${EKRAN}/o-2.png` });
    // Öğretilene benzemeyen duruş tanınmaz
    await s.evaluate(() => AFI_STUDYO.kukla.poz('kollarYukarida')); await olana(s, () => /benzemiyor/.test(document.querySelector('.ogret-sonuc').textContent), null, { ne: 'yabancı poz tanınmamalı' });
    // Adını değiştir, bloğunu ekle, ışığı bağla
    await s.locator('.sinif', { hasText: 'Robot' }).locator('footer button', { hasText: 'Bloğunu ekle' }).click(); await olana(s, () => AFI_STUDYO.S.sekme === 'blok' && AFI_STUDYO.blok().ws.getAllBlocks().some((b) => b.type === 'poz_olunca')); assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getAllBlocks()[0].getField('P').getText()), '★ Robot');
    await s.evaluate(() => { const D = AFI_STUDYO.blok(), b = D.ws.getAllBlocks()[0], y = D.blokEkle({ type: 'kart_dijital', fields: { PIN: '13', T: 'ac' } }); b.nextConnection.connect(y.previousConnection); }); await t.bekle(400);
    await s.click('[data-sekme="ogret"]'); await s.locator('.sinif-ad', { hasText: 'Robot' }).click(); await s.keyboard.press('Control+A'); await s.keyboard.type('Dansçı'); await s.keyboard.press('Enter'); await t.bekle(300); await s.click('[data-sekme="blok"]'); await t.bekle(500);
    assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getAllBlocks()[0].getField('P').getText()), '★ Dansçı', 'ad blokta da değişti'); await t.bekle(900);
    await s.evaluate(() => { const k = AFI_STUDYO.kukla; k.hedef = null; k.d.sag = [90, 82]; k.d.sol = [86, -84]; }); await olana(s, () => AFI_STUDYO.kartPaneli.sanal.aygitlar.get('p13')?.parlaklik === 1, null, { ne: 'öğretilen poz ışığı yaktı' }); if (EKRAN) await s.screenshot({ path: `${EKRAN}/o-3.png` });
    // Sayaçla çekme: geri sayar, toplar, kendiliğinden durur
    await s.click('[data-sekme="ogret"]'); const once = await s.evaluate(() => AFI_STUDYO.S.proje.pozlar.vucut[1].ornekler.length); await s.locator('.sinif').nth(1).locator('button', { hasText: 'Sayaçla çek' }).click(); await olana(s, () => document.querySelector('.sayac').textContent === '2'); await olana(s, () => document.querySelector('.sayac').hidden, null, { ms: 9000 }); assert.ok(await s.evaluate(() => AFI_STUDYO.S.proje.pozlar.vucut[1].ornekler.length) > once + 10);
    assert.deepEqual(t.hatalar, []); assert.deepEqual(t.disari, []);
  } catch (h) { if (EKRAN) await s.screenshot({ path: `${EKRAN}/o-hata.png` }); throw h; } finally { await t.kapat(); }
});
