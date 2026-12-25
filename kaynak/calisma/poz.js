// Noktalardan anlam çıkarma: açı, uzaklık, hazır pozlar, el işaretleri, yüz ifadeleri.
// Burada görüntü yok, yalnızca koordinat var. x ve y 0 ile 1 arasındadır; oran = görüntünün eni / boyu.

export const POZLAR = {
  duz: 'düz duruş',
  kollarYukarida: 'kollar yukarıda',
  sagKolYukarida: 'sağ kol yukarıda',
  solKolYukarida: 'sol kol yukarıda',
  tPozu: 'kollar yana açık (T)',
  ellerBelde: 'eller belde',
  sagaEgilme: 'sağa eğilme',
  solaEgilme: 'sola eğilme',
  comelme: 'çömelme',
  tekAyak: 'tek ayak üstünde',
};

export const ISARETLER = {
  yumruk: 'yumruk',
  acikEl: 'açık el',
  bir: 'bir parmak',
  iki: 'iki parmak',
  uc: 'üç parmak',
  cimdik: 'çimdik',
  basparmakYukari: 'başparmak yukarı',
  basparmakAsagi: 'başparmak aşağı',
};

export const IFADELER = {
  gulumseme: 'gülümseme',
  agizAcikligi: 'ağız açıklığı',
  sagGozKirpma: 'sağ göz kırpma',
  solGozKirpma: 'sol göz kırpma',
  kasKaldirma: 'kaş kaldırma',
  dudakBuzme: 'dudak büzme',
};

const GORUNUR = 0.5;
const orta = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, g: Math.min(a.g ?? 1, b.g ?? 1) });
export const uzaklik = (a, b, oran = 1) => Math.hypot((a.x - b.x) * oran, a.y - b.y);

/** b köşesindeki açı, 0-180 derece. */
export function aci(a, b, c, oran = 1) {
  const ax = (a.x - b.x) * oran, ay = a.y - b.y, cx = (c.x - b.x) * oran, cy = c.y - b.y;
  const boy = Math.hypot(ax, ay) * Math.hypot(cx, cy);
  if (!boy) return 0;
  return (Math.acos(Math.max(-1, Math.min(1, (ax * cx + ay * cy) / boy))) * 180) / Math.PI;
}

/** Bloklarda adıyla seçilen eklem açıları: [uç, köşe, uç] */
export const EKLEMLER = {
  sagDirsek: ['sagOmuz', 'sagDirsek', 'sagBilek'], solDirsek: ['solOmuz', 'solDirsek', 'solBilek'],
  sagOmuz: ['sagKalca', 'sagOmuz', 'sagDirsek'], solOmuz: ['solKalca', 'solOmuz', 'solDirsek'],
  sagKalca: ['sagOmuz', 'sagKalca', 'sagDiz'], solKalca: ['solOmuz', 'solKalca', 'solDiz'],
  sagDiz: ['sagKalca', 'sagDiz', 'sagAyakBilegi'], solDiz: ['solKalca', 'solDiz', 'solAyakBilegi'],
};

/** Eklemden bağımsız iki yararlı nokta: başın ve gövdenin ortası. */
export function ekNoktalar(n) {
  if (n.solKulak && n.sagKulak) n.bas = orta(n.solKulak, n.sagKulak);
  if (n.solOmuz && n.sagKalca) n.govde = orta(orta(n.solOmuz, n.sagOmuz), orta(n.solKalca, n.sagKalca));
  return n;
}

/** Gövdenin dikten sapması, derece. Artı: kişi kendi sağına, eksi: kendi soluna eğiliyor. */
export function govdeEgimi(n, oran = 1) {
  const o = orta(n.solOmuz, n.sagOmuz), k = orta(n.solKalca, n.sagKalca);
  const yon = Math.sign(n.sagOmuz.x - n.solOmuz.x) || 1;
  return (Math.atan2((o.x - k.x) * oran * yon, k.y - o.y) * 180) / Math.PI;
}

