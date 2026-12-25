/*
  AFİ Kart Yazılımı 1.0
  ---------------------
  Bu program karta bir kez yüklenir. Sonra kartı AFİ Web Stüdyo'daki bloklar yönetir:
  tarayıcı karta kısa satırlar yollar, kart da okuduğu değerleri satır olarak geri yollar.

  Uno, Nano ve Mega için bunu Arduino programı olmadan da yapabilirsin:
  stüdyoda Kart panelini aç, "Kart yazılımını yükle" düğmesine bas.

  Çalıştığı kartlar : Arduino Uno, Nano, Mega 2560, Leonardo, Micro; ESP32 ailesi; ESP8266
  Ek kütüphane      : gerekmez
  Hız               : 115200

  TARAYICIDAN KARTA                          KARTTAN TARAYICIYA
  ?               sen kimsin?                AFI 1 uno       kimlik (sürüm, kart)
  D 13 1          pini aç / kapat            d 2 1           izlenen pin değişti
  P 9 128         PWM, 0-255                 a 0 512         analog değer, 0-1023
  S 9 90          servo açısı, 0-180         u 7 23          uzaklık (cm), -1 = yankı yok
  S 9 -1          servoyu bırak              h               güvenlik: çıkışlar kapatıldı
  T 8 440 300     ses: frekans, süre (ms)    ! ...           hata açıklaması
  I 2 1           pini izle (1: iç direnç)
  A 0 50          analog kanalı izle (ms)
  U 7 6 100       HC-SR04: tetik, yankı, ms
  H 2000          güvenlik süresi (ms)
  .               "buradayım"
  X               her şeyi kapat

  Bağlantı koparsa (sekme kapanır, Bluetooth düşerse) kart güvenlik süresi dolunca
  çıkışlarını kendisi kapatır; motor dönmeye, ısıtıcı ısıtmaya devam etmez.
*/

// ------------------------------------------------------------------ AYARLAR
// Yalnızca ESP32 / ESP8266 için. Uno, Nano ve Mega bunları kullanmaz.
#define AFI_BLUETOOTH 1            // ESP32: 1 = Bluetooth ile de bağlanılır
#define AFI_WIFI 0                 // ESP32 ve ESP8266: 1 = Wi-Fi ile de bağlanılır
const char KART_ADI[] = "AFI-Kart"; // Bluetooth listesinde görünen ad. Sınıfta her karta ayrı ad ver.
const char WIFI_ADI[] = "";         // Boş bırakırsan kart kendi ağını kurar (adı KART_ADI olur)
const char WIFI_SIFRE[] = "afikart123";

// ------------------------------------------------------------------ KART TÜRÜ
#if defined(ARDUINO_ARCH_ESP32) || defined(ESP32)
  #define AFI_ESP32 1
#elif defined(ARDUINO_ARCH_ESP8266) || defined(ESP8266)
  #define AFI_ESP8266 1
#elif defined(__AVR__)
  #define AFI_AVR 1
#else
  #error "Bu kart henuz desteklenmiyor: Uno, Nano, Mega, Leonardo, Micro, ESP32 veya ESP8266 sec."
#endif

#if defined(AFI_ESP32) && AFI_BLUETOOTH && AFI_WIFI
  #error "ESP32 belleginde ikisi birden yer kaplar: AFI_BLUETOOTH ya da AFI_WIFI degerlerinden birini 0 yap."
#endif

#if defined(AFI_ESP32) && AFI_BLUETOOTH
  #include <BLEDevice.h>
  #include <BLEServer.h>
  #include <BLEUtils.h>
  #include <BLE2902.h>
#endif
#if AFI_WIFI && defined(AFI_ESP32)
  #include <WiFi.h>
#endif
#if AFI_WIFI && defined(AFI_ESP8266)
  #include <ESP8266WiFi.h>
#endif
#ifdef AFI_ESP8266
  #include <Servo.h>
#endif

#if defined(AFI_ESP32)
  const char KART_TURU[] = "esp32";
#elif defined(AFI_ESP8266)
  const char KART_TURU[] = "esp8266";
#elif defined(__AVR_ATmega2560__)
  const char KART_TURU[] = "mega";
#elif defined(__AVR_ATmega32U4__)
  const char KART_TURU[] = "leonardo";
#else
  const char KART_TURU[] = "uno";
#endif

