// Göz: kamerayı açar, MediaPipe'a gösterir, sonuçları bloklarda kullanılan sade biçime çevirir.
// Görüntü bu bilgisayardan çıkmaz: model dosyaları da, hesap da tarayıcının içindedir.
import { VUCUT, YUZ, YUZ_CEVRESI, YUZ_CIZGILERI, NESNELER } from './noktalar.js';
import { ekNoktalar, hazirPoz, elOku, ifadeOku, basDonusu, Kararli } from './poz.js';
import { vucutOzelligi, elOzelligi, yuzOzelligi } from './ogren.js';

export const ALGILAYICILAR = {
  vucut: { ad: 'vücut', dosya: 'pose_landmarker_lite.task', mb: 5.8 },
  el: { ad: 'el', dosya: 'hand_landmarker.task', mb: 7.8 },
  yuz: { ad: 'yüz', dosya: 'face_landmarker.task', mb: 3.8 },
  nesne: { ad: 'nesne', dosya: 'efficientdet_lite0.tflite', mb: 7.3 },
};

export class KameraHatasi extends Error {
  constructor(kod, mesaj) { super(mesaj); this.name = 'KameraHatasi'; this.kod = kod; }
}

export const KAMERA_ILETILERI = {
  NotAllowedError: ['izin', 'Kameraya izin verilmedi. Adres çubuğundaki kamera simgesinden izin verip yeniden dene.'],
  NotFoundError: ['yok', 'Kamera bulunamadı. Takılı mı bak, sonra yeniden dene.'],
  NotReadableError: ['mesgul', 'Kamera açılamadı. Zoom, Teams ya da başka bir sekme kullanıyor olabilir; onu kapatıp yeniden dene.'],
  OverconstrainedError: ['uymuyor', 'Bu kamera istenen görüntüyü veremiyor. Ayarlardan başka bir kamera seç.'],
  SecurityError: ['guvenli', 'Kamera yalnızca BASLAT.bat ile ya da https adresinden açılan sayfada çalışır.'],
};

function kameraHatasi(h) {
  // İzni tarayıcı değil bilgisayarın kendisi vermiyorsa ("Permission denied by system") sayfadan yapılacak bir şey yoktur
  if (h?.name === 'NotAllowedError' && /system/i.test(h.message)) return new KameraHatasi('izin', "Bilgisayarın ayarlarında kamera kapalı. Windows'ta Ayarlar > Gizlilik ve güvenlik > Kamera bölümünden aç, sonra yeniden dene.");
  const m = KAMERA_ILETILERI[h?.name];
  return m ? new KameraHatasi(m[0], m[1]) : new KameraHatasi('bilinmiyor', `Kamera açılamadı: ${h?.message || h}`);
}

/** MediaPipe kamera karesini WebGL ile okur; hesap işlemcide yapılsa bile WebGL gerekir. */
function webglVar() {
  try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return Boolean(g); } catch { return false; }
}
const WEBGL_YOK = 'Tarayıcının donanım hızlandırması kapalı; yapay zekâ kamera görüntüsünü onunla okur. Tarayıcı ayarlarında "donanım hızlandırma" diye ara, aç ve yeniden dene.';

