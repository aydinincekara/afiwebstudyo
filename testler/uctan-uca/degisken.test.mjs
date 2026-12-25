// Değişken ve işlev: pencereyle ad verme, yeniden adlandırma, silme; "eğer" bloğunu genişletme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, olana } from '../yardimci/tarayici.mjs';

const EKRAN = process.env.EKRAN;
test('değişken oluştur, adını değiştir, işlev tanımla ve çağır, "eğer"e "değilse" ekle', async () => {
  const t = await ac(), s = t.sayfa, bolum = (ad) => s.locator('.blocklyToolboxCategory', { hasText: ad }).first().click(), cek = async (ad) => { if (EKRAN) await s.screenshot({ path: `${EKRAN}/g-${ad}.png` }); };
  try {
    await s.click('#k-yeni'); await s.keyboard.press('Enter'); await olana(s, () => AFI_STUDYO.S.sekme === 'tasarim'); await t.bekle(400); await s.click('[data-sekme="blok"]'); await olana(s, () => AFI_STUDYO.blok()); await t.bekle(200);
    await bolum('Değişkenler'); await t.bekle(200); await cek('bos'); await s.locator('.blocklyFlyoutButton').first().click(); await s.locator('.pencere input').waitFor(); await cek('ad'); await s.keyboard.type('en yüksek hız'); await s.keyboard.press('Enter'); await t.bekle(300);
    assert.deepEqual(await s.evaluate(() => AFI_STUDYO.blok().ws.getVariableMap().getAllVariables().map((v) => v.getName())), ['en yüksek hız']); assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getFlyout().getWorkspace().getTopBlocks().length), 4, 'yeni değişkenin blokları listede');
    await s.evaluate(() => { const D = AFI_STUDYO.blok(), v = D.ws.getVariableMap().getAllVariables()[0].getId(); D.blokEkle({ type: 'olay_basla', next: { block: { type: 'deg_ayarla', fields: { V: { id: v } }, inputs: { X: { shadow: { type: 'serbest', fields: { TEXT: '12' } } } } } } }); }); await olana(s, () => /let enYuksekHiz = 0;[\s\S]*enYuksekHiz = 12;/.test(AFI_STUDYO.S.derleme.sayfalar[0].kod), null, { ne: 'Türkçe addan koda uygun ad' });
    // Açılır listeden adını değiştir
    const p = await s.evaluate(() => { const r = AFI_STUDYO.blok().ws.getAllBlocks().find((b) => b.type === 'deg_ayarla').getField('V').getSvgRoot().getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); await s.mouse.click(p.x, p.y); await t.bekle(200); await cek('liste'); const secenek = await s.locator('.blocklyDropDownDiv .blocklyMenuItem').allTextContents(); assert.ok(secenek.some((x) => /Adını değiştir/.test(x)) && secenek.some((x) => /değişkenini sil/.test(x)), secenek.join('|'));
    await s.locator('.blocklyMenuItem', { hasText: 'Adını değiştir' }).click(); await s.locator('.pencere input').waitFor(); await s.keyboard.press('Control+A'); await s.keyboard.type('rekor'); await s.keyboard.press('Enter'); await olana(s, () => /rekor = 12;/.test(AFI_STUDYO.S.derleme.sayfalar[0].kod));
    // İşlev: tanımla, çağır
    await s.evaluate(() => { const D = AFI_STUDYO.blok(); D.blokEkle({ type: 'procedures_defnoreturn', fields: { NAME: 'ışığı yak' }, inputs: { STACK: { block: { type: 'kart_dijital', fields: { PIN: '13', T: 'ac' } } } } }); }); await bolum('İşlevler'); await t.bekle(250); await cek('islev'); assert.ok(await s.evaluate(() => AFI_STUDYO.blok().ws.getFlyout().getWorkspace().getTopBlocks().some((b) => b.type === 'procedures_callnoreturn' && b.getProcedureCall() === 'ışığı yak')), 'çağırma bloğu listede');
    await s.evaluate(() => { const D = AFI_STUDYO.blok(), k = D.ws.getAllBlocks().find((b) => b.type === 'deg_ayarla'), c = D.blokEkle({ type: 'procedures_callnoreturn', extraState: { name: 'ışığı yak' } }); k.nextConnection.connect(c.previousConnection); }); await olana(s, () => /function isigiYak\(\) \{\n {2}afi\.kart\.dijitalYaz\(13, true\);\n\}[\s\S]*isigiYak\(\);/.test(AFI_STUDYO.S.derleme.sayfalar[0].kod), null, { ne: 'işlev kodu' });
    // "eğer" bloğunun dişlisi
    await s.evaluate(() => { const D = AFI_STUDYO.blok(); D.ws.clear(); D.blokEkle({ type: 'controls_if' }); }); await t.bekle(150); const d = await s.evaluate(() => { const r = AFI_STUDYO.blok().ws.getAllBlocks()[0].getSvgRoot().querySelector('.blocklyIconGroup').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); await s.mouse.click(d.x + d.width / 2, d.y + d.height / 2); await t.bekle(500); await cek('disli'); assert.match(await s.evaluate(() => [...document.querySelectorAll('.blocklyBubbleCanvas')].map((e) => e.textContent).join(' ').replace(/\u00a0/g, ' ')), /değilse eğer/);
    assert.deepEqual(t.hatalar, []);
  } catch (h) { await cek('hata'); throw h; } finally { await t.kapat(); }
});