// ------------------------------------------------------------------ SINIRLAR
const uint8_t EN_COK_CIKIS  = 20;  // güvenlik için hatırlanan çıkış pini
const uint8_t EN_COK_GIRIS  = 12;  // izlenen dijital pin
const uint8_t EN_COK_ANALOG = 8;   // izlenen analog kanal
const uint8_t EN_COK_MESAFE = 3;   // HC-SR04
const uint8_t EN_COK_SERVO  = 8;
const uint8_t SATIR_BOYU    = 48;

struct Giris  { int8_t pin; uint8_t son; uint8_t aday; uint32_t degisti; };
struct Analog { int8_t kanal; uint16_t aralik; int16_t son; uint32_t okundu; uint32_t yollandi; };
struct Mesafe { int8_t tetik; int8_t yanki; uint16_t aralik; uint8_t durum; int16_t son; uint32_t baslangic; uint32_t an; };
/* Her bağlantı yolunun (USB, Bluetooth, Wi-Fi) kendi satır tamponu olur. */
struct Satir { char yazi[SATIR_BOYU]; uint8_t boy; bool tasti; };

int8_t cikislar[EN_COK_CIKIS];
Giris  girisler[EN_COK_GIRIS];
Analog analoglar[EN_COK_ANALOG];
Mesafe mesafeler[EN_COK_MESAFE];
Satir  usbSatiri;

uint32_t guvenlikSuresi = 0;   // 0 = kapalı
uint32_t sonSatir = 0;
bool     guvenlikDevrede = false;

// ------------------------------------------------------------------ GÖNDERME
void bluetoothYolla(const char* satir);
void wifiYolla(const char* satir);

void yolla(const char* satir) {
  Serial.println(satir);
#if defined(AFI_ESP32) && AFI_BLUETOOTH
  bluetoothYolla(satir);
#endif
#if AFI_WIFI
  wifiYolla(satir);
#endif
}

void yollaDeger(char harf, int a, int b) {
  char s[20];
  snprintf(s, sizeof(s), "%c %d %d", harf, a, b);
  yolla(s);
}

void hataYolla(const __FlashStringHelper* metin, int pin) {
  char s[44];
#ifdef AFI_AVR
  snprintf_P(s, sizeof(s), PSTR("! pin %d: %S"), pin, (PGM_P)metin);
#else
  snprintf(s, sizeof(s), "! pin %d: %s", pin, (const char*)metin);
#endif
  yolla(s);
}

void kimlikYolla() {
  char s[20];
  snprintf(s, sizeof(s), "AFI 1 %s", KART_TURU);
  yolla(s);
}

// ------------------------------------------------------------------ PİN DENETİMİ
bool pinUygun(int pin, bool cikis) {
#if defined(AFI_ESP32)
  if (pin < 0 || pin > 48) return false;
  #if CONFIG_IDF_TARGET_ESP32
    if (pin == 1 || pin == 3) return false;            // USB haberleşmesi
    if (pin >= 6 && pin <= 11) return false;           // kartın kendi belleği
    if (cikis && pin >= 34) return false;              // 34-39 yalnızca giriş olur
    if (pin > 39) return false;
  #endif
  return true;
#elif defined(AFI_ESP8266)
  if (pin == 1 || pin == 3 || (pin >= 6 && pin <= 11)) return false;
  return pin >= 0 && pin <= 16;
#else
  (void)cikis;
  #if !defined(__AVR_ATmega32U4__)
    if (pin < 2) return false;                         // 0 ve 1 USB haberleşmesi
  #endif
  return pin < (int)NUM_DIGITAL_PINS;
#endif
}

void cikisHatirla(int pin) {
  int8_t bos = -1;
  for (uint8_t i = 0; i < EN_COK_CIKIS; i++) {
    if (cikislar[i] == pin) return;
    if (cikislar[i] < 0 && bos < 0) bos = i;
  }
  if (bos >= 0) cikislar[bos] = pin;
}

void girisBirak(int pin) {
  for (uint8_t i = 0; i < EN_COK_GIRIS; i++) if (girisler[i].pin == pin) girisler[i].pin = -1;
}

// ------------------------------------------------------------------ SERVO
const int SERVO_EN_AZ = 544;   // mikrosaniye, 0 derece
const int SERVO_EN_COK = 2400; // mikrosaniye, 180 derece

int8_t servoPin[EN_COK_SERVO];

int servoYeri(int pin, bool ac) {
  int bos = -1;
  for (uint8_t i = 0; i < EN_COK_SERVO; i++) {
    if (servoPin[i] == pin) return i;
    if (servoPin[i] < 0 && bos < 0) bos = i;
  }
  return ac ? bos : -1;
}

