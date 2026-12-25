// Bir öğrencinin yapacağı gibi: yalnızca fare ve klavyeyle sıfırdan proje kurar, çalıştırır, kapatıp yeniden açar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, olana, surukle } from '../yardimci/tarayici.mjs';

const EKRAN = process.env.EKRAN; // verilirse adımların resmi bu klasöre yazılır
const orta = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, ...{ b } }; };

test('sıfırdan proje: sürükle, adlandır, olay ekle, blok tak, çalıştır, kapat, aç', async () => {
  const t = await ac(), s = t.sayfa, cek = async (ad) => { if (EKRAN) await s.screenshot({ path: `${EKRAN}/f-${ad}.png` }); };
  const model = () => s.evaluate(() => { const g = (d) => d.cocuklar ? [d.ad, d.cocuklar.map(g)] : d.ad; return g(AFI_STUDYO.S.proje.sayfalar[AFI_STUDYO.S.sayfa].tasarim)[1]; });
  try {
    await s.click('#k-yeni'); await s.keyboard.press('Control+A'); await s.keyboard.type('Gece lambası'); await s.keyboard.press('Enter');
    await olana(s, () => AFI_STUDYO.S.sekme === 'tasarim' && AFI_STUDYO.tasarimci.belge?.getElementById('afi-stil')?.textContent.length > 100, null, { ne: 'tasarım yüzeyi hazır' });
    const yuzey = s.locator('.yuzey-ust'), y = await yuzey.boundingBox();
    const birak = async (tur, x, dy) => { const a = await orta(s.locator(`.arac[data-tur="${tur}"]`)); await surukle(s, a, { x, y: dy }); await t.bekle(120); };
    const cx = y.x + y.width / 2;
    await birak('baslik', cx, y.y + 90); await birak('dugme', cx, y.y + 200); assert.deepEqual(await model(), ['baslik1', 'dugme1']);
    await birak('simge', cx, y.y + 40); await cek('1-uc-bilesen'); assert.deepEqual(await model(), ['simge1', 'baslik1', 'dugme1'], 'simge en üste bırakıldı');

    // Çift tıklayıp yazıyı yerinde değiştir
    const oge = async (ad) => s.evaluate((a) => { const r = AFI_STUDYO.tasarimci.oge(a).getBoundingClientRect(), u = document.querySelector('.yuzey-ust').getBoundingClientRect(), o = AFI_STUDYO.tasarimci.olcek; return { x: u.x + (r.x + Math.min(r.width / 2, 60)) * o, y: u.y + (r.y + r.height / 2) * o }; }, ad);
    let p = await oge('baslik1'); await s.mouse.dblclick(p.x, p.y); await s.locator('.yerinde').waitFor(); await s.keyboard.press('Control+A'); await s.keyboard.type('Gece lambam'); await cek('2-yerinde'); await s.keyboard.press('Enter');
    assert.equal(await s.evaluate(() => AFI_STUDYO.S.proje.sayfalar[0].tasarim.cocuklar[1].oz.metin), 'Gece lambam');

    // Sürükleyerek sıra değiştir: düğmeyi başlığın üstüne al, geri al
    p = await oge('dugme1'); await s.mouse.click(p.x, p.y); const b1 = await oge('baslik1'); await surukle(s, p, { x: b1.x, y: b1.y - 22 }); await t.bekle(100);
    assert.deepEqual(await model(), ['simge1', 'dugme1', 'baslik1']); await s.keyboard.press('Control+Z'); assert.deepEqual(await model(), ['simge1', 'baslik1', 'dugme1']);

    // Panelden ad ver: kurallara uymayan ad açıklamayla geri çevrilir
    p = await oge('dugme1'); await s.mouse.click(p.x, p.y); const ad = s.locator('[data-anahtar="ad"]'); await ad.fill('ışık düğmesi'); await ad.press('Enter'); assert.match(await s.locator('.ozellikler .sorun').first().textContent(), /isikDugmesi/);
    await ad.fill('isikDugmesi'); await ad.press('Enter'); await s.locator('[data-anahtar="oz-metin"]').fill('Işığı yak'); await s.locator('[data-anahtar="oz-metin"]').press('Tab'); await cek('3-panel');
    assert.deepEqual(await model(), ['simge1', 'baslik1', 'isikDugmesi']); assert.match(await s.locator('.ayna').textContent(), /<button id="isikDugmesi"[^>]*>Işığı yak<\/button>/);

    // Düğmeye çift tık: olay bloğu hazır gelir
    p = await oge('isikDugmesi'); await s.mouse.dblclick(p.x, p.y); await olana(s, () => AFI_STUDYO.S.sekme === 'blok' && AFI_STUDYO.blok().ws.getTopBlocks().length === 1, null, { ne: 'olay bloğu' });
    // Araç kutusundan "pin 13 aç" bloğunu olayın altına tak
    await s.locator('.blocklyToolboxCategory', { hasText: 'Kart (Arduino' }).click(); await t.bekle(250); await cek('4-arac-kutusu');
    const blokYeri = (tip) => s.evaluate((tp) => { const w = AFI_STUDYO.blok().ws, b = [...w.getFlyout().getWorkspace().getTopBlocks(), ...w.getAllBlocks()].find((x) => x.type === tp), r = b.pathObject.svgPath.getBoundingClientRect(); return { x: r.x + 12, y: r.y + r.height / 2, alt: r.bottom, sol: r.x }; }, tip);
    const kaynak = await blokYeri('kart_dijital'), olay = await blokYeri('olay_bilesen'); await surukle(s, kaynak, { x: olay.sol + 14, y: olay.alt + 16 }, 20); await t.bekle(200); await cek('5-takildi');
    assert.equal(await s.evaluate(() => AFI_STUDYO.blok().ws.getTopBlocks()[0].getNextBlock()?.type), 'kart_dijital');
    await olana(s, () => /isikDugmesi\.addEventListener\("click", \(\) => \{\s+afi\.kart\.dijitalYaz\(13, true\);/.test(AFI_STUDYO.S.derleme.sayfalar[0].kod), null, { ne: 'üretilen kod' });

    // Blok takılır takılmaz parçası, kapalı olarak, kart panelinde belirir
    await s.click('[data-panel="kart"]'); await olana(s, () => document.querySelector('.parca-led .parca-deger')?.textContent === 'kapalı', null, { ne: 'ışık parçası' }); await olana(s, () => /komut bekliyor/.test(document.querySelector('#hat').textContent), null, { ne: 'sanal kart hazır' });
    // Önizlemede düğmeye tıkla: sanal karttaki ışık yanar
    await t.bekle(900); await s.frameLocator('#o-kagit iframe').locator('#isikDugmesi').click(); await olana(s, () => AFI_STUDYO.kartPaneli.sanal.aygitlar.get('p13')?.parlaklik === 1, null, { ne: 'sanal ışık' });
    await s.click('[data-panel="kart"]'); await t.bekle(200); await cek('6-isik'); assert.match(await s.locator('#hat').textContent(), /pin 13 açık/);

    // Sayfa yenilenince proje kaldığı yerden açılır; başa dönüp yenilenince karşılama gelir ve proje listede durur
    const geldi = () => olana(s, () => AFI_STUDYO.S.sekme === 'blok' && AFI_STUDYO.blok()?.ws.getTopBlocks()[0]?.getNextBlock()?.type === 'kart_dijital', null, { ne: 'proje geri geldi' });
    await olana(s, () => document.querySelector('#kayit').textContent === 'Kaydedildi', null, { ne: 'kayıt' }); await s.reload(); await geldi(); assert.deepEqual(await model(), ['simge1', 'baslik1', 'isikDugmesi']);
    await s.click('#marka'); await s.locator('.proje', { hasText: 'Gece lambası' }).waitFor(); await s.reload(); await s.locator('.proje', { hasText: 'Gece lambası' }).click(); await geldi(); assert.deepEqual(await model(), ['simge1', 'baslik1', 'isikDugmesi']);
    assert.deepEqual(t.hatalar, []); assert.deepEqual(t.disari, []);
  } catch (h) { await cek('hata'); throw h; } finally { await t.kapat(); }
});
