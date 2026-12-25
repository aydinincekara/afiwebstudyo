// Kurulum dosyasını ve başlatıcıyı gerçekten çalıştırır: Wine ile kurulan, her denemede boş başlayan küçük bir Windows.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const varMi = (p) => spawnSync('which', [p]).status === 0;
export const windowsVar = varMi('wine') && varMi('Xvfb') && varMi('i686-w64-mingw32-gcc');
export const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
export async function olunca(fn, ne, ms = 30000) { const t = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = false; } if (v) return v; if (Date.now() - t > ms) throw new Error(`Beklenen olmadı: ${ne}`); await bekle(100); } }

export class Windows {
  static async ac() {
    const w = new Windows(); w.kok = mkdtempSync('/tmp/afi-win-'); w.onek = join(w.kok, 'wine'); w.surucu = join(w.onek, 'drive_c');
    const ekran = `:${90 + (process.pid % 400)}`; w.xvfb = spawn('Xvfb', [ekran, '-screen', '0', '1366x768x24'], { stdio: 'ignore' }); await bekle(600);
    w.cevre = { ...process.env, DISPLAY: ekran, WINEPREFIX: w.onek, LC_ALL: 'C.UTF-8', WINEDEBUG: '-all', WINEDLLOVERRIDES: 'mscoree,mshtml=' };
    for (const a of ['TMPDIR', 'TMP', 'TEMP', 'XDG_RUNTIME_DIR']) delete w.cevre[a]; // Ubuntu'nun Wine 9'u TMPDIR varken çöküyor
    if (varMi('openbox')) { w.masa = spawn('openbox', [], { env: w.cevre, stdio: 'ignore' }); await bekle(300); }
    execFileSync('wineboot', ['-i'], { env: w.cevre, stdio: 'ignore' }); w.kullanici = join(w.surucu, 'users', process.env.USER || 'root');
    if (!existsSync(w.kullanici)) w.kullanici = join(w.surucu, 'users', 'root');
    // Gizli bir pencere masaüstünü açık tutar; yoksa Wine her programda masaüstünü yeniden kurar ve pencereler saniyelerce gecikir
    writeFileSync(join(w.kok, 'n.c'), '#include <windows.h>\nint WINAPI WinMain(HINSTANCE o, HINSTANCE e, LPSTR k, int g) { MSG m; CreateWindowA("STATIC", "", 0, 0, 0, 1, 1, 0, 0, o, 0); CreateDirectoryA("C:\\\\hazir", 0); while (GetMessageA(&m, 0, 0, 0) > 0); return 0; }');
    execFileSync('i686-w64-mingw32-gcc', ['-mwindows', '-static', join(w.kok, 'n.c'), '-o', join(w.surucu, 'nobetci.exe')]); w.baslat(join(w.surucu, 'nobetci.exe')); await olunca(() => existsSync(join(w.surucu, 'hazir')), 'Windows masaüstü', 60000);
    return w;
  }
  /** C:\a\b -> gerçek yol */
  yol(p) { return join(this.surucu, p.replace(/^[Cc]:\\/, '').replaceAll('\\', '/')); }
  get program() { return join(this.kullanici, 'AppData/Local/Programs/AFI Web Studyo'); }
  get veri() { return join(this.kullanici, 'AppData/Local/AFI Web Studyo'); }
  /** Programı başlatır. @returns { bitti: Promise<çıkış kodu>, calisiyor } */
  baslat(exe, ...arg) { const p = spawn('wine', [exe, ...arg], { env: this.cevre, stdio: 'ignore', cwd: this.surucu }), s = { calisiyor: true, kod: null }; s.bitti = new Promise((r) => p.on('exit', (k) => { s.calisiyor = false; s.kod = k; r(k); })); return s; }
  calistir(exe, ...arg) { return this.baslat(exe, ...arg).bitti; }
  /** Kayıt defterinden değer okur; anahtar yoksa null */
  kayit(anahtar, deger) { const r = spawnSync('wine', ['reg', 'query', anahtar, '/v', deger], { env: this.cevre, encoding: 'utf8' }); const m = /REG_\w+\s+(.*?)\r?\n/.exec(r.stdout || ''); return r.status === 0 && m ? m[1] : null; }
  kayitYaz(anahtar, deger, veri) { execFileSync('wine', ['reg', 'add', anahtar, ...(deger ? ['/v', deger] : ['/ve']), '/d', veri, '/f'], { env: this.cevre, stdio: 'ignore' }); }
  pencereler() { return execFileSync('wmctrl', ['-l'], { env: this.cevre, encoding: 'utf8' }).trim().split('\n').filter(Boolean).map((l) => { const [id, , , ...ad] = l.split(/\s+/); return { id, ad: ad.join(' ') }; }); }
  fare(...arg) { execFileSync('xdotool', arg.map(String), { env: this.cevre, stdio: 'ignore' }); }
  resim(dosya) { mkdirSync(dirname(dosya), { recursive: true }); execFileSync('import', ['-window', 'root', dosya], { env: this.cevre, stdio: 'ignore' }); }
  /** Chrome ya da Edge'in yerine sahte tarayıcıyı koyar */
  tarayiciKoy(tur = 'chrome', surum = 131) {
    const [exe, yer] = { chrome: ['chrome.exe', 'Google/Chrome/Application'], edge: ['msedge.exe', 'Microsoft/Edge/Application'] }[tur], k = join(this.surucu, 'Program Files', yer), kaynak = new URL('../kurulum/', import.meta.url).pathname, o = join(this.kok, `t${surum}.o`);
    mkdirSync(k, { recursive: true }); execFileSync('i686-w64-mingw32-windres', [`-DSURUM_SAYI=${surum},0,0,0`, 'sahte-tarayici.rc', o], { cwd: kaynak }); execFileSync('i686-w64-mingw32-gcc', ['-O1', '-municode', '-mwindows', '-static', 'sahte-tarayici.c', o, '-o', join(k, exe)], { cwd: kaynak });
    return { klasor: k, komutlar: () => (existsSync(join(k, 'komut.txt')) ? readFileSync(join(k, 'komut.txt'), 'utf8').trim().split('\n') : []), durum: () => (existsSync(join(k, 'durum.txt')) ? readFileSync(join(k, 'durum.txt'), 'utf8').trim().split('\n') : []), sil: () => rmSync(k, { recursive: true, force: true }) };
  }
  async kapat() { spawnSync('wineserver', ['-k'], { env: this.cevre }); this.masa?.kill(); this.xvfb.kill(); await bekle(300); rmSync(this.kok, { recursive: true, force: true }); }
}
