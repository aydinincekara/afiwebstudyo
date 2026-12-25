# AFİ Web Stüdyo

Sürüm 0.2.0. Sürümlerde neler değişti: [`DEGISIKLIKLER.md`](DEGISIKLIKLER.md)

Bloklarla web sitesi yapma stüdyosu. Siteler kameradan vücut, el, yüz ve nesne tanır; Arduino ve ESP kartlarını yönetir. Blokların ve değişkenlerin içine HTML, CSS ve JavaScript yazılabilir.

Her şey tarayıcıda çalışır: sunucu, hesap ve internet gerekmez, kamera görüntüsü bilgisayardan çıkmaz.

## Açma

- **Windows, kurarak:** `AFI-Web-Studyo-Kurulum-0.2.0.exe`. Yönetici izni istemez, stüdyo kendi penceresinde açılır. Sınıf için sessiz kurulum: `/S`
- **Windows, kurmadan:** `BASLAT.bat` dosyasına çift tıkla.
- **Mac, Linux:** `python3 -m http.server 8140`, sonra <http://localhost:8140>
- **GitHub Pages:** depoyu olduğu gibi yükle, Settings > Pages bölümünden ana dalı seç. Derleme adımı yoktur; `studyo/` ve `kutuphane/` hazır dosyalardır.

Kullanım kılavuzu: [`kilavuz.html`](kilavuz.html)

## Klasörler

| Klasör | İçinde |
| --- | --- |
| `kaynak/calisma/` | Öğrencinin sitesine de giren kitaplık: kamera, poz, öğrenme, kart, ses, çizim (`kutuphane/afi.js` olur) |
| `kaynak/tasarim/` | Bileşen kataloğu, hazır bölümler, renk takımları, sayfa modeli, HTML ve CSS üreticisi, sürükle-bırak yüzeyi |
| `kaynak/blok/` | Blok tanımları, JavaScript üreticisi, blok arama, Blockly çalışma alanı |
| `kaynak/studyo/` | Arayüz, hazır siteler (`siteler.js`, çizimleri `cizim/`), önizleme, geçmiş, kukla, sanal kart, kart yükleyici, zip |
| `kart-yazilimi/` | Karta yüklenen program: tek `.ino`, hazır `.hex` dosyaları |
| `kutuphane/` | MediaPipe 0.10.35, modeller, yazı tipleri, Blockly görselleri, lisanslar |
| `kurulum/` | Windows programı (`baslatici.c`: yerel sunucu ve pencere) ve kurulum sihirbazı (`kurulum.nsi`) |
| `testler/` | Birim, kart, kurulum ve uçtan uca testler |

## Geliştirme

```sh
npm install
npm run paketle       # studyo/ ve kutuphane/afi.js yeniden üretilir
npm test              # birim ve kart testleri
npm run uctan-uca     # Chrome ile uçtan uca testler (playwright gerekir)
npm run zip           # cikti/afi-web-studyo-0.2.0.zip
npm run kurulum       # cikti/AFI-Web-Studyo-Kurulum-0.2.0.exe (gerekenler: apt install nsis gcc-mingw-w64-i686)
npm run kurulum-dene  # kurulum dosyasını Wine'da kurar, açar, günceller, kaldırır (wine, wine32, xvfb, openbox, wmctrl, xdotool)
```

Sürüm numarası yalnızca `package.json` içinde değiştirilir (`npm version 0.3.0 --no-git-tag-version`). Stüdyo, zip'ler, kurulum dosyası, program özellikleri ve sihirbaz oradan alır; `npm run paketle` kılavuzdaki ve bu dosyadaki numarayı da tazeler. Yeni sürümün anlatımı `DEGISIKLIKLER.md` dosyasının en üstüne yazılır, stüdyodaki "Yenilikler" penceresi onu gösterir.

Bir hazır siteyi değiştirince `node araclar/site-resimleri.mjs`, arayüz değişince `node araclar/kilavuz-resimleri.mjs` resimleri yeniden çeker.

Yeni bir blok eklemek için `kaynak/blok/tanimlar.js` dosyasına bir satır yeter: cümle, yuvalar ve üreteceği JavaScript aynı yerde durur.

```js
blok('kart_dijital', 'kart', 'pin {PIN:pin:dijital:13} {T:secim:ackapatters}', {
  js: (b) => `afi.kart.dijitalYaz(${b.alan('PIN')}, ${b.alan('T') === 'ac'});`,
});
```

### Testlerin kullandıkları

- Kart testleri, karta yüklenen gerçek `.hex` dosyasını sanal bir ATmega328P üzerinde çalıştırır (avr8js). Yükleyici, Arduino'nun gerçek önyükleyicileriyle denenir; bunun için `libsimavr-dev`, `libelf-dev` ve `arduino-core-avr` gerekir, yoksa atlanır.
- ESP32 yazılımı bilgisayarda, `testler/kart/esp-taklidi/` içindeki yalın Arduino karşılığıyla derlenip denenir.
- Gerçek MediaPipe ile yapılan kamera testleri için `KLIP` ve `YUZ_KLIP` ortam değişkenleriyle birer `.mjpeg` dosyası verilir; verilmezse atlanır.
- MediaPipe sürümü 0.10.35'te bilerek tutulur: sonraki sürümler kullanım bilgisini Google'a yollar.

## Lisanslar

Kullanılan açık kaynak yazılımların lisansları `kutuphane/lisanslar/`, `kutuphane/mediapipe/LICENSE.txt` ve `kutuphane/yazitipleri/OFL.txt` dosyalarındadır.

## afi adı hakkında

afi, bu eğitim projelerinin ve maskot robotunun adıdır. Bu proje ücretsiz bir eğitim çalışmasıdır, ticari amaç taşımaz. Benzer adlı firma ve markalarla bağlantısı yoktur.
