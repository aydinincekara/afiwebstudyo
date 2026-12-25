// MediaPipe'ın verdiği noktaların Türkçe adları ve sırası.
// "sol" ve "sag" kameradaki kişinin kendi solu ve sağıdır.

/** 33 vücut noktası (Pose Landmarker sırası). */
export const VUCUT = [
  'burun', 'solGozIc', 'solGoz', 'solGozDis', 'sagGozIc', 'sagGoz', 'sagGozDis', 'solKulak', 'sagKulak', 'agizSol', 'agizSag',
  'solOmuz', 'sagOmuz', 'solDirsek', 'sagDirsek', 'solBilek', 'sagBilek', 'solSerce', 'sagSerce', 'solIsaret', 'sagIsaret',
  'solBasparmak', 'sagBasparmak', 'solKalca', 'sagKalca', 'solDiz', 'sagDiz', 'solAyakBilegi', 'sagAyakBilegi',
  'solTopuk', 'sagTopuk', 'solAyakUcu', 'sagAyakUcu',
];

/** İskeleti çizerken birleştirilen noktalar. */
export const KEMIKLER = [
  ['solOmuz', 'sagOmuz'], ['solOmuz', 'solKalca'], ['sagOmuz', 'sagKalca'], ['solKalca', 'sagKalca'],
  ['solOmuz', 'solDirsek'], ['solDirsek', 'solBilek'], ['sagOmuz', 'sagDirsek'], ['sagDirsek', 'sagBilek'],
  ['solKalca', 'solDiz'], ['solDiz', 'solAyakBilegi'], ['sagKalca', 'sagDiz'], ['sagDiz', 'sagAyakBilegi'],
  ['solAyakBilegi', 'solAyakUcu'], ['sagAyakBilegi', 'sagAyakUcu'],
];

/** 21 el noktası (Hand Landmarker sırası). */
export const EL = [
  'bilek', 'basparmak1', 'basparmak2', 'basparmak3', 'basparmakUcu', 'isaret1', 'isaret2', 'isaret3', 'isaretUcu',
  'orta1', 'orta2', 'orta3', 'ortaUcu', 'yuzuk1', 'yuzuk2', 'yuzuk3', 'yuzukUcu', 'serce1', 'serce2', 'serce3', 'serceUcu',
];
export const EL_KEMIKLERI = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

/** Yüz Landmarker'ın 478 noktasından bloklarda kullanılanlar. */
export const YUZ = { burun: 1, alin: 10, cene: 152, sagGoz: 468, solGoz: 473, ustDudak: 13, altDudak: 14, sagAgiz: 61, solAgiz: 291, sagYanak: 234, solYanak: 454 };
export const YUZ_CEVRESI = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
export const YUZ_CIZGILERI = [
  [33, 160, 158, 133, 153, 144, 33], [362, 385, 387, 263, 373, 380, 362], // gözler
  [70, 63, 105, 66, 107], [336, 296, 334, 293, 300], // kaşlar
  [61, 40, 37, 0, 267, 270, 291, 321, 314, 17, 84, 91, 61], // dudak
  [168, 6, 197, 195, 5, 4, 1], // burun
];

/** Nesne tanıma modelinin bildiği 80 şey. Bloklarda Türkçe adı görünür. */
export const NESNELER = {
  person: 'insan', bicycle: 'bisiklet', car: 'araba', motorcycle: 'motosiklet', airplane: 'uçak', bus: 'otobüs', train: 'tren', truck: 'kamyon', boat: 'tekne',
  'traffic light': 'trafik ışığı', 'fire hydrant': 'yangın musluğu', 'stop sign': 'dur levhası', 'parking meter': 'parkmetre', bench: 'bank',
  bird: 'kuş', cat: 'kedi', dog: 'köpek', horse: 'at', sheep: 'koyun', cow: 'inek', elephant: 'fil', bear: 'ayı', zebra: 'zebra', giraffe: 'zürafa',
  backpack: 'sırt çantası', umbrella: 'şemsiye', handbag: 'el çantası', tie: 'kravat', suitcase: 'bavul', frisbee: 'frizbi', skis: 'kayak', snowboard: 'kar kayağı tahtası',
  'sports ball': 'top', kite: 'uçurtma', 'baseball bat': 'beyzbol sopası', 'baseball glove': 'beyzbol eldiveni', skateboard: 'kaykay', surfboard: 'sörf tahtası', 'tennis racket': 'tenis raketi',
  bottle: 'şişe', 'wine glass': 'kadeh', cup: 'bardak', fork: 'çatal', knife: 'bıçak', spoon: 'kaşık', bowl: 'kâse',
  banana: 'muz', apple: 'elma', sandwich: 'sandviç', orange: 'portakal', broccoli: 'brokoli', carrot: 'havuç', 'hot dog': 'sosisli', pizza: 'pizza', donut: 'halka tatlı', cake: 'pasta',
  chair: 'sandalye', couch: 'kanepe', 'potted plant': 'saksı bitkisi', bed: 'yatak', 'dining table': 'masa', toilet: 'tuvalet', tv: 'ekran', laptop: 'dizüstü bilgisayar',
  mouse: 'fare', remote: 'kumanda', keyboard: 'klavye', 'cell phone': 'telefon', microwave: 'mikrodalga', oven: 'fırın', toaster: 'ekmek kızartma makinesi', sink: 'lavabo', refrigerator: 'buzdolabı',
  book: 'kitap', clock: 'saat', vase: 'vazo', scissors: 'makas', 'teddy bear': 'oyuncak ayı', 'hair drier': 'saç kurutma makinesi', toothbrush: 'diş fırçası',
};