#if defined(AFI_AVR)
/* Zamanlayıcı 1 her 20 milisaniyede bir servolara sırayla kısa bir darbe yollar.
   Darbenin uzunluğu açıyı söyler: 544 mikrosaniye 0 derece, 2400 mikrosaniye 180 derece. */
volatile uint16_t servoTik[EN_COK_SERVO];      // yarım mikrosaniye
volatile uint8_t* servoKapi[EN_COK_SERVO];
volatile uint8_t  servoMaske[EN_COK_SERVO];
volatile int8_t   servoSira = -1;
bool servoSayaci = false;

ISR(TIMER1_COMPA_vect) {
  if (servoSira < 0) TCNT1 = 0;
  else if (servoMaske[servoSira]) *servoKapi[servoSira] &= ~servoMaske[servoSira];
  servoSira++;
  if (servoSira < EN_COK_SERVO) {
    if (servoMaske[servoSira]) {
      OCR1A = TCNT1 + servoTik[servoSira];
      *servoKapi[servoSira] |= servoMaske[servoSira];
    } else {
      OCR1A = TCNT1 + 40;
    }
  } else {
    uint16_t simdi = TCNT1;
    OCR1A = (simdi + 8 < 40000) ? 40000 : simdi + 8;
    servoSira = -1;
  }
}

void servoSayaciAc() {
  if (servoSayaci) return;
  servoSayaci = true;
  noInterrupts();
  TCCR1A = 0;
  TCCR1B = _BV(CS11);   // 16 MHz / 8: her tik yarım mikrosaniye
  TCNT1 = 0;
  OCR1A = 2000;
  TIFR1 = _BV(OCF1A);
  TIMSK1 |= _BV(OCIE1A);
  interrupts();
}

bool servoPwmCakisir(int pin) {
  if (!servoSayaci) return false;
  uint8_t t = digitalPinToTimer(pin);
  return t == TIMER1A || t == TIMER1B
  #ifdef TIMER1C
    || t == TIMER1C
  #endif
  ;
}
#elif defined(AFI_ESP8266)
Servo servolar[EN_COK_SERVO];
#endif

void servoYaz(int pin, int aci) {
  if (aci < 0) { servoBirak(pin); return; }
  if (aci > 180) aci = 180;
  int i = servoYeri(pin, true);
  if (i < 0) { hataYolla(F("en cok 8 servo"), pin); return; }
  bool yeni = servoPin[i] != pin;
  long us = SERVO_EN_AZ + (long)(SERVO_EN_COK - SERVO_EN_AZ) * aci / 180;
#if defined(AFI_AVR)
  if (yeni) {
    digitalWrite(pin, LOW);
    pinMode(pin, OUTPUT);
    servoKapi[i] = portOutputRegister(digitalPinToPort(pin));
  }
  noInterrupts();
  servoTik[i] = (uint16_t)(us * 2);
  servoMaske[i] = digitalPinToBitMask(pin);
  interrupts();
  servoSayaciAc();
#elif defined(AFI_ESP32)
  uint32_t dolu = (uint32_t)us * 16384UL / 20000UL;   // 50 Hz, 14 bit
  #if ESP_ARDUINO_VERSION_MAJOR >= 3
    if (yeni) ledcAttach(pin, 50, 14);
    ledcWrite(pin, dolu);
  #else
    if (yeni) { ledcSetup(i, 50, 14); ledcAttachPin(pin, i); }
    ledcWrite(i, dolu);
  #endif
#else
  if (yeni) servolar[i].attach(pin, SERVO_EN_AZ, SERVO_EN_COK);
  servolar[i].writeMicroseconds(us);
#endif
  servoPin[i] = pin;
}

void servoBirak(int pin) {
  int i = servoYeri(pin, false);
  if (i < 0) return;
#if defined(AFI_AVR)
  noInterrupts();
  uint8_t m = servoMaske[i];
  servoMaske[i] = 0;
  if (m) *servoKapi[i] &= ~m;
  interrupts();
#elif defined(AFI_ESP32)
  #if ESP_ARDUINO_VERSION_MAJOR >= 3
    ledcDetach(pin);
  #else
    ledcDetachPin(pin);
  #endif
  pinMode(pin, OUTPUT);
  digitalWrite(pin, LOW);
#else
  servolar[i].detach();
#endif
  servoPin[i] = -1;
}