/** Vücut noktalarından hazır pozlardan birini bulur; hiçbiri değilse null. */
export function hazirPoz(n, oran = 1) {
  const { burun, solOmuz, sagOmuz, solDirsek, sagDirsek, solBilek, sagBilek, solKalca, sagKalca, solDiz, sagDiz, solAyakBilegi, sagAyakBilegi } = n;
  const gor = (...l) => l.every((p) => p && (p.g ?? 1) >= GORUNUR);
  if (!gor(solOmuz, sagOmuz)) return null;
  const kalcaVar = gor(solKalca, sagKalca);
  const omuz = Math.max(uzaklik(solOmuz, sagOmuz, oran), kalcaVar ? uzaklik(orta(solOmuz, sagOmuz), orta(solKalca, sagKalca), oran) * 0.55 : 0);
  if (omuz < 0.02) return null;

  if (kalcaVar && gor(solDiz, sagDiz, solAyakBilegi, sagAyakBilegi)) {
    const uyluk = (solDiz.y + sagDiz.y - solKalca.y - sagKalca.y) / 2;
    const baldirSol = solAyakBilegi.y - solDiz.y, baldirSag = sagAyakBilegi.y - sagDiz.y;
    const baldir = Math.max(baldirSol, baldirSag);
    if (baldir > omuz * 0.4 && uyluk < baldir * 0.55 && Math.abs(solAyakBilegi.y - sagAyakBilegi.y) < baldir * 0.35) return 'comelme';
    if (Math.abs(solAyakBilegi.y - sagAyakBilegi.y) > omuz * 0.55) return 'tekAyak';
  }
  if (kalcaVar) {
    const e = govdeEgimi(n, oran);
    if (e > 15) return 'sagaEgilme';
    if (e < -15) return 'solaEgilme';
  }

  const basHizasi = burun && gor(burun) ? burun.y : (solOmuz.y + sagOmuz.y) / 2 - omuz * 0.6;
  const kolBilgisi = (o, d, b) => {
    if (!gor(d, b)) return { yukari: false, asagi: true, yana: false };
    const disari = Math.sign(o.x - (solOmuz.x + sagOmuz.x) / 2) || 1;
    return {
      yukari: b.y < basHizasi - omuz * 0.05,
      asagi: b.y > o.y + omuz * 0.35,
      yana: Math.abs(b.y - o.y) < omuz * 0.5 && (b.x - o.x) * disari * oran > omuz * 0.75 && aci(o, d, b, oran) > 140,
    };
  };
  const sag = kolBilgisi(sagOmuz, sagDirsek, sagBilek), sol = kolBilgisi(solOmuz, solDirsek, solBilek);
  if (sag.yukari && sol.yukari) return 'kollarYukarida';
  if (sag.yana && sol.yana) return 'tPozu';
  if (sag.yukari) return 'sagKolYukarida';
  if (sol.yukari) return 'solKolYukarida';
  if (kalcaVar && gor(sagDirsek, solDirsek, sagBilek, solBilek)) {
    const belde = (o, d, b, k) => uzaklik(b, k, oran) < omuz * 0.62 && aci(o, d, b, oran) < 140
      && (d.x - k.x) * Math.sign(o.x - (solOmuz.x + sagOmuz.x) / 2) * oran > omuz * 0.28;
    if (belde(sagOmuz, sagDirsek, sagBilek, sagKalca) && belde(solOmuz, solDirsek, solBilek, solKalca)) return 'ellerBelde';
  }
  return sag.asagi && sol.asagi ? 'duz' : null;
}

/* ------------------------------------------------------------------ el */

const PARMAKLAR = [['isaret', 5, 6, 8], ['orta', 9, 10, 12], ['yuzuk', 13, 14, 16], ['serce', 17, 18, 20]];

