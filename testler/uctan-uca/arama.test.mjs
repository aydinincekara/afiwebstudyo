// Blok arama: yazınca listelenir, sürüklenir, Enter ile eklenir, dışarı tıklayınca kapanır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, olana, surukle } from '../yardimci/tarayici.mjs';

test('blok ara, sürükle, Enter ile ekle', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await s.click('[data-sablon="yildiz"]'); await olana(s, () => AFI_STUDYO.blok()?.ws.getAllBlocks().length > 5); await s.evaluate(() => { const b = AFI_STUDYO.blok(); b.ws.clear(); }); await t.bekle(400); assert.deepEqual(await s.evaluate(() => AFI_STUDYO.S.proje.sayfalar[0].bloklar.blocks.blocks), [], 'boş çalışma alanı');
    const liste = () => s.evaluate(() => { const f = AFI_STUDYO.blok().ws.getFlyout(); return f.isVisible() ? f.getWorkspace().getTopBlocks(true).map((b) => b.type) : null; }), bloklar = () => s.evaluate(() => AFI_STUDYO.blok().ws.getAllBlocks(false).filter((b) => !b.isShadow()).map((b) => b.type));
    await s.keyboard.press('Control+F'); assert.equal(await s.evaluate(() => document.activeElement.id), 'blok-ara'); await s.keyboard.type('sağ ok', { delay: 25 }); await olana(s, () => AFI_STUDYO.blok().aramaAcik); await t.bekle(120); assert.deepEqual(await liste(), ['olay_tus', 'tus_basili']); assert.equal(await s.evaluate(() => document.activeElement.id), 'blok-ara', 'yazarken odak kutuda kalır'); assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getFlyout().getWorkspace().getTopBlocks(true)[0].getFieldValue('T')), 'ArrowRight');
    // Listeden sürükle
    const b = await s.evaluate(() => { const r = AFI_STUDYO.blok().ws.getFlyout().getWorkspace().getTopBlocks(true)[0].getSvgRoot().getBoundingClientRect(); return { x: r.x + r.width - 14, y: r.y + r.height - 14 }; }); await surukle(s, b, { x: 640, y: 260 }); await t.bekle(200); assert.deepEqual(await bloklar(), ['olay_tus']); assert.equal(await liste(), null, 'bırakınca liste kapanır');
    // Enter: seçili bloğun altına takılır
    await s.click('#blok-ara'); await s.keyboard.press('Control+A'); await s.keyboard.type('yildiz zıplat'); await s.keyboard.press('Enter'); await t.bekle(250); assert.deepEqual(await bloklar(), ['olay_tus', 'sayfa_canlandir']);
    assert.deepEqual(await s.evaluate(() => { const [a, b] = AFI_STUDYO.blok().ws.getAllBlocks(true); return [a.getNextBlock() === b, b.getFieldValue('B'), b.getFieldValue('H')]; }), [true, 'yildiz', 'zipla']); assert.equal(await liste(), null, 'eklenince liste kapalı kalır'); assert.equal(await s.evaluate(() => document.activeElement.id), 'blok-ara');
    await s.keyboard.type('bekle'); await s.keyboard.press('Enter'); await t.bekle(250); assert.deepEqual(await s.evaluate(() => { let b = AFI_STUDYO.blok().ws.getTopBlocks(true)[0]; const l = []; for (; b; b = b.getNextBlock()) l.push(b.type); return l; }), ['olay_tus', 'sayfa_canlandir', 'bekle']); await s.evaluate(() => AFI_STUDYO.blok().geri()); await t.bekle(150); assert.deepEqual(await bloklar(), ['olay_tus', 'sayfa_canlandir'], 'tek adımda geri alınır');
    // Bulunamayan söz, dışarı tıklama, Esc
    await s.click('#blok-ara'); await s.keyboard.press('Control+A'); await s.keyboard.type('qwxz'); await t.bekle(200); assert.deepEqual(await liste(), []); await s.keyboard.press('Enter'); await t.bekle(120); assert.equal((await bloklar()).length, 2); await s.mouse.click(700, 600); await t.bekle(120); assert.equal(await liste(), null); await s.click('#blok-ara'); await t.bekle(200); await s.keyboard.press('Escape'); assert.equal(await s.inputValue('#blok-ara'), ''); assert.equal(await liste(), null);
    // Bölümler ve "Bütün bloklar" anahtarı aramadan sonra da çalışır
    await s.click('#takim'); await s.click('#blok-ara'); await s.keyboard.type('pwm'); await t.bekle(250); assert.deepEqual(await liste(), ['kart_pwm'], 'temel görünümde de bütün bloklar aranır'); await s.click('#takim'); await s.locator('.blocklyToolboxCategory').first().click(); await t.bekle(150); assert.ok((await liste()).includes('olay_basla')); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});
