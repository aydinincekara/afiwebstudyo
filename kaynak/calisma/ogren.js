// "Poz Öğret": öğrencinin kendi pozlarını, el işaretlerini ve yüz ifadelerini örneklerden tanıma.
// Yöntem en yakın komşu: yeni duruş, kayıtlı örneklerden en çok hangilerine benziyorsa adı odur.
// Görüntü saklanmaz; her örnek yalnızca noktaların birbirine göre yeridir.

const SAKLANAN_VUCUT = ['burun', 'solOmuz', 'sagOmuz', 'solDirsek', 'sagDirsek', 'solBilek', 'sagBilek', 'solKalca', 'sagKalca', 'solDiz', 'sagDiz', 'solAyakBilegi', 'sagAyakBilegi'];
const yuvarla = (v) => Math.round(v * 1000) / 1000;

/** Duruşu, kişinin yerinden ve boyundan bağımsız sayılara çevirir. Görünmeyen noktanın ağırlığı 0 olur. */
export function vucutOzelligi(n, oran = 1, ayna = true) {
  const { solOmuz, sagOmuz, solKalca, sagKalca } = n;
  if (!solOmuz || !sagOmuz || (solOmuz.g ?? 1) < 0.4 || (sagOmuz.g ?? 1) < 0.4) return null;
  const cx = (solOmuz.x + sagOmuz.x) / 2, cy = (solOmuz.y + sagOmuz.y) / 2;
  let boy = Math.hypot((solOmuz.x - sagOmuz.x) * oran, solOmuz.y - sagOmuz.y);
  if (solKalca && sagKalca && Math.min(solKalca.g ?? 1, sagKalca.g ?? 1) >= 0.5) {
    boy = Math.max(boy, Math.hypot(((solKalca.x + sagKalca.x) / 2 - cx) * oran, (solKalca.y + sagKalca.y) / 2 - cy) * 0.6);
  }
  if (boy < 0.02) return null;
  const yon = ayna ? 1 : -1, v = [];
  for (const ad of SAKLANAN_VUCUT) {
    const p = n[ad];
    const g = p && (p.g ?? 1) >= 0.45 ? 1 : 0;
    v.push(g ? yuvarla(((p.x - cx) * oran * yon) / boy) : 0, g ? yuvarla((p.y - cy) / boy) : 0, g);
  }
  return v;
}

/** Sol el aynalanır: sağ elle öğretilen işaret sol elle de tanınır. */
export function elOzelligi(p, taraf, oran = 1, ayna = true) {
  const boy = Math.max(Math.hypot((p[0].x - p[9].x) * oran, p[0].y - p[9].y), Math.hypot((p[5].x - p[17].x) * oran, p[5].y - p[17].y));
  if (boy < 0.01) return null;
  const yon = (taraf === 'sol' ? -1 : 1) * (ayna ? 1 : -1), v = [];
  for (let i = 1; i < 21; i++) v.push(yuvarla(((p[i].x - p[0].x) * oran * yon) / boy), yuvarla((p[i].y - p[0].y) / boy), 1);
  return v;
}

const YUZ_KATSAYILARI = ['browDownLeft', 'browDownRight', 'browInnerUp', 'cheekPuff', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeWideLeft', 'eyeWideRight', 'jawLeft', 'jawOpen', 'jawRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel', 'mouthLeft', 'mouthPucker', 'mouthRight', 'mouthSmileLeft', 'mouthSmileRight', 'noseSneerLeft', 'noseSneerRight'];
export function yuzOzelligi(katsayilar) {
  if (!katsayilar) return null;
  const v = [];
  for (const ad of YUZ_KATSAYILARI) v.push(yuvarla(katsayilar[ad] || 0), 0, 1);
  return v;
}

/** Ortak görünen noktaların ortalama uzaklığı. Ortak nokta azsa karşılaştırma yapılmaz. */
export function fark(a, b) {
  let t = 0, n = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (!a[i + 2] || !b[i + 2]) continue;
    t += (a[i] - b[i]) ** 2 + (a[i + 1] - b[i + 1]) ** 2;
    n++;
  }
  return n < 5 ? Infinity : Math.sqrt(t / n);
}

const TUR_ESIGI = { vucut: 0.42, el: 0.34, yuz: 0.2 };

export class Ogrenen {
  /** @param {'vucut'|'el'|'yuz'} tur  @param siniflar [{ad, ornekler:[[...]]}] */
  constructor(tur, siniflar = []) { this.tur = tur; this.siniflar = siniflar; this.esik = TUR_ESIGI[tur]; this.k = 5; }

  get hazir() { return this.siniflar.filter((s) => s.ornekler.length >= 3).length >= 1; }

  /** @returns {{ad: string|null, guven: number, puanlar: {ad:string, puan:number}[]}} ad null ise "tanımadım" */
  tani(ozellik) {
    const bos = { ad: null, guven: 0, puanlar: this.siniflar.map((s) => ({ ad: s.ad, puan: 0 })) };
    if (!ozellik || !this.hazir) return bos;
    const komsular = [];
    this.siniflar.forEach((s, i) => { for (const o of s.ornekler) komsular.push([fark(ozellik, o), i]); });
    komsular.sort((a, b) => a[0] - b[0]);
    const yakin = komsular.slice(0, Math.min(this.k, komsular.length)).filter(([d]) => Number.isFinite(d));
    if (!yakin.length) return bos;
    const oy = new Array(this.siniflar.length).fill(0);
    let toplam = 0;
    for (const [d, i] of yakin) { const a = 1 / (d + 0.03); oy[i] += a; toplam += a; }
    // Örneklere ne kadar yakınsak o kadar eminiz; eşikten uzak duruşlar hiçbir pozdan sayılmaz.
    const benzerlik = Math.max(0, Math.min(1, 1.6 * (1 - yakin[0][0] / this.esik)));
    const puanlar = this.siniflar.map((s, i) => ({ ad: s.ad, puan: Math.round((oy[i] / toplam) * benzerlik * 100) }));
    const enIyi = puanlar.reduce((a, b) => (b.puan > a.puan ? b : a));
    return { ad: enIyi.puan >= 55 ? enIyi.ad : null, guven: enIyi.puan, puanlar };
  }
}
