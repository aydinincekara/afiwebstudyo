// ESP32 Arduino çekirdeğinin (3.x) testlerde kullanılan küçük bir taklidi. Gerçek çekirdek değildir:
// kart yazılımının ESP32 kolunun derlendiğini, komutları doğru uyguladığını ve Wi-Fi/Bluetooth konuştuğunu sınar.
#pragma once
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <map>
#include <deque>
#include <chrono>
#include <thread>
#include <algorithm>
#define HIGH 1
#define LOW 0
#define INPUT 1
#define OUTPUT 3
#define INPUT_PULLUP 5
#define ESP_ARDUINO_VERSION_MAJOR 3
struct __FlashStringHelper;
#define F(s) (reinterpret_cast<const __FlashStringHelper*>(s))
#define constrain(a, b, c) ((a) < (b) ? (b) : (a) > (c) ? (c) : (a))
struct Pin { int mod = 0, v = 0, pwm = -1, giris = 1, analog = 0; long servo = -1; long hz = 0; };
extern std::map<int, Pin> pinler;
inline auto& t0() { static auto t = std::chrono::steady_clock::now(); return t; }
inline uint32_t micros() { return (uint32_t)std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - t0()).count(); }
inline uint32_t millis() { return micros() / 1000; }
inline void delay(uint32_t ms) { std::this_thread::sleep_for(std::chrono::milliseconds(ms)); }
inline void delayMicroseconds(uint32_t us) { std::this_thread::sleep_for(std::chrono::microseconds(us)); }
inline void pinMode(uint8_t p, uint8_t m) { pinler[p].mod = m; }
inline void digitalWrite(uint8_t p, uint8_t v) { pinler[p].v = v; pinler[p].pwm = -1; }
inline int digitalRead(uint8_t p) { return pinler[p].giris; }
inline void analogWrite(uint8_t p, int v) { pinler[p].pwm = v; }
inline uint16_t analogRead(uint8_t p) { return pinler[p].analog; }
inline int8_t digitalPinToAnalogChannel(uint8_t p) { return (p >= 32 && p <= 39) || p == 0 || p == 2 || p == 4 || (p >= 12 && p <= 15) || (p >= 25 && p <= 27) ? 1 : -1; }
inline void tone(uint8_t p, unsigned hz, unsigned long = 0) { pinler[p].hz = hz; }
inline void noTone(uint8_t p) { pinler[p].hz = 0; }
inline bool ledcAttach(uint8_t p, uint32_t hz, uint8_t bit) { pinler[p].servo = 0; return hz == 50 && bit == 14; }
inline bool ledcWrite(uint8_t p, uint32_t d) { pinler[p].servo = d; return true; }
inline bool ledcDetach(uint8_t p) { pinler[p].servo = -1; return true; }
struct String {
  std::string s;
  String() {} String(const char* c) : s(c) {} String(const std::string& c) : s(c) {}
  const char* c_str() const { return s.c_str(); } unsigned length() const { return s.size(); }
  String& operator+=(char c) { s += c; return *this; } String& operator+=(const char* c) { s += c; return *this; }
  String substring(unsigned a) const { return String(s.substr(std::min<size_t>(a, s.size()))); }
  void trim() { while (!s.empty() && isspace((unsigned char)s.back())) s.pop_back(); while (!s.empty() && isspace((unsigned char)s[0])) s.erase(0, 1); }
  void toLowerCase() { for (auto& c : s) c = tolower(c); }
  bool startsWith(const char* c) const { return s.rfind(c, 0) == 0; }
};
struct Seri {
  std::deque<char> gelen;
  void begin(unsigned long) {} int available() { return gelen.size(); } int read() { char c = gelen.front(); gelen.pop_front(); return (uint8_t)c; }
  void print(const __FlashStringHelper* s) { printf("%s", (const char*)s); }
  void println(const char* s) { printf("seri %s\n", s); fflush(stdout); }
  void println(const String& s) { printf("%s\n", s.c_str()); fflush(stdout); }
};
extern Seri Serial;
