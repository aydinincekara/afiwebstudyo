// Başlatıcının pencereye yazdığı görev çubuğu kimliği. Wine pencere özelliklerini tutmaz; aynı arayüzü taşıyan bellek deposu onun yerine geçer.
#define WINVER 0x0A00
#define _WIN32_WINNT 0x0A00
#define WIN32_LEAN_AND_MEAN
#define COBJMACROS
#include <winsock2.h>
#include <windows.h>
#include <shellapi.h>
#include <stdio.h>
static HRESULT WINAPI sahteDepo(HWND h, REFIID riid, void **d);
#define SHGetPropertyStoreForWindow sahteDepo
#define wWinMain baslaticininGirisi
#include "../../kurulum/baslatici.c"
#undef wWinMain

static IPropertyStore *depo;
static HRESULT WINAPI sahteDepo(HWND h, REFIID riid, void **d) { (void)h; return IPropertyStore_QueryInterface(depo, riid, d); }
static void koy(const PROPERTYKEY *a, WCHAR *d) { PROPVARIANT v = { .vt = VT_LPWSTR, .pwszVal = d }; IPropertyStore_SetValue(depo, a, &v); }
static void yazdir(const char *ad, const PROPERTYKEY *a) {
  PROPVARIANT v; char u[4000] = "-"; PropVariantInit(&v);
  if (SUCCEEDED(IPropertyStore_GetValue(depo, a, &v)) && v.vt == VT_LPWSTR) WideCharToMultiByte(CP_UTF8, 0, v.pwszVal, -1, u, sizeof u, NULL, NULL);
  printf("%s=%s\n", ad, u); PropVariantClear(&v);
}
int main(void) {
  (void)baslaticininGirisi; CoInitializeEx(NULL, COINIT_MULTITHREADED);
  if (FAILED(PSCreateMemoryPropertyStore(&IID_IPropertyStore, (void **)&depo))) return 1;
  koy(&PKEY_AppUserModel_ID, L"Chrome._crx_deneme"); koy(&PKEY_AppUserModel_RelaunchCommand, L"chrome.exe");
  kimlikKoy(NULL); yazdir("kimlik", &PKEY_AppUserModel_ID); yazdir("komut", &PKEY_AppUserModel_RelaunchCommand); yazdir("ad", &PKEY_AppUserModel_RelaunchDisplayNameResource); yazdir("simge", &PKEY_AppUserModel_RelaunchIconResource);
  koy(&PKEY_AppUserModel_RelaunchCommand, L"dokunulmadi"); kimlikKoy(NULL); yazdir("ikinci", &PKEY_AppUserModel_RelaunchCommand); // kimlik zaten bizimse yeniden yazılmaz
  return 0;
}
