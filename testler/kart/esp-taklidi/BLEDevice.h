#pragma once
#include "Arduino.h"
#include <vector>
struct BLEServer; struct BLECharacteristic;
struct BLEServerCallbacks { virtual ~BLEServerCallbacks() {} virtual void onConnect(BLEServer*) {} virtual void onDisconnect(BLEServer*) {} };
struct BLECharacteristicCallbacks { virtual ~BLECharacteristicCallbacks() {} virtual void onWrite(BLECharacteristic*) {} };
struct BLEDescriptor {}; struct BLE2902 : BLEDescriptor {};
struct BLECharacteristic {
  static const uint32_t PROPERTY_NOTIFY = 16, PROPERTY_WRITE = 8, PROPERTY_WRITE_NR = 4;
  std::string kimlik, deger; BLECharacteristicCallbacks* geri = nullptr;
  void addDescriptor(BLEDescriptor*) {} void setCallbacks(BLECharacteristicCallbacks* c) { geri = c; }
  void setValue(uint8_t* d, size_t n) { deger.assign((char*)d, n); }
  void notify() { printf("bildirim %zu ", deger.size()); for (unsigned char c : deger) printf("%02x", c); printf("\n"); fflush(stdout); }
  uint8_t* getData() { return (uint8_t*)deger.data(); } size_t getLength() { return deger.size(); }
};
struct BLEService { std::string kimlik; std::vector<BLECharacteristic*> k; BLECharacteristic* createCharacteristic(const char* u, uint32_t) { auto* c = new BLECharacteristic; c->kimlik = u; k.push_back(c); return c; } void start() {} };
struct BLEServer { BLEServerCallbacks* geri = nullptr; std::vector<BLEService*> s; void setCallbacks(BLEServerCallbacks* c) { geri = c; } BLEService* createService(const char* u) { auto* x = new BLEService; x->kimlik = u; s.push_back(x); return x; } };
struct BLEAdvertising { void addServiceUUID(const char*) {} void setScanResponse(bool) {} };
struct BLEDevice { static BLEServer*& sunucu() { static BLEServer* s; return s; } static void init(const char* ad) { printf("ad %s\n", ad); } static BLEServer* createServer() { return sunucu() = new BLEServer; } static BLEAdvertising* getAdvertising() { static BLEAdvertising a; return &a; } static void startAdvertising() { printf("yayinda\n"); fflush(stdout); } };
