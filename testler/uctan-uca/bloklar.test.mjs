// Araç kutusundaki her bölüm hatasız açılır; her blok çalışma alanına konabilir, kaydedilip geri yüklenebilir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, olana } from '../yardimci/tarayici.mjs';
import { BLOKLAR, SIRA } from '../../kaynak/blok/tanimlar.js';
import { dolu } from '../../kaynak/blok/cevir.js';

test('bütün bölümler ve bütün bloklar', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await s.click('[data-sablon="yildiz"]'); await olana(s, () => AFI_STUDYO.blok()?.ws.getAllBlocks().length > 5); const l = s.locator('.blocklyToolboxCategory'); assert.equal(await l.count(), 18);
    for (let i = 0; i < 18; i++) { const ad = await l.nth(i).textContent(); await l.nth(i).click(); await t.bekle(60); const n = await s.evaluate(() => AFI_STUDYO.blok().ws.getFlyout().getWorkspace().getTopBlocks().length); assert.ok(n > 1, `${ad} boş`); assert.deepEqual(t.hatalar, [], ad); }
    // "Bütün bloklar" kapalıyken yalnızca temel bloklar kalır
    const adet = async () => { await l.nth(15).click(); await t.bekle(60); return s.evaluate(() => AFI_STUDYO.blok().ws.getFlyout().getWorkspace().getTopBlocks().length); }; const hepsi = await adet(); await s.click('#takim'); const temel = await adet(); assert.ok(temel < hepsi, `${temel} < ${hepsi}`); await s.click('#takim');
    const tipler = Object.keys(BLOKLAR).filter((b) => !/^procedures_(call|ifreturn)/.test(b)), tanimlar = tipler.map((b) => ({ ...dolu(b), kind: undefined }));
    const r = await s.evaluate((x) => { const D = AFI_STUDYO.blok(); D.ws.clear(); const h = []; for (const b of x) { try { const y = D.blokEkle(b); if (y.type !== b.type || !y.rendered) h.push(b.type); } catch (e) { h.push(`${b.type}: ${e.message}`); } } const k = D.kaydet(), once = JSON.stringify(k); D.yukle(k); const sonra = JSON.stringify(D.kaydet()); return { h, ayni: once === sonra, adet: D.ws.getTopBlocks().length }; }, tanimlar);
    assert.deepEqual(r.h, []); assert.equal(r.adet, tipler.length); assert.ok(r.ayni, 'kaydet-yükle aynı sonucu verir'); await t.bekle(500); assert.deepEqual(t.hatalar, []); assert.ok(Object.values(SIRA).flat().filter((x) => !x.startsWith('# ')).length > 110);
    // Bileşen silinince blok adını unutmaz, ⚠ ile gösterir
    await s.evaluate(() => { const D = AFI_STUDYO.blok(); D.ws.clear(); D.blokEkle({ type: 'sayfa_yaz', fields: { B: 'puanYazisi' } }); }); await s.click('[data-sekme="tasarim"]'); await olana(s, () => AFI_STUDYO.tasarimci.oge?.('puanYazisi')); await s.evaluate(() => { AFI_STUDYO.tasarimci.sec('puanYazisi'); AFI_STUDYO.tasarimci.sil(); }); await s.click('[data-sekme="blok"]'); await t.bekle(300);
    assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getAllBlocks()[0].getField('B').getText()), '⚠ puanYazisi'); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});
