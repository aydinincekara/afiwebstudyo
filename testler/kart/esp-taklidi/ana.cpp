// Kart yazılımını taklit çekirdek üzerinde koşturur; standart girişten "seri D 13 1", "ble+", "yaz ...", "pin 13" gibi satırlar alır.
#include "Arduino.h"
#include <poll.h>
#include <unistd.h>
#include <iostream>
std::map<int, Pin> pinler; Seri Serial;
#if DENEME_WIFI
#include "WiFi.h"
WiFiSinifi WiFi;
#else
#include "BLEDevice.h"
#endif
void setup(); void loop();
int main() {
  setvbuf(stdout, nullptr, _IOLBF, 0); setup(); std::string artan;
  for (;;) {
    loop(); std::this_thread::sleep_for(std::chrono::microseconds(200));
    pollfd p{0, POLLIN, 0}; if (poll(&p, 1, 0) <= 0) continue;
    char b[512]; int n = read(0, b, sizeof b); if (n <= 0) return 0; artan.append(b, n);
    for (size_t i; (i = artan.find('\n')) != std::string::npos;) {
      std::string s = artan.substr(0, i); artan.erase(0, i + 1);
      if (s.rfind("seri ", 0) == 0) { for (char c : s.substr(5) + "\n") Serial.gelen.push_back(c); }
      else if (s.rfind("pin ", 0) == 0) { int k = atoi(s.c_str() + 4); auto& q = pinler[k]; printf("durum %d mod=%d v=%d pwm=%d servo=%ld hz=%ld\n", k, q.mod, q.v, q.pwm, q.servo, q.hz); }
      else if (s.rfind("analog ", 0) == 0) { int k, v; sscanf(s.c_str() + 7, "%d %d", &k, &v); pinler[k].analog = v; }
      else if (s.rfind("giris ", 0) == 0) { int k, v; sscanf(s.c_str() + 6, "%d %d", &k, &v); pinler[k].giris = v; }
#if !DENEME_WIFI
      else if (s == "ble+") BLEDevice::sunucu()->geri->onConnect(BLEDevice::sunucu());
      else if (s == "ble-") BLEDevice::sunucu()->geri->onDisconnect(BLEDevice::sunucu());
      else if (s.rfind("yaz ", 0) == 0) { std::string v = s.substr(4) + "\n"; for (auto* c : BLEDevice::sunucu()->s[0]->k) if (c->geri) for (size_t j = 0; j < v.size(); j += 20) { c->deger = v.substr(j, 20); c->geri->onWrite(c); } }
#endif
    }
  }
}