// ------------------------------------------------------------------ HER ŞEYİ KAPAT
void cikislariKapat() {
  for (uint8_t i = 0; i < EN_COK_SERVO; i++) if (servoPin[i] >= 0) servoBirak(servoPin[i]);
  for (uint8_t i = 0; i < EN_COK_CIKIS; i++) {
    if (cikislar[i] < 0) continue;
    noTone(cikislar[i]);
    analogWrite(cikislar[i], 0);
    digitalWrite(cikislar[i], LOW);
    cikislar[i] = -1;
  }
}

void izlemeleriBirak() {
  for (uint8_t i = 0; i < EN_COK_GIRIS; i++) girisler[i].pin = -1;
  for (uint8_t i = 0; i < EN_COK_ANALOG; i++) analoglar[i].kanal = -1;
  for (uint8_t i = 0; i < EN_COK_MESAFE; i++) mesafeler[i].tetik = -1;
}

// ------------------------------------------------------------------ KOMUTLAR
void dijitalYaz(int pin, int deger) {
  if (!pinUygun(pin, true)) { hataYolla(F("bu pin kullanilamaz"), pin); return; }
  servoBirak(pin);
  girisBirak(pin);
  cikisHatirla(pin);
  pinMode(pin, OUTPUT);
  digitalWrite(pin, deger ? HIGH : LOW);
}

void pwmYaz(int pin, int deger) {
  if (!pinUygun(pin, true)) { hataYolla(F("bu pin kullanilamaz"), pin); return; }
  deger = constrain(deger, 0, 255);
  servoBirak(pin);
  girisBirak(pin);
  cikisHatirla(pin);
#if defined(AFI_AVR)
  if (digitalPinToTimer(pin) == NOT_ON_TIMER) {
    if (deger > 0 && deger < 255) hataYolla(F("bu pinde PWM yok"), pin);
    dijitalYaz(pin, deger > 127);
    return;
  }
  if (servoPwmCakisir(pin)) {
    hataYolla(F("servo varken PWM olmaz"), pin);
    pinMode(pin, OUTPUT);
    digitalWrite(pin, deger > 127);
    return;
  }
#endif
  pinMode(pin, OUTPUT);
  analogWrite(pin, deger);
}

void sesCal(int pin, long frekans, long sure) {
  if (!pinUygun(pin, true)) { hataYolla(F("bu pin kullanilamaz"), pin); return; }
  servoBirak(pin);
  girisBirak(pin);
  cikisHatirla(pin);
  if (frekans <= 0) { noTone(pin); digitalWrite(pin, LOW); return; }
  if (sure > 0) tone(pin, (unsigned int)frekans, (unsigned long)sure);
  else tone(pin, (unsigned int)frekans);
}

void girisIzle(int pin, int icDirenc) {
  if (!pinUygun(pin, false)) { hataYolla(F("bu pin kullanilamaz"), pin); return; }
  int8_t bos = -1;
  for (uint8_t i = 0; i < EN_COK_GIRIS; i++) {
    if (girisler[i].pin == pin) { bos = i; break; }
    if (girisler[i].pin < 0 && bos < 0) bos = i;
  }
  if (bos < 0) { hataYolla(F("en cok 12 giris"), pin); return; }
  servoBirak(pin);
  pinMode(pin, icDirenc ? INPUT_PULLUP : INPUT);
  delayMicroseconds(30);
  uint8_t v = digitalRead(pin);
  girisler[bos].pin = pin;
  girisler[bos].son = v;
  girisler[bos].aday = v;
  girisler[bos].degisti = millis();
  yollaDeger('d', pin, v);
}

int analogOku(int kanal) {
#if defined(AFI_ESP32)
  return analogRead(kanal) >> 2;     // 0-4095 yerine 0-1023: bütün kartlarda aynı
#elif defined(AFI_ESP8266)
  (void)kanal;
  return analogRead(A0);
#else
  return analogRead(kanal);          // 0 = A0, 1 = A1 ...
#endif
}