/** MediaPipe'ın ham sonucunu stüdyonun biçimine çevirir. Ayna açıksa x, ekranda görülen yöne göre verilir. */
export function sadelestir(ham, en, boy, ayna) {
  const X = (x) => (ayna ? 1 - x : x);
  const nokta = (p) => ({ x: X(p.x), y: p.y, z: p.z || 0, g: p.visibility ?? 1 });
  const oran = en / boy;
  const s = { en, boy, oran, vucutlar: [], eller: [], yuzler: [], nesneler: [] };

  for (const dizi of ham.vucut?.landmarks || []) {
    const n = {};
    dizi.forEach((p, i) => { n[VUCUT[i]] = nokta(p); });
    ekNoktalar(n);
    s.vucutlar.push({ noktalar: n, buyukluk: Math.hypot(n.solOmuz.x - n.sagOmuz.x, n.solOmuz.y - n.sagOmuz.y) });
  }
  s.vucutlar.sort((a, b) => b.buyukluk - a.buyukluk); // kameraya en yakın kişi birinci

  (ham.el?.landmarks || []).forEach((dizi, i) => {
    const etiket = ham.el.handedness?.[i]?.[0]?.categoryName;
    const noktalar = dizi.map(nokta);
    let taraf = etiket === 'Left' ? 'sol' : 'sag';
    // Vücut da izleniyorsa bileğe bakmak daha güvenilirdir: el, hangi bileğin yanındaysa onundur.
    const v = s.vucutlar[0]?.noktalar;
    if (v && s.vucutlar.length === 1) {
      const uz = (b) => (b.g > 0.6 ? Math.hypot((b.x - noktalar[0].x) * oran, b.y - noktalar[0].y) : Infinity);
      const sol = uz(v.solBilek), sag = uz(v.sagBilek);
      if (Math.min(sol, sag) < 0.12 && Math.max(sol, sag) > Math.min(sol, sag) * 2.5) taraf = sol < sag ? 'sol' : 'sag';
    }
    s.eller.push({ taraf, noktalar, ...elOku(noktalar, oran) });
  });

  (ham.yuz?.faceLandmarks || []).forEach((dizi, i) => {
    const katsayilar = {};
    for (const k of ham.yuz.faceBlendshapes?.[i]?.categories || []) katsayilar[k.categoryName] = k.score;
    const n = {};
    for (const [ad, sira] of Object.entries(YUZ)) if (dizi[sira]) n[ad] = nokta(dizi[sira]);
    const d = basDonusu(ham.yuz.facialTransformationMatrixes?.[i]?.data);
    const yon = ayna ? 1 : -1;
    s.yuzler.push({
      noktalar: n, katsayilar, ifade: ifadeOku(katsayilar),
      donus: { yatay: -d.yatay * yon, dikey: d.dikey, yan: d.yan * yon },
      cevre: YUZ_CEVRESI.map((k) => nokta(dizi[k])), cizgiler: YUZ_CIZGILERI.map((c) => c.map((k) => nokta(dizi[k]))),
    });
  });

  for (const b of ham.nesne?.detections || []) {
    const k = b.categories[0], q = b.boundingBox;
    if (!k || !q) continue;
    const x = q.originX / en, w = q.width / en;
    s.nesneler.push({ kod: k.categoryName, ad: NESNELER[k.categoryName] || k.categoryName, guven: Math.round(k.score * 100), kutu: { x: ayna ? 1 - x - w : x, y: q.originY / boy, w, h: q.height / boy } });
  }
  return s;
}

export class Goz {
  /** @param {{kok: string}} ayar kok: mediapipe/ ve modeller/ klasörlerinin bulunduğu adres */
  constructor(ayar = {}) {
    this.kok = ayar.kok || 'afi/';
    this.istenen = new Set();
    this.algilayici = {}; // adı -> hazır MediaPipe görevi
    this.dinleyenler = new Set();
    this.durumDinleyen = new Set();
    this.ogrenen = { vucut: null, el: null, yuz: null };
    this.durum = 'kapali'; // kapali | aciliyor | acik
    this.kaynak = null; // kamera | kukla
    this.ayna = true;
    this.kisi = 1;
    this.fps = 0;
    this.yukleme = null; // { ad, yuzde }
    this.video = null;
    this.kukla = null;
    this.sonuc = null;
    this.#kararli();
  }

