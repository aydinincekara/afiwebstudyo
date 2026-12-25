// Bulunan noktaları görüntünün üstüne çizer.
import { KEMIKLER, EL_KEMIKLERI } from './noktalar.js';

export const RENK = { sol: '#FFC53D', sag: '#4F67FF', orta: '#FFFFFF', el: '#12B886', yuz: '#E9EBF8', nesne: '#FFC53D' };

/** Görüntü kırpılarak sığdırıldığında noktayı ekrandaki yerine taşır. */
export function yerlestir(en, boy, oran) {
  const olcek = Math.max(en / oran, boy); // görüntünün ekrandaki boyu
  const w = olcek * oran, dx = (en - w) / 2, dy = (boy - olcek) / 2;
  return (p) => [dx + p.x * w, dy + p.y * olcek];
}

export function iskeletCiz(ctx, s, en, boy, secenek = {}) {
  if (!s) return;
  const yer = yerlestir(en, boy, s.oran);
  const kalem = Math.max(2, Math.min(en, boy) / 110);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const cizgi = (a, b, renk, k = kalem) => {
    ctx.beginPath(); ctx.moveTo(...yer(a)); ctx.lineTo(...yer(b));
    ctx.strokeStyle = 'rgba(27,26,61,.55)'; ctx.lineWidth = k + 3; ctx.stroke();
    ctx.strokeStyle = renk; ctx.lineWidth = k; ctx.stroke();
  };
  const nokta = (p, renk, r = kalem * 1.5) => {
    ctx.beginPath(); ctx.arc(...yer(p), r, 0, Math.PI * 2);
    ctx.fillStyle = renk; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#1B1A3D'; ctx.stroke();
  };
  for (const v of s.vucutlar) {
    const n = v.noktalar;
    const renk = (ad) => secenek.renk || (ad.startsWith('sol') ? RENK.sol : ad.startsWith('sag') ? RENK.sag : RENK.orta);
    for (const [a, b] of KEMIKLER) if (n[a].g > 0.5 && n[b].g > 0.5) cizgi(n[a], n[b], a.slice(0, 3) === b.slice(0, 3) ? renk(a) : secenek.renk || RENK.orta);
    for (const ad of ['burun', ...new Set(KEMIKLER.flat())]) if (n[ad].g > 0.5) nokta(n[ad], renk(ad));
  }
  for (const e of s.eller) {
    for (const [a, b] of EL_KEMIKLERI) cizgi(e.noktalar[a], e.noktalar[b], secenek.renk || RENK.el, kalem * 0.7);
    for (const p of e.noktalar) nokta(p, '#fff', kalem * 0.8);
  }
  for (const y of s.yuzler) {
    ctx.strokeStyle = secenek.renk || RENK.yuz;
    ctx.lineWidth = Math.max(1.5, kalem * 0.5);
    for (const c of [y.cevre && [...y.cevre, y.cevre[0]], ...(y.cizgiler || [])]) {
      if (!c?.length) continue;
      ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(...yer(p)) : ctx.moveTo(...yer(p)))); ctx.stroke();
    }
  }
  const yazi = Math.max(12, Math.round(boy / 26));
  ctx.font = `600 ${yazi}px "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'top';
  for (const o of s.nesneler) {
    const [x, y] = yer(o.kutu), [x2, y2] = yer({ x: o.kutu.x + o.kutu.w, y: o.kutu.y + o.kutu.h });
    ctx.lineWidth = kalem; ctx.strokeStyle = secenek.renk || RENK.nesne;
    ctx.strokeRect(x, y, x2 - x, y2 - y);
    const t = `${o.ad} %${o.guven}`, w = ctx.measureText(t).width + 12;
    const ty = Math.max(0, y - yazi - 8);
    ctx.fillStyle = secenek.renk || RENK.nesne; ctx.fillRect(x - kalem / 2, ty, w, yazi + 8);
    ctx.fillStyle = '#1B1A3D'; ctx.fillText(t, x + 6 - kalem / 2, ty + 4);
  }
  ctx.restore();
}