/** 21 noktadan açık parmakları, çimdik açıklığını ve işareti çıkarır. */
export function elOku(p, oran = 1) {
  const u = (a, b) => uzaklik(p[a], p[b], oran);
  const avuc = Math.max(u(0, 9), u(5, 17) * 1.1, 1e-6);
  const acik = {};
  for (const [ad, kok, eklem, uc] of PARMAKLAR) acik[ad] = u(0, uc) > u(0, eklem) * 1.12 && u(kok, uc) > avuc * 0.48;
  acik.basparmak = u(17, 4) > u(17, 3) * 1.06 && u(5, 4) > avuc * 0.42;
  const sayi = Object.values(acik).filter(Boolean).length;
  // 100: başparmak ile işaret parmağı tam açık, 0: birbirine değiyor
  const cimdik = Math.max(0, Math.min(100, ((u(4, 8) / avuc - 0.18) / 1.1) * 100));
  const uzun = ['isaret', 'orta', 'yuzuk', 'serce'].filter((a) => acik[a]).length;

  let isaret = null;
  const cimdikte = u(4, 8) < avuc * 0.32 && u(5, 8) > avuc * 0.4;
  if (cimdikte && uzun <= 4) isaret = 'cimdik';
  else if (uzun === 4) isaret = 'acikEl';
  else if (uzun === 3 && acik.isaret && acik.orta && acik.yuzuk) isaret = 'uc';
  else if (uzun === 2 && acik.isaret && acik.orta) isaret = 'iki';
  else if (uzun === 1 && acik.isaret) isaret = 'bir';
  else if (uzun === 0) {
    const dikey = (p[2].y - p[4].y) / avuc; // artı: yukarı
    const yatay = Math.abs(p[4].x - p[2].x) * oran / avuc;
    if (acik.basparmak && dikey > 0.35 && dikey > yatay * 0.8) isaret = 'basparmakYukari';
    else if (acik.basparmak && dikey < -0.35 && -dikey > yatay * 0.8) isaret = 'basparmakAsagi';
    else isaret = 'yumruk';
  }
  return { acik, parmak: sayi, cimdik: Math.round(cimdik), isaret };
}

/* ------------------------------------------------------------------ yüz */

const yuzde = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100);

/** MediaPipe'ın 52 yüz katsayısından bloklardaki altı ifadeyi çıkarır (0-100). */
export function ifadeOku(b) {
  const v = (ad) => b[ad] || 0;
  return {
    gulumseme: yuzde((v('mouthSmileLeft') + v('mouthSmileRight')) / 2),
    agizAcikligi: yuzde(v('jawOpen') * 1.25),
    sagGozKirpma: yuzde(v('eyeBlinkRight') * 1.35 - 0.1),
    solGozKirpma: yuzde(v('eyeBlinkLeft') * 1.35 - 0.1),
    kasKaldirma: yuzde(v('browInnerUp')),
    dudakBuzme: yuzde(v('mouthPucker')),
  };
}

/** 4x4 dönüşüm matrisinden başın dönüşü: yatay (sağa/sola), dikey (yukarı/aşağı), yan (omuza yatırma), derece. */
export function basDonusu(m) {
  if (!m) return { yatay: 0, dikey: 0, yan: 0 };
  const d = 180 / Math.PI;
  return {
    yatay: Math.round(Math.atan2(m[8], m[10]) * d),
    dikey: Math.round(Math.asin(Math.max(-1, Math.min(1, m[9]))) * d), // artı: yukarı
    yan: Math.round(Math.atan2(m[1], m[5]) * d),
  };
}

/* ------------------------------------------------------------------ kararlılık */

/** Bir değer ancak `ms` boyunca aynı kalınca kabul edilir; titreyen algı olayları peş peşe tetiklemez. */
export class Kararli {
  constructor(ms = 180) { this.ms = ms; this.deger = null; this.aday = null; this.adayZamani = 0; this.degisti = 0; }
  yeni(v, zaman) {
    if (v !== this.aday) { this.aday = v; this.adayZamani = zaman; }
    if (this.aday !== this.deger && zaman - this.adayZamani >= this.ms) { this.deger = this.aday; this.degisti = zaman; return true; }
    return false;
  }
  sure(zaman) { return (zaman - this.degisti) / 1000; }
}
