#pragma once
#include "Arduino.h"
#include <sys/socket.h>
#include <sys/ioctl.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <poll.h>
#include <unistd.h>
#include <fcntl.h>
enum { WIFI_STA, WIFI_AP, WL_CONNECTED = 3 };
struct IPAddress { String toString() const { return String("127.0.0.1"); } };
struct WiFiClient {
  int f = -1;
  operator bool() const { return f >= 0; }
  int available() { int n = 0; return f >= 0 && !ioctl(f, FIONREAD, &n) ? n : 0; }
  uint8_t connected() { if (f < 0) return 0; if (available()) return 1; char c; int r = recv(f, &c, 1, MSG_PEEK | MSG_DONTWAIT); if (r == 0) { stop(); return 0; } return 1; }
  int read() { uint8_t c; return f >= 0 && recv(f, &c, 1, 0) == 1 ? c : -1; }
  size_t write(const uint8_t* b, size_t n) { return f >= 0 ? ::send(f, b, n, MSG_NOSIGNAL) : 0; }
  void print(const __FlashStringHelper* s) { write((const uint8_t*)s, strlen((const char*)s)); } void print(const String& s) { write((const uint8_t*)s.c_str(), s.length()); }
  String readStringUntil(char son) { String s; for (;;) { int c = read(); if (c < 0 || c == son) return s; s += (char)c; } }
  void stop() { if (f >= 0) close(f); f = -1; } void setNoDelay(bool) { int a = 1; setsockopt(f, IPPROTO_TCP, TCP_NODELAY, &a, sizeof a); }
};
struct WiFiServer {
  int kapi, f = -1; WiFiServer(int k) : kapi(k) {}
  void begin() { f = socket(AF_INET, SOCK_STREAM, 0); int a = 1; setsockopt(f, SOL_SOCKET, SO_REUSEADDR, &a, sizeof a); sockaddr_in s{}; s.sin_family = AF_INET; s.sin_port = 0; s.sin_addr.s_addr = htonl(INADDR_LOOPBACK); bind(f, (sockaddr*)&s, sizeof s); listen(f, 4); socklen_t n = sizeof s; getsockname(f, (sockaddr*)&s, &n); printf("kapi %d\n", ntohs(s.sin_port)); fflush(stdout); }
  void setNoDelay(bool) {} WiFiClient accept() { WiFiClient c; pollfd p{f, POLLIN, 0}; if (poll(&p, 1, 0) > 0) c.f = ::accept(f, 0, 0); return c; }
};
struct WiFiSinifi { void mode(int) {} void begin(const char*, const char*) {} int status() { return 0; } bool softAP(const char* a, const char*) { printf("ag %s\n", a); return true; } IPAddress softAPIP() { return {}; } IPAddress localIP() { return {}; } };
extern WiFiSinifi WiFi;