void analogIzle(int kanal, long aralik) {
  int8_t bos = -1;
  for (uint8_t i = 0; i < EN_COK_ANALOG; i++) {
    if (analoglar[i].kanal == kanal) { bos = i; break; }
    if (analoglar[i].kanal < 0 && bos < 0) bos = i;
  }
  if (aralik <= 0) { if (bos >= 0 && analoglar[bos].kanal == kanal) analoglar[bos].kanal = -1; return; }
#if defined(AFI_AVR)
  if (kanal < 0 || kanal >= NUM_ANALOG_INPUTS) { hataYolla(F("boyle analog giris yok"), kanal); return; }
#elif defined(AFI_ESP32)
  if (digitalPinToAnalogChannel(kanal) < 0) { hataYolla(F("bu pin analog okuyamaz"), kanal); return; }
#endif
  if (bos < 0) { hataYolla(F("en cok 8 analog"), kanal); return; }
  analoglar[bos].kanal = kanal;
  analoglar[bos].aralik = constrain(aralik, 20, 5000);
  analoglar[bos].son = -100;
  analoglar[bos].okundu = 0;
  analoglar[bos].yollandi = 0;
}

void mesafeIzle(int tetik, int yanki, long aralik) {
  int8_t bos = -1;
  for (uint8_t i = 0; i < EN_COK_MESAFE; i++) {
    if (mesafeler[i].tetik == tetik) { bos = i; break; }
    if (mesafeler[i].tetik < 0 && bos < 0) bos = i;
  }
  if (aralik <= 0) { if (bos >= 0 && mesafeler[bos].tetik == tetik) mesafeler[bos].tetik = -1; return; }
  if (!pinUygun(tetik, true) || !pinUygun(yanki, false)) { hataYolla(F("bu pin kullanilamaz"), tetik); return; }
  if (bos < 0) { hataYolla(F("en cok 3 mesafe algilayici"), tetik); return; }
  pinMode(tetik, OUTPUT);
  digitalWrite(tetik, LOW);
  pinMode(yanki, INPUT);
  mesafeler[bos].tetik = tetik;
  mesafeler[bos].yanki = yanki;
  mesafeler[bos].aralik = constrain(aralik, 60, 5000);
  mesafeler[bos].durum = 0;
  mesafeler[bos].son = -2;
  mesafeler[bos].baslangic = millis() - mesafeler[bos].aralik;
}

/* Satırdaki sayıları okur: "S 9 90" için 2 sayı. */
uint8_t sayilariOku(const char* s, long* n, uint8_t enCok) {
  uint8_t adet = 0;
  while (*s && adet < enCok) {
    while (*s == ' ') s++;
    if (!*s) break;
    char* son;
    long v = strtol(s, &son, 10);
    if (son == s) break;
    n[adet++] = v;
    s = son;
  }
  return adet;
}

void satirIsle(char* s) {
  sonSatir = millis();
  guvenlikDevrede = false;
  if (!s[0] || s[0] == '.') return;
  if (s[0] == '?') { kimlikYolla(); return; }
  long n[4] = {0, 0, 0, 0};
  uint8_t adet = sayilariOku(s + 1, n, 4);
  switch (s[0]) {
    case 'D': if (adet >= 2) dijitalYaz(n[0], n[1]); break;
    case 'P': if (adet >= 2) pwmYaz(n[0], n[1]); break;
    case 'S':
      if (adet < 2) break;
      if (!pinUygun(n[0], true)) { hataYolla(F("bu pin kullanilamaz"), n[0]); break; }
      girisBirak(n[0]);
      servoYaz(n[0], n[1]);
      break;
    case 'T': if (adet >= 2) sesCal(n[0], n[1], n[2]); break;
    case 'I': if (adet >= 1) girisIzle(n[0], adet < 2 || n[1]); break;
    case 'A': if (adet >= 2) analogIzle(n[0], n[1]); break;
    case 'U': if (adet >= 3) mesafeIzle(n[0], n[1], n[2]); break;
    case 'H': guvenlikSuresi = adet ? n[0] : 0; break;
    case 'X': cikislariKapat(); izlemeleriBirak(); break;
    default: yolla("! bilinmeyen komut");
  }
}

/* Harf harf gelen yazı satır bitince işlenir. */
void harfEkle(Satir& t, char c) {
  if (c == '\r') return;
  if (c == '\n') {
    t.yazi[t.boy] = 0;
    if (!t.tasti) satirIsle(t.yazi);
    t.boy = 0;
    t.tasti = false;
    return;
  }
  if (t.boy < SATIR_BOYU - 1) t.yazi[t.boy++] = c;
  else t.tasti = true;
}

