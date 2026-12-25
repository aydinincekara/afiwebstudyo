// Tarayıcıdaki navigator.serial yerine geçer: yazılan baytlar test tarafındaki sanal karta gider, kartınkiler sayfaya döner.
// Gerçeğindeki iki kural korunur: kapı yalnızca bir tıklamayla istenir, kapı açılınca Uno yeniden başlar.
export const SAHTE_SERI = `(() => {
  let ver = null, sinyal = null;
  window.__kartVer = (l) => { try { ver?.enqueue(Uint8Array.from(l)); } catch {} };
  const kapi = new EventTarget(); Object.assign(kapi, { getInfo: () => ({ usbVendorId: 0x2341, usbProductId: 0x43 }),
    async open({ baudRate }) { if (kapi.readable) throw new DOMException('The port is already open.', 'InvalidStateError'); kapi.readable = new ReadableStream({ start(c) { ver = c; } }); kapi.writable = new WritableStream({ write: (b) => window.__kartaYaz([...b]) }); await window.__kartAc(baudRate); sinyal = true; },
    async setSignals(s) { if (s.dataTerminalReady === true && sinyal === false) await window.__kartSifirla(); if ('dataTerminalReady' in s) sinyal = s.dataTerminalReady; },
    async close() { if (kapi.readable?.locked || kapi.writable?.locked) throw new TypeError('Cannot cancel a locked stream'); kapi.readable = kapi.writable = null; ver = null; await window.__kartKapat(); } });
  const serial = new EventTarget(); Object.assign(serial, { izin: false, async requestPort() { if (!navigator.userActivation.isActive) throw new DOMException("Failed to execute 'requestPort' on 'Serial': Must be handling a user gesture to show a permission request.", 'SecurityError'); serial.izin = true; return kapi; }, async getPorts() { return serial.izin ? [kapi] : []; } });
  Object.defineProperty(navigator, 'serial', { value: serial, configurable: true });
})()`;

/** @param kart { ac(hiz), yaz(baytlar), sifirla(), kapat(), dinle(fn) } */
export async function seriBagla(sayfa, kart) {
  let kuyruk = [], z = null;
  kart.dinle((b) => { kuyruk.push(...b); z ||= setTimeout(() => { z = null; const l = kuyruk; kuyruk = []; for (const c of sayfa.frames()) c.evaluate((x) => window.__kartVer?.(x), l).catch(() => {}); }, 4); });
  await sayfa.exposeFunction('__kartAc', (h) => kart.ac(h)); await sayfa.exposeFunction('__kartaYaz', (l) => kart.yaz(l)); await sayfa.exposeFunction('__kartSifirla', () => kart.sifirla()); await sayfa.exposeFunction('__kartKapat', () => kart.kapat());
}

/** avr8js üzerindeki Uno: gerçek saatle akar, AFİ kart yazılımını çalıştırır. */
export function unoKarti(uno) {
  let dinleyen = null, saat = null, acik = false;
  uno.onBayt = (b) => { if (acik) dinleyen?.([b]); };
  return { uno, dinle: (fn) => { dinleyen = fn; }, ac(hiz) { acik = hiz === 115200; uno.sifirla(); let son = performance.now(); clearInterval(saat); saat = setInterval(() => { const t = performance.now(); uno.calistir(Math.min(60, t - son)); son = t; }, 5); }, yaz: (l) => { if (acik) uno.baytYaz(l); }, sifirla: () => uno.sifirla(), kapat() { acik = false; }, bitir() { clearInterval(saat); } };
}
