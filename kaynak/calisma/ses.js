// Ses: nota, kısa efektler, ses dosyası çalma ve yazıyı okuma. Dosya indirmez, internete çıkmaz.
import { NOTALAR } from './kart.js';

let baglam = null;
function sesBaglami() {
  baglam ||= new (window.AudioContext || window.webkitAudioContext)();
  if (baglam.state === 'suspended') baglam.resume().catch(() => {});
  return baglam;
}

function ton(hz, basla, sure, { tur = 'triangle', guc = 0.18, bitisHz = null } = {}) {
  const b = sesBaglami(), o = b.createOscillator(), g = b.createGain(), t = b.currentTime + basla;
  o.type = tur;
  o.frequency.setValueAtTime(hz, t);
  if (bitisHz) o.frequency.exponentialRampToValueAtTime(bitisHz, t + sure);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(guc, t + 0.012);
  g.gain.setValueAtTime(guc, t + Math.max(0.012, sure - 0.04));
  g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(b.destination);
  o.start(t);
  o.stop(t + sure + 0.02);
}

export const EFEKTLER = {
  bip: 'bip', dogru: 'doğru', yanlis: 'yanlış', zil: 'zil', zipla: 'zıplama', patla: 'patlama',
};

export const ses = {
  nota(nota, saniye = 0.3) { ton(NOTALAR[nota] ?? (Number(nota) || 440), 0, Math.max(0.03, Number(saniye) || 0.3)); },
  efekt(ad) {
    if (ad === 'dogru') { ton(660, 0, 0.12); ton(990, 0.12, 0.22); }
    else if (ad === 'yanlis') { ton(220, 0, 0.18, { tur: 'sawtooth', guc: 0.1 }); ton(165, 0.18, 0.3, { tur: 'sawtooth', guc: 0.1 }); }
    else if (ad === 'zil') { ton(1318, 0, 0.9, { tur: 'sine' }); ton(2637, 0, 0.5, { tur: 'sine', guc: 0.05 }); }
    else if (ad === 'zipla') ton(280, 0, 0.22, { tur: 'square', guc: 0.07, bitisHz: 760 });
    else if (ad === 'patla') ton(180, 0, 0.35, { tur: 'sawtooth', guc: 0.14, bitisHz: 40 });
    else ton(880, 0, 0.12);
  },
  cal(adres) {
    const a = new Audio(adres);
    return a.play().then(() => new Promise((r) => { a.onended = r; a.onerror = r; }));
  },
};

/** Yazıyı okur; okuma bitince söz (Promise) tamamlanır. */
export function konus(metin, dil = 'tr-TR') {
  return new Promise((bitti) => {
    if (!('speechSynthesis' in window)) { bitti(); return; }
    const s = new SpeechSynthesisUtterance(String(metin));
    s.lang = dil;
    const kok = dil.slice(0, 2);
    const uygun = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(kok));
    if (uygun) s.voice = uygun;
    s.onend = bitti;
    s.onerror = () => bitti();
    speechSynthesis.cancel();
    speechSynthesis.speak(s);
    // Bazı bilgisayarlarda okuyucu ses hiç başlamaz; program sonsuza dek beklemesin.
    setTimeout(bitti, 2500 + String(metin).length * 130);
  });
}