// ------------------------------------------------------------------ BLUETOOTH (ESP32)
#if defined(AFI_ESP32) && AFI_BLUETOOTH
#define UART_SERVISI "6E400001-B5A3-F393-E0A9-E50E24DCCA9E"
#define UART_YAZ     "6E400002-B5A3-F393-E0A9-E50E24DCCA9E"
#define UART_BILDIR  "6E400003-B5A3-F393-E0A9-E50E24DCCA9E"

BLECharacteristic* bildirim = nullptr;
volatile bool bluetoothBagli = false;
volatile bool yenidenYayinla = false;
Satir bluetoothSatiri;

// Bluetooth ayrı bir görevde çalışır; gelen harfler burada bekler, loop() içinde işlenir.
volatile uint8_t kuyruk[512];
volatile uint16_t kuyrukBas = 0, kuyrukSon = 0;

class BaglantiOlayi : public BLEServerCallbacks {
  void onConnect(BLEServer*) override { bluetoothBagli = true; }
  void onDisconnect(BLEServer*) override { bluetoothBagli = false; yenidenYayinla = true; }
};

class YazmaOlayi : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* k) override {
    const uint8_t* veri = k->getData();
    size_t boy = k->getLength();
    for (size_t i = 0; i < boy; i++) {
      uint16_t sonraki = (kuyrukSon + 1) % sizeof(kuyruk);
      if (sonraki == kuyrukBas) return;
      kuyruk[kuyrukSon] = veri[i];
      kuyrukSon = sonraki;
    }
  }
};

