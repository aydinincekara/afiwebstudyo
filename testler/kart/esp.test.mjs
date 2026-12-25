// Kart yazılımının ESP32 kolu, küçük bir Arduino taklidi üzerinde derlenip çalıştırılır (g++ gerekir).
// Gerçek ESP32'de denemenin yerini tutmaz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Kart, WifiYolu } from '../../kaynak/calisma/kart.js';

const taklit = new URL('esp-taklidi/', import.meta.url).pathname, klasor = mkdtempSync(join(tmpdir(), 'afi-esp-'));
const ino = readFileSync(new URL('../../kart-yazilimi/afi_kart/afi_kart.ino', import.meta.url), 'utf8');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const gpp = spawnSync('g++', ['--version']).status === 0;

function derle(wifi) {
  let k = ino.replace('#define AFI_BLUETOOTH 1', `#define AFI_BLUETOOTH ${wifi ? 0 : 1}`).replace('#define AFI_WIFI 0', `#define AFI_WIFI ${wifi ? 1 : 0}`);
  // Arduino programı işlev bildirimlerini kendisi ekler; burada aynısını yapıyoruz.
  const bildirim = [...k.matchAll(/^(?:void|int|bool|uint8_t|String) [a-zA-Z0-9_]+\([^)]*\)(?= \{)/gm)].map((m) => m[0]).filter((s) => !/Satir&/.test(s)).map((s) => `${s};`).join('\n');
  const cpp = join(klasor, `kart${+wifi}.cpp`), cikti = join(klasor, `kart${+wifi}`);
  writeFileSync(cpp, `#include "Arduino.h"\n${bildirim}\n${k}`);
  const r = spawnSync('g++', ['-std=gnu++17', '-O1', '-Wall', '-Wno-unused-function', '-DARDUINO_ARCH_ESP32=1', '-DCONFIG_IDF_TARGET_ESP32=1', `-DDENEME_WIFI=${+wifi}`, `-I${taklit}`, cpp, join(taklit, 'ana.cpp'), '-o', cikti, '-pthread'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr); assert.equal(r.stderr.trim(), '', 'uyarısız derlenir');
  const s = spawn(cikti), satirlar = []; let artan = '';
  s.stdout.on('data', (d) => { artan += d; const l = artan.split('\n'); artan = l.pop(); satirlar.push(...l); });
  return { satirlar, yaz: (x) => s.stdin.write(`${x}\n`), bitir: () => s.kill(), olana: async (re) => { for (let i = 0; i < 200; i++) { const m = satirlar.find((x) => re.test(x)); if (m) return m; await bekle(15); } throw new Error(`gelmedi: ${re} / ${satirlar.slice(-6).join(' | ')}`); },
    async sor(x, re) { satirlar.length = 0; this.yaz(x); return this.olana(re); } };
}

test('ESP32: komutlar, pin sınırları ve 14 bitlik servo hesabı', { skip: !gpp && 'g++ yok' }, async () => {
  const e = derle(false);
  try {
    await e.olana(/^seri AFI 1 esp32$/); await e.olana(/^ad AFI-Kart$/);
    for (const [k, p, re] of [['D 2 1', 2, /v=1/], ['P 4 128', 4, /pwm=128/], ['T 5 440 100', 5, /hz=440/]]) { e.yaz(`seri ${k}`); await bekle(20); await e.sor(`pin ${p}`, re); }
    for (const [aci, us] of [[0, 544], [90, 1472], [180, 2400]]) { e.yaz(`seri S 13 ${aci}`); await bekle(20); const d = Number(/servo=(\d+)/.exec(await e.sor('pin 13', /servo=/))[1]); assert.ok(Math.abs((d / 16384) * 20000 - us) < 3, `${aci} derece: ${(d / 16384) * 20000} us`); }
    assert.match(await e.sor('seri D 34 1', /^seri !/), /pin 34: bu pin kullanilamaz/); assert.match(await e.sor('seri D 7 1', /^seri !/), /pin 7/); assert.match(await e.sor('seri D 1 1', /^seri !/), /pin 1/);
    e.yaz('analog 34 4095'); assert.equal(await e.sor('seri A 34 30', /^seri a/), 'seri a 34 1023'); assert.match(await e.sor('seri A 5 30', /^seri !/), /analog okuyamaz/);
    e.yaz('seri S 13 -1'); await bekle(20); await e.sor('pin 13', /servo=-1/);
  } finally { e.bitir(); }
});

test('ESP32 Bluetooth: komutlar 20 baytlık parçalarla gelir, yanıtlar bildirimle gider, kopunca yeniden yayına çıkar', { skip: !gpp && 'g++ yok' }, async () => {
  const e = derle(false), metin = (s) => Buffer.from(s.split(' ')[2], 'hex').toString();
  try {
    await e.olana(/yayinda/); e.yaz('ble+'); e.satirlar.length = 0; e.yaz('yaz ?'); assert.equal(metin(await e.olana(/^bildirim/)), 'AFI 1 esp32\n');
    e.yaz('yaz D 2 1\nyaz P 4 200'); e.yaz('yaz S 13 45       '); await bekle(40); await e.sor('pin 2', /v=1/); await e.sor('pin 4', /pwm=200/); await e.sor('pin 13', /servo=[1-9]/);
    await e.sor('ble-', /yayinda/);
    e.yaz('ble+'); e.satirlar.length = 0; e.yaz('yaz H 300'); await bekle(500); await e.sor('pin 2', /v=0/);
  } finally { e.bitir(); }
});

test('ESP32 Wi-Fi: gerçek WebSocket ile el sıkışır, tarayıcıdaki Kart sınıfıyla konuşur', { skip: !gpp && 'g++ yok' }, async () => {
  const e = derle(true);
  try {
    const kapi = (await e.olana(/^kapi/)).split(' ')[1]; await e.olana(/^ip 127/);
    const sayfa = await (await fetch(`http://127.0.0.1:${kapi}/`)).text(); assert.match(sayfa, /AFI Kart hazir/);
    const kart = new Kart(); await kart.baglan(new WifiYolu(`127.0.0.1:${kapi}`)); assert.equal(kart.tur, 'esp32');
    kart.dijitalYaz(2, true); kart.servoYaz(13, 90); e.yaz('analog 36 2000'); kart.analogOku('A0'); kart.dijitalOku(15);
    for (let i = 0; i < 80 && kart.analogOku('A0') !== 500; i++) await bekle(15); assert.equal(kart.analogOku('A0'), 500);
    await e.sor('pin 2', /v=1/); let bas = 0; kart.dugme(15, 'basilinca', () => bas++); e.yaz('giris 15 0'); for (let i = 0; i < 60 && !bas; i++) await bekle(15); assert.equal(bas, 1);
    for (let i = 0; i < 300; i++) kart.pwmYaz(4, i % 256); await bekle(150); await e.sor('pin 4', new RegExp(`pwm=${299 % 256}`));
    await kart.kes(); await bekle(60); await e.sor('pin 2', /v=0/);
    await kart.baglan(new WifiYolu(`127.0.0.1:${kapi}`)); assert.equal(kart.tur, 'esp32', 'yeniden bağlanır'); await kart.kes();
  } finally { e.bitir(); }
});
