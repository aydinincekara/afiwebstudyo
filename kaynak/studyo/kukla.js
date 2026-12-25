// Kukla: kamera yokken (ya da sınıfta kamera açmak istenmediğinde) pozları denemek için eklemli figür.
// Elleri, ayakları, başı ve gövdesi fareyle tutulup oynatılır; MediaPipe'ın verdiği noktaların aynısını üretir.
// Ayna görünümündedir: kuklanın sağ eli ekranın sağındadır.
import { VUCUT, NESNELER } from '../calisma/noktalar.js';
import { ekNoktalar, elOku } from '../calisma/poz.js';
import { yerlestir } from '../calisma/iskelet.js';

export const ORAN = 4 / 3;
const G = { omuz: 0.2, kalca: 0.12, govde: 0.25, ustKol: 0.135, onKol: 0.125, uyluk: 0.19, baldir: 0.18, bas: 0.062, boyun: 0.1, zemin: 0.945, el: 0.05 };
const RAD = Math.PI / 180;

/** Kol açıları: omuz 0 aşağı, 90 yana, 180 yukarı; dirsek artı ise ön kol yukarı kıvrılır. */
const KOL = { asagi: [12, 4], yukari: [172, -6], yana: [90, 0], bel: [40, -84], selam: [100, 72] };
export const KUKLA_POZLARI = {
  duz: { ad: 'Düz duruş', sag: KOL.asagi, sol: KOL.asagi },
  kollarYukarida: { ad: 'Kollar yukarıda', sag: KOL.yukari, sol: KOL.yukari },
  sagKolYukarida: { ad: 'Sağ kol yukarıda', sag: KOL.yukari, sol: KOL.asagi },
  solKolYukarida: { ad: 'Sol kol yukarıda', sag: KOL.asagi, sol: KOL.yukari },
  tPozu: { ad: 'Kollar yana açık', sag: KOL.yana, sol: KOL.yana },
  ellerBelde: { ad: 'Eller belde', sag: KOL.bel, sol: KOL.bel },
  sagaEgilme: { ad: 'Sağa eğilme', sag: KOL.asagi, sol: KOL.asagi, egim: 26 },
  solaEgilme: { ad: 'Sola eğilme', sag: KOL.asagi, sol: KOL.asagi, egim: -26 },
  comelme: { ad: 'Çömelme', sag: [62, 20], sol: [62, 20], cokme: 0.2 },
  tekAyak: { ad: 'Tek ayak üstünde', sag: [80, 6], sol: [80, 6], ayak: 0.16 },
};

const bosDurum = () => ({ kx: 0.5 * ORAN, cokme: 0, egim: 0, sag: [...KOL.asagi], sol: [...KOL.asagi], sagAyak: [0.075, 0], solAyak: [0.075, 0] });

/** El biçimleri, avuç uzunluğu 1 kabul edilerek. x: başparmak yönü eksi. */
function elBicimi(isaret) {
  const kokler = [[-0.3, -0.95], [0, -1], [0.26, -0.93], [0.48, -0.8]];
  const acik = { acikEl: [1, 1, 1, 1], yumruk: [0, 0, 0, 0], bir: [1, 0, 0, 0], iki: [1, 1, 0, 0], uc: [1, 1, 1, 0], cimdik: [2, 1, 1, 1], basparmakYukari: [0, 0, 0, 0], basparmakAsagi: [0, 0, 0, 0] }[isaret] || [1, 1, 1, 1];
  const bas = {
    acikEl: [[-0.34, -0.2], [-0.62, -0.48], [-0.86, -0.72], [-1.08, -0.94]],
    cimdik: [[-0.34, -0.2], [-0.56, -0.5], [-0.66, -0.86], [-0.68, -1.2]],
    basparmakYukari: [[-0.3, -0.2], [-0.5, -0.45], [-0.85, -0.6], [-1.2, -0.65]],
    basparmakAsagi: [[-0.3, -0.2], [-0.5, -0.45], [-0.85, -0.6], [-1.2, -0.65]],
  }[isaret] || [[-0.32, -0.2], [-0.5, -0.46], [-0.4, -0.66], [-0.12, -0.7]];
  const p = [[0, 0], ...bas];
  kokler.forEach(([x, y], i) => {
    const yelpaze = (i - 1) * 0.1;
    if (acik[i] === 1) p.push([x, y], [x + yelpaze * 0.45, y - 0.42], [x + yelpaze * 0.75, y - 0.7], [x + yelpaze, y - 0.92]);
    else if (acik[i] === 2) p.push([x, y], [x - 0.16, y - 0.36], [x - 0.3, y - 0.42], [-0.66, -1.24]);
    else p.push([x, y], [x, y - 0.3], [x * 0.9, y - 0.04], [x * 0.85, y + 0.24]);
  });
  return p;
}

