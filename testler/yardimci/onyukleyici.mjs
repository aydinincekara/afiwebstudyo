// Arduino'nun gerçek önyükleyicisini çalıştıran sanal kart (simavr). simavr yoksa bunu kullanan testler atlanır.
// Kurulum: sudo apt install libsimavr-dev libelf-dev arduino-core-avr
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const kok = new URL('../../', import.meta.url).pathname;
export const onyukleyiciler = '/usr/share/arduino/hardware/arduino/avr/bootloaders';
const klasor = mkdtempSync(join(tmpdir(), 'afi-')), arac = join(klasor, 'sim');
export const simavrVar = existsSync(onyukleyiciler) && spawnSync('gcc', ['-O2', '-o', arac, join(kok, 'testler/kart/sanal-onyukleyici.c'), '-lsimavr', '-lelf']).status === 0;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/** Kart yalnızca kendi hızında anlaşılır konuşur; yanlış hızda hiç yanıt vermez. */
export async function kartTak(islemci, hex, hiz) {
  const cikti = join(klasor, `${islemci}-${hiz}-${Math.random().toString(36).slice(2)}.bin`), s = spawn(arac, [islemci, join(onyukleyiciler, hex), cikti]), tampon = [];
  let geldi = null, dinleyen = null; s.stdout.on('data', (b) => { if (dinleyen) dinleyen(b); else { tampon.push(...b); geldi?.(); } });
  const denenen = [];
  await new Promise((r) => s.stderr.on('data', (d) => { if (String(d).includes('HAZIR')) r(); }));
  return {
    denenen,
    /** Ham hat: tarayıcıdaki sanal seri kapı bunu kullanır. */
    ham: { hiz, yaz: (b) => s.stdin.write(b), sifirla: () => s.kill('SIGUSR1'), dinle: (fn) => { dinleyen = fn; }, kapat: () => s.kill('SIGKILL') },
    ac: async (h) => { denenen.push(h); return {
      yaz: async (b) => { if (h === hiz) s.stdin.write(b); }, temizle: () => { tampon.length = 0; },
      oku: async (n, ms) => { const t = Date.now() + ms; while (tampon.length < n) { const k = t - Date.now(); if (k <= 0) return null; await Promise.race([new Promise((r) => { geldi = r; }), bekle(k)]); } return Uint8Array.from(tampon.splice(0, n)); },
      sifirla: async () => { s.kill('SIGUSR1'); await bekle(110); tampon.length = 0; }, kapat: async () => {},
    }; },
    bellek: async () => { s.kill('SIGTERM'); await new Promise((r) => s.on('exit', r)); return readFileSync(cikti); },
  };
}