void bluetoothBaslat() {
  BLEDevice::init(KART_ADI);
  BLEServer* sunucu = BLEDevice::createServer();
  sunucu->setCallbacks(new BaglantiOlayi());
  BLEService* servis = sunucu->createService(UART_SERVISI);
  bildirim = servis->createCharacteristic(UART_BILDIR, BLECharacteristic::PROPERTY_NOTIFY);
  bildirim->addDescriptor(new BLE2902());
  BLECharacteristic* yaz = servis->createCharacteristic(
      UART_YAZ, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  yaz->setCallbacks(new YazmaOlayi());
  servis->start();
  BLEAdvertising* yayin = BLEDevice::getAdvertising();
  yayin->addServiceUUID(UART_SERVISI);
  yayin->setScanResponse(true);
  BLEDevice::startAdvertising();
}

void bluetoothYolla(const char* satir) {
  if (!bluetoothBagli || !bildirim) return;
  char s[SATIR_BOYU + 2];
  int boy = snprintf(s, sizeof(s), "%s\n", satir);
  for (int i = 0; i < boy; i += 20) {   // bir Bluetooth paketi en az 20 bayt taşır
    int parca = boy - i > 20 ? 20 : boy - i;
    bildirim->setValue((uint8_t*)s + i, parca);
    bildirim->notify();
  }
}

void bluetoothBak() {
  while (kuyrukBas != kuyrukSon) {
    char c = (char)kuyruk[kuyrukBas];
    kuyrukBas = (kuyrukBas + 1) % sizeof(kuyruk);
    harfEkle(bluetoothSatiri, c);
  }
  if (yenidenYayinla) {
    yenidenYayinla = false;
    delay(100);
    BLEDevice::startAdvertising();
  }
}
#endif

// ------------------------------------------------------------------ WI-FI (WebSocket)
#if AFI_WIFI
WiFiServer wifiSunucu(81);
WiFiClient wifiMisafir;
bool wifiHazir = false;      // tarayıcıyla el sıkışıldı mı
Satir wifiSatiri;

/* WebSocket el sıkışması için gereken SHA-1 özeti. */
void sha1(const uint8_t* veri, size_t boy, uint8_t* ozet) {
  uint32_t h[5] = {0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0};
  size_t toplam = ((boy + 8) / 64 + 1) * 64;
  for (size_t blok = 0; blok < toplam; blok += 64) {
    uint32_t w[80];
    for (int i = 0; i < 16; i++) {
      w[i] = 0;
      for (int j = 0; j < 4; j++) {
        size_t k = blok + i * 4 + j;
        uint8_t b = k < boy ? veri[k] : (k == boy ? 0x80 : 0);
        if (k >= toplam - 4) b = (uint8_t)((boy * 8) >> ((toplam - 1 - k) * 8));
        w[i] = (w[i] << 8) | b;
      }
    }
    for (int i = 16; i < 80; i++) {
      uint32_t x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = (x << 1) | (x >> 31);
    }
    uint32_t a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
    for (int i = 0; i < 80; i++) {
      uint32_t f, k;
      if (i < 20)      { f = (b & c) | (~b & d);          k = 0x5A827999; }
      else if (i < 40) { f = b ^ c ^ d;                   k = 0x6ED9EBA1; }
      else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
      else             { f = b ^ c ^ d;                   k = 0xCA62C1D6; }
      uint32_t t = ((a << 5) | (a >> 27)) + f + e + k + w[i];
      e = d; d = c; c = (b << 30) | (b >> 2); b = a; a = t;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e;
  }
  for (int i = 0; i < 20; i++) ozet[i] = (uint8_t)(h[i / 4] >> ((3 - i % 4) * 8));
}

String base64Yap(const uint8_t* veri, size_t boy) {
  static const char harf[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  String s;
  for (size_t i = 0; i < boy; i += 3) {
    uint32_t v = (uint32_t)veri[i] << 16;
    if (i + 1 < boy) v |= (uint32_t)veri[i + 1] << 8;
    if (i + 2 < boy) v |= veri[i + 2];
    s += harf[(v >> 18) & 63];
    s += harf[(v >> 12) & 63];
    s += i + 1 < boy ? harf[(v >> 6) & 63] : '=';
    s += i + 2 < boy ? harf[v & 63] : '=';
  }
  return s;
}

void wifiBaslat() {
  if (WIFI_ADI[0]) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_ADI, WIFI_SIFRE);
    for (int i = 0; i < 60 && WiFi.status() != WL_CONNECTED; i++) delay(250);
  }
  if (!WIFI_ADI[0] || WiFi.status() != WL_CONNECTED) {
    WiFi.mode(WIFI_AP);
    WiFi.softAP(KART_ADI, WIFI_SIFRE);
    Serial.print(F("ip "));
    Serial.println(WiFi.softAPIP().toString());
  } else {
    Serial.print(F("ip "));
    Serial.println(WiFi.localIP().toString());
  }
  wifiSunucu.begin();
  wifiSunucu.setNoDelay(true);
}

void wifiYolla(const char* satir) {
  if (!wifiHazir || !wifiMisafir.connected()) return;
  size_t boy = strlen(satir);
  if (boy > 120) boy = 120;
  uint8_t cerceve[124];
  cerceve[0] = 0x81;                 // tek parça yazı
  cerceve[1] = (uint8_t)(boy + 1);
  memcpy(cerceve + 2, satir, boy);
  cerceve[2 + boy] = '\n';
  wifiMisafir.write(cerceve, boy + 3);
}

void wifiElSikis() {
  String anahtar;
  uint32_t basla = millis();
  while (wifiMisafir.connected() && millis() - basla < 2000) {
    if (!wifiMisafir.available()) { delay(1); continue; }
    String s = wifiMisafir.readStringUntil('\n');
    s.trim();
    if (!s.length()) break;
    String kucuk = s;
    kucuk.toLowerCase();
    if (kucuk.startsWith("sec-websocket-key:")) { anahtar = s.substring(18); anahtar.trim(); }
  }
  if (!anahtar.length()) {
    wifiMisafir.print(F("HTTP/1.1 200 OK\r\nContent-Type: text/plain; charset=utf-8\r\nConnection: close\r\n\r\nAFI Kart hazir. Studyoda Wi-Fi ile baglan.\r\n"));
    wifiMisafir.stop();
    return;
  }
  anahtar += "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
  uint8_t ozet[20];
  sha1((const uint8_t*)anahtar.c_str(), anahtar.length(), ozet);
  wifiMisafir.print(F("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "));
  wifiMisafir.print(base64Yap(ozet, 20));
  wifiMisafir.print(F("\r\n\r\n"));
  wifiHazir = true;
  kimlikYolla();
}

int wifiBayt() {
  uint32_t basla = millis();
  while (!wifiMisafir.available()) {
    if (!wifiMisafir.connected() || millis() - basla > 500) return -1;
    delay(1);
  }
  return wifiMisafir.read();
}

void wifiBak() {
  if (!wifiMisafir.connected()) {
    wifiHazir = false;
#if defined(AFI_ESP32) && ESP_ARDUINO_VERSION_MAJOR >= 3
    wifiMisafir = wifiSunucu.accept();
#else
    wifiMisafir = wifiSunucu.available();
#endif
    if (wifiMisafir) { wifiMisafir.setNoDelay(true); wifiElSikis(); }
    return;
  }
  while (wifiHazir && wifiMisafir.available()) {
    int b0 = wifiBayt(), b1 = wifiBayt();
    if (b0 < 0 || b1 < 0) return;
    long boy = b1 & 0x7F;
    if (boy == 126) { int y = wifiBayt(), d = wifiBayt(); boy = (y << 8) | d; }
    if (boy == 127 || boy > 1024) { wifiMisafir.stop(); wifiHazir = false; return; }
    uint8_t maske[4] = {0, 0, 0, 0};
    if (b1 & 0x80) for (int i = 0; i < 4; i++) maske[i] = (uint8_t)wifiBayt();
    uint8_t tur = b0 & 0x0F;
    if (tur == 8) { wifiMisafir.stop(); wifiHazir = false; return; }
    for (long i = 0; i < boy; i++) {
      int c = wifiBayt();
      if (c < 0) return;
      if (tur == 1 || tur == 0) harfEkle(wifiSatiri, (char)(c ^ maske[i & 3]));
    }
  }
}
#endif

// ------------------------------------------------------------------ OKUMALAR
void girislereBak(uint32_t simdi) {
  for (uint8_t i = 0; i < EN_COK_GIRIS; i++) {
    Giris& g = girisler[i];
    if (g.pin < 0) continue;
    uint8_t v = digitalRead(g.pin);
    if (v != g.aday) { g.aday = v; g.degisti = simdi; }
    else if (v != g.son && simdi - g.degisti >= 8) {   // düğme sıçramasını bekle
      g.son = v;
      yollaDeger('d', g.pin, v);
    }
  }
}

void analoglaraBak(uint32_t simdi) {
  for (uint8_t i = 0; i < EN_COK_ANALOG; i++) {
    Analog& a = analoglar[i];
    if (a.kanal < 0 || (a.okundu && simdi - a.okundu < a.aralik)) continue;
    a.okundu = simdi ? simdi : 1;
    int v = analogOku(a.kanal);
    if (abs(v - a.son) < 3 && simdi - a.yollandi < 1000) continue;
    a.son = v;
    a.yollandi = simdi;
    yollaDeger('a', a.kanal, v);
  }
}

/* HC-SR04: kısa bir ses yollar, yankının dönmesini bekler. Beklerken program durmaz. */
void mesafelereBak(uint32_t simdi) {
  for (uint8_t i = 0; i < EN_COK_MESAFE; i++) {
    Mesafe& m = mesafeler[i];
    if (m.tetik < 0) continue;
    int cm = -2;
    if (m.durum == 0) {
      if (simdi - m.baslangic < m.aralik) continue;
      m.baslangic = simdi;
      digitalWrite(m.tetik, HIGH);
      delayMicroseconds(10);
      digitalWrite(m.tetik, LOW);
      m.an = micros();
      m.durum = 1;
    } else if (m.durum == 1) {
      if (digitalRead(m.yanki)) { m.an = micros(); m.durum = 2; }
      else if (micros() - m.an > 30000UL) { cm = -1; m.durum = 0; }
    } else {
      uint32_t gecen = micros() - m.an;
      if (!digitalRead(m.yanki)) { cm = (int)((gecen + 29) / 58); m.durum = 0; }
      else if (gecen > 25000UL) { cm = -1; m.durum = 0; }
    }
    if (cm > -2 && cm != m.son) { m.son = cm; yollaDeger('u', m.tetik, cm); }
  }
}

// ------------------------------------------------------------------ ARDUINO'NUN İKİ ANA İŞLEVİ
void setup() {
  for (uint8_t i = 0; i < EN_COK_CIKIS; i++) cikislar[i] = -1;
  for (uint8_t i = 0; i < EN_COK_SERVO; i++) servoPin[i] = -1;
  izlemeleriBirak();
  Serial.begin(115200);
#if defined(AFI_ESP32) && AFI_BLUETOOTH
  bluetoothBaslat();
#endif
#if AFI_WIFI
  wifiBaslat();
#endif
  kimlikYolla();
}

void loop() {
  while (Serial.available()) harfEkle(usbSatiri, (char)Serial.read());
#if defined(AFI_ESP32) && AFI_BLUETOOTH
  bluetoothBak();
#endif
#if AFI_WIFI
  wifiBak();
#endif

  uint32_t simdi = millis();
  girislereBak(simdi);
  analoglaraBak(simdi);
  mesafelereBak(simdi);

  if (guvenlikSuresi && !guvenlikDevrede && simdi - sonSatir > guvenlikSuresi) {
    guvenlikDevrede = true;
    cikislariKapat();
    yolla("h");
  }
}