  #kararli() {
    this.k = { poz: new Kararli(200), ozelPoz: new Kararli(250), ozelYuz: new Kararli(250), sagEl: new Kararli(150), solEl: new Kararli(150), ozelEl: new Kararli(200) };
  }

  dinle(fn) { this.dinleyenler.add(fn); return () => this.dinleyenler.delete(fn); }
  durumDinle(fn) { this.durumDinleyen.add(fn); return () => this.durumDinleyen.delete(fn); }
  #haber() { for (const fn of [...this.durumDinleyen]) fn(this); }

  /** Kullanılacak algılayıcıları bildirir. Kamera açıksa eksik modeli hemen yükler. */
  iste(...adlar) {
    let yeni = false;
    for (const ad of adlar) {
      if (ad === 'kalabalik') { if (this.kisi !== 4) { this.kisi = 4; yeni = true; } } else if (ALGILAYICILAR[ad] && !this.istenen.has(ad)) { this.istenen.add(ad); yeni = true; }
    }
    if (yeni && this.durum === 'acik' && this.kaynak === 'kamera') this.#modelleriYukle().catch((h) => this.#hata(h));
    if (yeni) this.#haber();
  }
  birak() { this.istenen.clear(); this.kisi = 1; }

  #hata(h) { this.hata = h; console.error(h); this.#haber(); }

  /** @param {{kaynak?: 'kamera'|'kukla', kameraKimligi?: string}} secenek */
  async ac(secenek = {}) {
    const kaynak = secenek.kaynak || 'kamera';
    if (this.durum !== 'kapali') {
      if (this.kaynak === kaynak && (!secenek.kameraKimligi || secenek.kameraKimligi === this.kameraKimligi)) return this.acilis;
      this.kapat();
    }
    this.kaynak = kaynak;
    this.kameraKimligi = secenek.kameraKimligi || null;
    this.hata = null;
    this.durum = 'aciliyor';
    this.#kararli();
    const sira = (this.sira = (this.sira || 0) + 1);
    this.#haber();
    this.acilis = (async () => {
      if (kaynak === 'kamera') {
        await this.#kamerayiAc(sira);
        await this.#modelleriYukle();
      } else if (!this.kukla) throw new KameraHatasi('kukla', 'Kukla yalnızca stüdyoda bulunur.');
      if (this.sira !== sira) throw new KameraHatasi('vazgecildi', 'Kamera kapatıldı.');
      this.durum = 'acik';
      this.#haber();
      this.#dongu(sira);
    })();
    try { await this.acilis; }
    catch (h) {
      if (this.sira === sira) { this.kapat(); this.hata = h; this.#haber(); }
      throw h;
    }
    return this.acilis;
  }

  async #kamerayiAc(sira) {
    if (!navigator.mediaDevices?.getUserMedia) throw kameraHatasi({ name: 'SecurityError' });
    if (!webglVar()) throw new KameraHatasi('webgl', WEBGL_YOK);
    const istek = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } };
    if (this.kameraKimligi) istek.deviceId = { exact: this.kameraKimligi };
    let akis;
    try { akis = await navigator.mediaDevices.getUserMedia({ video: istek, audio: false }); }
    catch (h) { throw kameraHatasi(h); }
    if (this.sira !== sira) { akis.getTracks().forEach((t) => t.stop()); throw new KameraHatasi('vazgecildi', 'Kamera kapatıldı.'); }
    this.akis = akis;
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.srcObject = akis;
    await v.play();
    akis.getVideoTracks()[0].addEventListener('ended', () => { if (this.akis === akis) { this.kapat(); this.#hata(new KameraHatasi('koptu', 'Kameranın bağlantısı koptu. Kablosunu kontrol edip yeniden aç.')); } });
    this.video = v;
  }

  async #modelleriYukle() {
    const eksik = [...this.istenen].filter((ad) => !this.algilayici[ad] || (ad === 'vucut' && this.algilayiciKisi !== this.kisi));
    if (!eksik.length) return;
    if (!this.kitaplik) {
      this.kitaplik = import(/* @vite-ignore */ new URL('mediapipe/vision_bundle.mjs', new URL(this.kok, document.baseURI)).href);
      this.kitaplik.catch(() => { this.kitaplik = null; });
    }
    let M;
    try { M = await this.kitaplik; }
    catch { throw new KameraHatasi('dosya', location.protocol === 'file:' ? 'Yapay zekâ dosyaları çift tıklamayla açılan sayfada yüklenmez. Klasördeki BASLAT.bat ile aç.' : 'Yapay zekâ dosyaları yüklenemedi. "mediapipe" klasörü eksik olabilir.'); }
    const taban = new URL(this.kok, document.baseURI);
    const dosyalar = { wasmLoaderPath: new URL('mediapipe/wasm/vision_wasm_internal.js', taban).href, wasmBinaryPath: new URL('mediapipe/wasm/vision_wasm_internal.wasm', taban).href };
    for (const ad of eksik) {
      const a = ALGILAYICILAR[ad];
      this.yukleme = { ad: a.ad, yuzde: 0 };
      this.#haber();
      const model = await this.#indir(new URL(`modeller/${a.dosya}`, taban).href, a);
      let canvas;
      const kur = (delegate) => {
        canvas = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1);
        const ortak = { baseOptions: { modelAssetBuffer: model, delegate }, runningMode: 'VIDEO', canvas };
        if (ad === 'vucut') return M.PoseLandmarker.createFromOptions(dosyalar, { ...ortak, numPoses: this.kisi });
        if (ad === 'el') return M.HandLandmarker.createFromOptions(dosyalar, { ...ortak, numHands: 2 });
        if (ad === 'yuz') return M.FaceLandmarker.createFromOptions(dosyalar, { ...ortak, numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
        return M.ObjectDetector.createFromOptions(dosyalar, { ...ortak, scoreThreshold: 0.45, maxResults: 8 });
      };
      let gorev;
      const once = this.islemci || 'GPU';
      try { gorev = await kur(once); }
      catch (h) {
        if (once === 'CPU') throw h;
        this.islemci = 'CPU'; // ekran kartı kullanılamıyorsa işlemciyle sürer, yalnızca daha yavaş
        gorev = await kur('CPU');
      }
      if (ad === 'vucut') { this.algilayici.vucut?.close?.(); this.algilayiciKisi = this.kisi; }
      this.algilayici[ad] = gorev;
      canvas.addEventListener('webglcontextlost', () => { if (this.algilayici[ad] === gorev) this.#yenidenKur(); });
    }
    this.yukleme = null;
    this.#haber();
  }

  #gorevleriBirak() { for (const g of Object.values(this.algilayici)) { try { g.close(); } catch { /* bozulmuş görev */ } } this.algilayici = {}; }

  /** Bilgisayar uykudan dönünce ya da ekran kartı sıfırlanınca modeller görmez olur; yeniden kurulurlar. */
  #yenidenKur() {
    this.#gorevleriBirak();
    if (this.durum !== 'acik' || this.kaynak !== 'kamera') return;
    const simdi = performance.now();
    if (simdi - (this.sonKurulum ?? -1e9) < 10000) { this.kapat(); this.#hata(new KameraHatasi('webgl', WEBGL_YOK)); return; }
    this.sonKurulum = simdi;
    this.#modelleriYukle().catch((h) => { this.kapat(); this.#hata(h); });
  }

  async #indir(adres, a) {
    let yanit;
    try { yanit = await fetch(adres); if (!yanit.ok) throw new Error(String(yanit.status)); }
    catch { throw new KameraHatasi('dosya', `"${a.dosya}" yüklenemedi. "modeller" klasörü eksik ya da sitenin durduğu yer bu dosyayı vermiyor.`); }
    const toplam = Number(yanit.headers.get('Content-Length')) || a.mb * 1e6;
    const parcalar = [];
    let boy = 0;
    const okuyucu = yanit.body.getReader();
    for (;;) {
      const { value, done } = await okuyucu.read();
      if (done) break;
      parcalar.push(value);
      boy += value.length;
      const y = Math.min(99, Math.round((boy / toplam) * 100));
      if (y !== this.yukleme?.yuzde) { this.yukleme = { ad: a.ad, yuzde: y }; this.#haber(); }
    }
    const veri = new Uint8Array(boy);
    let i = 0;
    for (const p of parcalar) { veri.set(p, i); i += p.length; }
    return veri;
  }

  #dongu(sira) {
    const zamanlar = [];
    let sonHaber = 0, sonVideo = -1;
    const kare = () => {
      if (this.sira !== sira || this.durum !== 'acik') return;
      sonraki();
      const zaman = performance.now();
      let s;
      if (this.kaynak === 'kukla') s = this.kukla.kare(zaman, this.istenen, this.ayna);
      else {
        const v = this.video;
        if (!v || v.readyState < 2 || v.currentTime === sonVideo) return;
        sonVideo = v.currentTime;
        const ham = {};
        for (const ad of this.istenen) {
          const g = this.algilayici[ad];
          if (!g) continue;
          try { ham[ad] = g.detectForVideo(v, zaman); }
          catch (h) { console.error(h); this.#gorevleriBirak(); this.kapat(); this.#hata(new KameraHatasi('algi', 'Algılama durdu. Kamerayı yeniden aç; yine durursa sayfayı yenile.')); return; }
        }
        s = sadelestir(ham, v.videoWidth, v.videoHeight, this.ayna);
      }
      s.zaman = zaman;
      this.#yorumla(s, zaman);
      this.sonuc = s;
      zamanlar.push(zaman);
      while (zamanlar[0] < zaman - 1000) zamanlar.shift();
      this.fps = zamanlar.length;
      for (const fn of [...this.dinleyenler]) { try { fn(s); } catch (h) { console.error(h); } }
      if (zaman - sonHaber > 500) { sonHaber = zaman; this.#haber(); }
    };
    // Sekme arkada kalsa da kart kumandası sürsün diye kare çağrısının yanında yedek bir sayaç vardır.
    const sonraki = () => {
      let calisti = false;
      const bir = () => { if (!calisti) { calisti = true; clearTimeout(yedek); kare(); } };
      const yedek = setTimeout(bir, 250);
      requestAnimationFrame(bir);
    };
    sonraki();
  }

  /** Hazır ve öğretilmiş pozları bulur, titremeyi süzer. */
  #yorumla(s, zaman) {
    const k = this.k;
    const v = s.vucutlar[0];
    k.poz.yeni(v ? hazirPoz(v.noktalar, s.oran) : null, zaman);
    s.poz = { hazir: k.poz.deger, sure: k.poz.sure(zaman), ozel: null, guven: 0, puanlar: [] };
    if (this.ogrenen.vucut?.hazir) {
      const t = this.ogrenen.vucut.tani(v && vucutOzelligi(v.noktalar, s.oran, this.ayna));
      k.ozelPoz.yeni(t.ad, zaman);
      Object.assign(s.poz, { ozel: k.ozelPoz.deger, ozelSure: k.ozelPoz.sure(zaman), guven: t.guven, puanlar: t.puanlar });
    }
    const sag = s.eller.find((e) => e.taraf === 'sag'), sol = s.eller.find((e) => e.taraf === 'sol');
    k.sagEl.yeni(sag?.isaret ?? null, zaman);
    k.solEl.yeni(sol?.isaret ?? null, zaman);
    s.isaret = { sag: k.sagEl.deger, sol: k.solEl.deger, ozel: null, guven: 0, puanlar: [] };
    if (this.ogrenen.el?.hazir) {
      let iyi = null;
      for (const e of s.eller) {
        const t = this.ogrenen.el.tani(elOzelligi(e.noktalar, e.taraf, s.oran, this.ayna));
        if (!iyi || t.guven > iyi.guven) iyi = t;
      }
      k.ozelEl.yeni(iyi?.ad ?? null, zaman);
      Object.assign(s.isaret, { ozel: k.ozelEl.deger, guven: iyi?.guven || 0, puanlar: iyi?.puanlar || [] });
    }
    s.ifade = { ozel: null, guven: 0, puanlar: [] };
    if (this.ogrenen.yuz?.hazir) {
      const t = this.ogrenen.yuz.tani(yuzOzelligi(s.yuzler[0]?.katsayilar));
      k.ozelYuz.yeni(t.ad, zaman);
      s.ifade = { ozel: k.ozelYuz.deger, guven: t.guven, puanlar: t.puanlar };
    }
  }

  kapat() {
    this.sira = (this.sira || 0) + 1;
    this.akis?.getTracks().forEach((t) => t.stop());
    if (this.video) this.video.srcObject = null;
    this.akis = null;
    this.video = null;
    this.sonuc = null;
    this.yukleme = null;
    this.fps = 0;
    if (this.durum !== 'kapali') { this.durum = 'kapali'; this.#haber(); }
  }

  /** O anki görüntüyü (kamera ya da kukla) verilen yüzeye çizer. */
  goruntuCiz(ctx, en, boy) {
    if (this.kaynak === 'kukla' && this.kukla) { this.kukla.ciz(ctx, en, boy, this.ayna); return true; }
    const v = this.video;
    if (!v || v.readyState < 2) return false;
    // Alanı boşluk bırakmadan doldur, taşan kenarı kırp.
    const olcek = Math.max(en / v.videoWidth, boy / v.videoHeight);
    const w = v.videoWidth * olcek, h = v.videoHeight * olcek;
    ctx.save();
    if (this.ayna) { ctx.translate(en, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, (en - w) / 2, (boy - h) / 2, w, h);
    ctx.restore();
    return true;
  }
}