export class Kukla {
  constructor() {
    this.d = bosDurum();
    this.hedef = null;
    this.eller = { sag: 'acikEl', sol: 'acikEl' };
    this.yuz = { gulumseme: 20, agizAcikligi: 0, sagGozKirpma: 0, solGozKirpma: 0, kasKaldirma: 0, dudakBuzme: 0 };
    this.donus = 0;
    this.nesne = null;
    this.gizli = false; // "kadrajdan çık"
    this.tutulan = null;
    this.degisti = null;
  }

  sifirla() { this.d = bosDurum(); this.hedef = null; this.eller = { sag: 'acikEl', sol: 'acikEl' }; this.nesne = null; this.gizli = false; this.donus = 0; }

  poz(ad) {
    const p = KUKLA_POZLARI[ad];
    if (!p) return;
    this.gizli = false;
    this.hedef = { ...bosDurum(), kx: this.d.kx, sag: [...p.sag], sol: [...p.sol], egim: p.egim || 0, cokme: p.cokme || 0, sagAyak: [0.075, p.ayak || 0], solAyak: [0.075, 0] };
  }

  #ilerle() {
    if (!this.hedef) return;
    const h = this.hedef, d = this.d;
    let kalan = 0;
    const git = (a, b) => { const y = a + (b - a) * 0.24; kalan = Math.max(kalan, Math.abs(b - y)); return y; };
    for (const k of ['kx', 'cokme', 'egim']) d[k] = git(d[k], h[k]);
    for (const k of ['sag', 'sol', 'sagAyak', 'solAyak']) d[k] = d[k].map((v, i) => git(v, h[k][i]));
    if (kalan < 0.002) { this.d = this.hedef; this.hedef = null; }
  }

  /** Bütün noktalar; yükseklik 1, genişlik ORAN olan düzlemde. */
  noktalar() {
    const d = this.d, n = {};
    const bacak = G.uyluk + G.baldir - 0.004;
    const k = { x: d.kx, y: G.zemin - 0.03 - bacak + d.cokme };
    const e = d.egim * RAD, yukari = { x: Math.sin(e), y: -Math.cos(e) }, yan = { x: Math.cos(e), y: Math.sin(e) };
    const o = { x: k.x + yukari.x * G.govde, y: k.y + yukari.y * G.govde };
    const taraf = (ad, s) => {
      const omuz = { x: o.x + yan.x * s * G.omuz / 2, y: o.y + yan.y * s * G.omuz / 2 };
      const kalca = { x: k.x + s * G.kalca / 2, y: k.y };
      const [a1, a2] = d[ad];
      const yon = (a) => ({ x: s * Math.sin(a * RAD), y: Math.cos(a * RAD) });
      const u = yon(a1), f = yon(a1 + a2);
      const dirsek = { x: omuz.x + u.x * G.ustKol, y: omuz.y + u.y * G.ustKol };
      const bilek = { x: dirsek.x + f.x * G.onKol, y: dirsek.y + f.y * G.onKol };
      const [ax, ay] = d[`${ad}Ayak`];
      const ayak = { x: d.kx + s * ax, y: G.zemin - 0.03 - ay };
      const diz = this.#diz(kalca, ayak, s);
      n[`${ad}Omuz`] = omuz; n[`${ad}Dirsek`] = dirsek; n[`${ad}Bilek`] = bilek; n[`${ad}Kalca`] = kalca; n[`${ad}Diz`] = diz; n[`${ad}AyakBilegi`] = ayak;
      n[`${ad}Topuk`] = { x: ayak.x - s * 0.006, y: ayak.y + 0.022 }; n[`${ad}AyakUcu`] = { x: ayak.x + s * 0.045, y: ayak.y + 0.03 };
      for (const [p, m] of [['Isaret', 0.05], ['Serce', 0.045], ['Basparmak', 0.03]]) n[ad + p] = { x: bilek.x + f.x * m, y: bilek.y + f.y * m };
    };
    taraf('sag', 1); taraf('sol', -1);
    const b = { x: o.x + yukari.x * G.boyun, y: o.y + yukari.y * G.boyun };
    const y = (dx, dy) => ({ x: b.x + yan.x * dx * G.bas + (this.donus / 90) * G.bas * (Math.abs(dx) > 0.9 ? -0.5 : 0.9), y: b.y + yan.y * dx * G.bas + dy * G.bas });
    n.burun = y(0, 0.12); n.sagGoz = y(0.36, -0.12); n.solGoz = y(-0.36, -0.12); n.sagGozIc = y(0.2, -0.12); n.solGozIc = y(-0.2, -0.12); n.sagGozDis = y(0.52, -0.12); n.solGozDis = y(-0.52, -0.12);
    n.sagKulak = y(0.98, 0); n.solKulak = y(-0.98, 0); n.agizSag = y(0.28, 0.5); n.agizSol = y(-0.28, 0.5);
    n.basMerkezi = b;
    return n;
  }

  /** Diz öne doğru bükülür; önden bakınca uyluk kısalır, baldır dik kalır. */
  #diz(kalca, ayak, s) {
    const dx = kalca.x - ayak.x, dy = kalca.y - ayak.y, d = Math.hypot(dx, dy) || 1e-4, bukuk = Math.max(0, 1 - d / (G.uyluk + G.baldir));
    const a = Math.atan2(dx, -dy) + s * bukuk * 0.5;
    return { x: ayak.x + Math.sin(a) * G.baldir, y: ayak.y - Math.cos(a) * G.baldir };
  }

  /** İki parçalı kol: uçları belli, dirseği dışa doğru bükülen çözüm. */
  #kiris(a, b, l1, l2, s) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1e-4) || 1e-4;
    const q = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), h = Math.acos(q), ana = Math.atan2(dy, dx);
    const iki = [ana + h, ana - h].map((t) => ({ x: a.x + Math.cos(t) * l1, y: a.y + Math.sin(t) * l1 }));
    const puan = (p) => s * (p.x - a.x) + (p.y - a.y) * 0.6;
    return puan(iki[0]) > puan(iki[1]) ? iki[0] : iki[1];
  }

  #elNoktalari(taraf, n) {
    const s = taraf === 'sag' ? 1 : -1, isaret = this.eller[taraf], b = n[`${taraf}Bilek`], d = n[`${taraf}Dirsek`];
    // El ön kolun yönüne bakar; başparmak işaretlerinde yumruk yan durur, başparmak dik kalır.
    const aci = isaret === 'basparmakYukari' ? s * 90 * RAD : isaret === 'basparmakAsagi' ? -s * 90 * RAD : Math.atan2(b.x - d.x, -(b.y - d.y));
    const c = Math.cos(aci), t = Math.sin(aci);
    return elBicimi(isaret).map(([x, y]) => { const X = x * s * G.el, Y = y * G.el; return { x: b.x + X * c - Y * t, y: b.y + X * t + Y * c }; });
  }

  /** Göz'ün beklediği biçimde bir kare üretir. */
  kare(zaman, istenen, ayna = true) {
    this.#ilerle();
    const X = (x) => (ayna ? x / ORAN : 1 - x / ORAN), nokta = (p) => ({ x: X(p.x), y: p.y, z: 0, g: 0.99 });
    const s = { en: 640, boy: 480, oran: ORAN, vucutlar: [], eller: [], yuzler: [], nesneler: [] };
    if (this.gizli) return s;
    const n = this.noktalar();
    if (istenen.has('vucut')) {
      const v = {};
      for (const ad of VUCUT) v[ad] = nokta(n[ad]);
      s.vucutlar.push({ noktalar: ekNoktalar(v), buyukluk: G.omuz });
    }
    if (istenen.has('el')) for (const taraf of ['sag', 'sol']) {
      const p = this.#elNoktalari(taraf, n).map(nokta);
      s.eller.push({ taraf, noktalar: p, ...elOku(p, ORAN) });
    }
    if (istenen.has('yuz')) {
      const y = this.yuz, b = n.basMerkezi, r = G.bas, k = (dx, dy) => nokta({ x: b.x + dx * r, y: b.y + dy * r });
      s.yuzler.push({
        noktalar: { burun: nokta(n.burun), alin: k(0, -0.85), cene: k(0, 0.95), sagGoz: nokta(n.sagGoz), solGoz: nokta(n.solGoz), ustDudak: k(0, 0.42), altDudak: k(0, 0.5 + y.agizAcikligi / 400), sagAgiz: nokta(n.agizSag), solAgiz: nokta(n.agizSol), sagYanak: k(0.95, 0.1), solYanak: k(-0.95, 0.1) },
        ifade: { ...y }, donus: { yatay: Math.round(this.donus), dikey: 0, yan: 0 }, cevre: null, cizgiler: null,
        katsayilar: { mouthSmileLeft: y.gulumseme / 100, mouthSmileRight: y.gulumseme / 100, jawOpen: y.agizAcikligi / 100, eyeBlinkRight: y.sagGozKirpma / 100, eyeBlinkLeft: y.solGozKirpma / 100, browInnerUp: y.kasKaldirma / 100, mouthPucker: y.dudakBuzme / 100 },
      });
    }
    if (istenen.has('nesne')) {
      const kutu = (x, y, w, h) => ({ x: X(x) - (ayna ? 0 : w / ORAN), y, w: w / ORAN, h });
      s.nesneler.push({ kod: 'person', ad: 'insan', guven: 96, kutu: kutu(this.d.kx - 0.2, 0.12, 0.4, 0.84) });
      if (this.nesne) s.nesneler.push({ kod: this.nesne, ad: NESNELER[this.nesne], guven: 88, kutu: kutu(n.sagBilek.x - 0.06, n.sagBilek.y - 0.15, 0.12, 0.14) });
    }
    return s;
  }

  /* ---------------------------------------------------------------- fareyle oynatma (x, y: 0-1) */
  tutamaklar() {
    const n = this.noktalar();
    return { sagEl: n.sagBilek, solEl: n.solBilek, sagAyak: n.sagAyakBilegi, solAyak: n.solAyakBilegi, bas: n.basMerkezi, govde: { x: (n.sagKalca.x + n.solKalca.x) / 2, y: n.sagKalca.y - 0.02 } };
  }
  tut(x, y) {
    if (this.gizli) return null;
    let iyi = null, enAz = 0.085;
    for (const [ad, p] of Object.entries(this.tutamaklar())) { const u = Math.hypot(p.x - x * ORAN, p.y - y); if (u < enAz) { enAz = u; iyi = ad; } }
    this.tutulan = iyi;
    if (iyi) this.hedef = null;
    return iyi;
  }
  surukle(x, y) {
    const t = this.tutulan;
    if (!t) return;
    const px = x * ORAN, py = y, d = this.d;
    if (t === 'sagEl' || t === 'solEl') {
      const ad = t.slice(0, 3), s = ad === 'sag' ? 1 : -1, n = this.noktalar(), o = n[`${ad}Omuz`];
      const u = Math.hypot(px - o.x, py - o.y), b = Math.max(0.03, Math.min(G.ustKol + G.onKol - 0.001, u)), h = { x: o.x + ((px - o.x) * b) / (u || 1), y: o.y + ((py - o.y) * b) / (u || 1) };
      const e = this.#kiris(o, h, G.ustKol, G.onKol, s);
      const acisi = (p, q) => Math.atan2(s * (q.x - p.x), q.y - p.y) / RAD;
      const a1 = acisi(o, e); let a2 = acisi(e, h) - a1;
      if (a2 > 180) a2 -= 360; if (a2 < -180) a2 += 360;
      d[ad] = [a1, a2];
    } else if (t === 'bas') d.egim = Math.max(-40, Math.min(40, (Math.atan2(px - d.kx, 0.32) / RAD)));
    else if (t === 'govde') {
      d.kx = Math.max(0.2, Math.min(ORAN - 0.2, px));
      d.cokme = Math.max(0, Math.min(0.22, py - (G.zemin - 0.03 - G.uyluk - G.baldir - 0.02)));
    } else {
      const ad = t.slice(0, 3), s = ad === 'sag' ? 1 : -1;
      d[`${ad}Ayak`] = [Math.max(0.02, Math.min(0.24, s * (px - d.kx))), Math.max(0, Math.min(0.26, G.zemin - 0.03 - py))];
    }
    this.degisti?.();
  }
  birak() { this.tutulan = null; }

  /* ---------------------------------------------------------------- çizim */
  ciz(ctx, en, boy, ayna = true, secenek = {}) {
    const yer = yerlestir(en, boy, ORAN), P = (p) => yer({ x: ayna ? p.x / ORAN : 1 - p.x / ORAN, y: p.y });
    const [, y0] = yer({ x: 0, y: 0 }), [, y1] = yer({ x: 0, y: 1 }), B = y1 - y0;
    if (!secenek.saydam) {
      ctx.fillStyle = '#DDE2FB'; ctx.fillRect(0, 0, en, boy);
      const z = P({ x: 0, y: G.zemin - 0.02 })[1];
      ctx.fillStyle = '#C6CEF6'; ctx.fillRect(0, z, en, boy - z);
    }
    if (this.gizli) return;
    const n = this.noktalar();
    const kol = (liste, renk, k) => { ctx.beginPath(); liste.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p)))); ctx.strokeStyle = renk; ctx.lineWidth = k * B; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
    const daire = (p, r, renk) => { ctx.beginPath(); ctx.arc(...P(p), r * B, 0, 7); ctx.fillStyle = renk; ctx.fill(); };
    const sag = '#3048F0', sol = '#FFC53D', koyu = '#1B1A3D', ten = '#F3C9A5';
    ctx.save();
    kol([n.solKalca, n.solDiz, n.solAyakBilegi], koyu, 0.056); kol([n.sagKalca, n.sagDiz, n.sagAyakBilegi], koyu, 0.056);
    kol([n.solAyakBilegi, n.solAyakUcu], sol, 0.04); kol([n.sagAyakBilegi, n.sagAyakUcu], sag, 0.04);
    ctx.beginPath(); [n.solOmuz, n.sagOmuz, n.sagKalca, n.solKalca].forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p)))); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.lineWidth = 0.055 * B; ctx.stroke(); ctx.fill();
    const om = { x: (n.solOmuz.x + n.sagOmuz.x) / 2, y: (n.solOmuz.y + n.sagOmuz.y) / 2 };
    kol([om, n.basMerkezi], ten, 0.035);
    kol([n.solOmuz, n.solDirsek, n.solBilek], sol, 0.046); kol([n.sagOmuz, n.sagDirsek, n.sagBilek], sag, 0.046);
    if (this.nesne) this.#nesneCiz(ctx, P(n.sagBilek), B);
    for (const t of ['sol', 'sag']) this.#elCiz(ctx, this.#elNoktalari(t, n).map(P), B, ten);
    for (const ad of ['solOmuz', 'sagOmuz', 'solDirsek', 'sagDirsek', 'solDiz', 'sagDiz', 'solKalca', 'sagKalca']) { daire(n[ad], 0.0095, '#fff'); daire(n[ad], 0.0048, koyu); }
    this.#basCiz(ctx, n, P, B, ten, koyu);
    ctx.restore();
  }

  #basCiz(ctx, n, P, B, ten, koyu) {
    const y = this.yuz, [bx, by] = P(n.basMerkezi), r = G.bas * B;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(this.d.egim * RAD * Math.sign(P({ x: 1, y: 0 })[0] - P({ x: 0, y: 0 })[0]));
    ctx.fillStyle = ten; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = koyu; ctx.beginPath(); ctx.arc(0, -r * 0.12, r * 1.06, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(r * 0.2, -r * 0.42, -r * 1.04, -r * 0.16); ctx.fill();
    const kay = (this.donus / 90) * r * 0.9;
    ctx.translate(kay, 0); ctx.lineCap = 'round'; ctx.strokeStyle = koyu; ctx.lineWidth = r * 0.1;
    for (const [s, kirp] of [[1, y.sagGozKirpma], [-1, y.solGozKirpma]]) {
      const a = Math.max(0.06, 1 - kirp / 70) * r * 0.13;
      ctx.beginPath(); ctx.ellipse(s * r * 0.36, r * 0.02, r * 0.11, a, 0, 0, 7); ctx.fill();
      const ky = -r * 0.24 - (y.kasKaldirma / 100) * r * 0.14;
      ctx.lineWidth = r * 0.075; ctx.beginPath(); ctx.moveTo(s * r * 0.2, ky); ctx.lineTo(s * r * 0.52, ky + r * 0.03); ctx.stroke();
    }
    const w = r * (0.24 + y.gulumseme / 420 - y.dudakBuzme / 700), k = (y.gulumseme / 100) * r * 0.24, a = (y.agizAcikligi / 100) * r * 0.36;
    ctx.beginPath(); ctx.moveTo(-w, r * 0.46); ctx.quadraticCurveTo(0, r * 0.46 + k, w, r * 0.46);
    if (a > r * 0.03) { ctx.quadraticCurveTo(0, r * 0.46 + k + a * 1.8, -w, r * 0.46); ctx.fillStyle = '#7A2036'; ctx.fill(); }
    ctx.lineWidth = r * 0.07; ctx.stroke();
    ctx.restore();
  }

  #elCiz(ctx, p, B, ten) {
    ctx.strokeStyle = ten; ctx.fillStyle = ten; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); [0, 1, 5, 9, 13, 17].forEach((i, k) => (k ? ctx.lineTo(...p[i]) : ctx.moveTo(...p[i]))); ctx.closePath(); ctx.lineWidth = 0.014 * B; ctx.stroke(); ctx.fill();
    ctx.lineWidth = 0.0125 * B;
    for (const k of [1, 5, 9, 13, 17]) { ctx.beginPath(); ctx.moveTo(...p[k]); for (let i = 1; i < 4; i++) ctx.lineTo(...p[k + i]); ctx.stroke(); }
  }

  #nesneCiz(ctx, [x, y], B) {
    const s = { cup: '☕', bottle: '🧴', book: '📕', 'cell phone': '📱', banana: '🍌', apple: '🍎', scissors: '✂️', 'sports ball': '⚽', 'teddy bear': '🧸', umbrella: '☂️', cat: '🐈', dog: '🐕' }[this.nesne] || '📦';
    ctx.font = `${0.11 * B}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y - 0.08 * B);
  }
}

export const KUKLA_NESNELERI = ['cup', 'bottle', 'book', 'cell phone', 'banana', 'apple', 'scissors', 'sports ball', 'teddy bear', 'umbrella'];
