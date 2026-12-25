// Tarayıcıdaki yükleyici, Arduino'nun gerçek önyükleyicileriyle (simavr üzerinde) denenir.
// simavr yoksa bu testler atlanır: sudo apt install libsimavr-dev libelf-dev arduino-core-avr
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hexCoz, yukle } from '../../kaynak/studyo/yukleyici.js';
import { SanalUno } from '../yardimci/sanal-uno.mjs';
import { kartTak, simavrVar } from '../yardimci/onyukleyici.mjs';

const kok = new URL('../../', import.meta.url).pathname;
const program = (kart) => hexCoz(readFileSync(join(kok, `kart-yazilimi/hex/afi_kart_${kart}.hex`), 'utf8'));

test('hex dosyası çözülür, bozuk satır yakalanır', () => {
  assert.equal(program('uno').length, 10292);
  const metin = readFileSync(join(kok, 'kart-yazilimi/hex/afi_kart_uno.hex'), 'utf8');
  assert.throws(() => hexCoz(metin.replace(/^(:10\w{8})(\w)/m, (_, a, b) => a + (b === '0' ? '1' : '0'))), /bozuk/);
  assert.throws(() => hexCoz('merhaba'), /bozuk/);
});

for (const [ad, islemci, hex, hiz, kart] of [
  ['Uno (optiboot, 115200)', 'atmega328p', 'optiboot/optiboot_atmega328.hex', 115200, 'uno'],
  ['eski Nano (ATmegaBOOT, 57600)', 'atmega328p', 'atmega/ATmegaBOOT_168_atmega328.hex', 57600, 'uno'],
  ['Mega 2560 (stk500v2, 115200)', 'atmega2560', 'stk500v2/stk500boot_v2_mega2560.hex', 115200, 'mega'],
]) {
  test(`${ad}: kart kendiliğinden tanınır, program yazılır ve denetlenir`, { skip: !simavrVar && 'simavr kurulu değil' }, async () => {
    const k = await kartTak(islemci, hex, hiz), asamalar = [];
    const r = await yukle(k.ac, async (tur) => program(tur), (d) => asamalar.push(d.asama));
    assert.equal(r.kart, kart);
    const b = await k.bellek(), p = program(kart);
    assert.ok(p.every((v, i) => v === b[i]), 'karttaki program dosyayla aynı');
    assert.deepEqual([...new Set(asamalar)], ['ariyor', 'yaziyor', 'denetliyor']);
    if (kart === 'uno') { // yazılan bellek gerçekten çalışıyor mu
      const satirlar = []; for (let i = 0; i < p.length; i += 16) { const d = b.subarray(i, Math.min(i + 16, p.length)), s = [d.length, i >> 8, i & 255, 0, ...d]; s.push(-s.reduce((x, y) => x + y, 0) & 255); satirlar.push(':' + s.map((x) => x.toString(16).padStart(2, '0')).join('')); }
      const u = new SanalUno(satirlar.join('\n')); u.calistir(60); assert.deepEqual(u.satirlar, ['AFI 1 uno']);
    }
  });
}

test('yanıt vermeyen kartta ne yapılacağını söyler', async () => {
  await assert.rejects(yukle(async () => ({ yaz: async () => {}, oku: async () => null, temizle() {}, sifirla: async () => {}, kapat: async () => {} }), async () => new Uint8Array(1)), /veri taşıyan bir kablo/);
});
