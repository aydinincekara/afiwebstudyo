// AFİ Web Stüdyo başlatıcısı (Windows 10 ve sonrası)
//
// 1. Stüdyo dosyalarını yalnızca bu bilgisayarın açabildiği bir adreste sunar (http://localhost:28140).
//    Kamera ve USB kart, çift tıklanan bir dosyada değil ancak böyle bir adreste çalışır.
// 2. Chrome'u, yoksa Edge'i adres çubuğu olmayan bir pencerede, kendine ait bir profille açar.
// 3. Pencere kapanınca kendisi de kapanır. İnternete bağlanmaz, başka bilgisayardan bağlantı kabul etmez.
//
// Projeler, ayar.ini ve gunluk.txt: %LOCALAPPDATA%\AFI Web Studyo
// Derlemek için: npm run kurulum

#define WINVER 0x0A00
#define _WIN32_WINNT 0x0A00
#define WIN32_LEAN_AND_MEAN
#define COBJMACROS
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <strsafe.h>
#include <initguid.h>
#include <propsys.h>
#include <propkey.h>

#ifndef SURUM
#define SURUM "0.0.0"
#endif
#define AD L"AFİ Web Stüdyo"
#define KIMLIK "AFI Web Studyo " SURUM
#define GOREV_KIMLIGI L"AFI.WebStudyo"
#define TEK_ORNEK L"Local\\AFIWebStudyo" // kurulum ve kaldırma da "stüdyo açık mı" diye buna bakar
#define YOL 1200
#define ILK_KAPI 28140
#define SON_KAPI 28159
#define EN_AZ_SURUM 105 // stüdyonun istediği en eski Chrome / Edge
#define ISTEK 16384
#define PARCA 65536
#define EN_COK_BAGLANTI 64

static WCHAR kok[YOL], veri[YOL], ayar[YOL], gunluk[YOL], profil[YOL];
static int kapi;
static volatile LONG baglanti, acikSayfa;

/* ------------------------------------------------------------------ günlük ve iletiler */

/** Sorun çıkarsa bakılacak kısa günlük: ne zaman, hangi kapı, hangi tarayıcı. */
static void yaz(const WCHAR *bicim, ...) {
  WCHAR s[2048], satir[2200]; char u[6700]; SYSTEMTIME t; DWORD n; va_list l;
  va_start(l, bicim); StringCchVPrintfW(s, 2048, bicim, l); va_end(l);
  GetLocalTime(&t); StringCchPrintfW(satir, 2200, L"%04d-%02d-%02d %02d:%02d:%02d  %s\r\n", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond, s);
  HANDLE h = CreateFileW(gunluk, FILE_APPEND_DATA, FILE_SHARE_READ | FILE_SHARE_WRITE, NULL, OPEN_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
  if (h == INVALID_HANDLE_VALUE) return;
  int b = WideCharToMultiByte(CP_UTF8, 0, satir, -1, u, sizeof u, NULL, NULL);
  if (b > 1) WriteFile(h, u, b - 1, &n, NULL);
  CloseHandle(h);
}

static int ileti(const WCHAR *metin, UINT bicim) { yaz(L"ileti: %s", metin); return MessageBoxW(NULL, metin, AD, bicim | MB_SETFOREGROUND); }

/* ------------------------------------------------------------------ yerel sunucu */

static const char *turu(const WCHAR *yol) {
  static const struct { const WCHAR *uzanti; const char *tur; } T[] = {
    { L"html", "text/html; charset=utf-8" }, { L"js", "text/javascript; charset=utf-8" }, { L"mjs", "text/javascript; charset=utf-8" }, { L"css", "text/css; charset=utf-8" },
    { L"json", "application/json" }, { L"txt", "text/plain; charset=utf-8" }, { L"ino", "text/plain; charset=utf-8" }, { L"hex", "text/plain; charset=utf-8" },
    { L"svg", "image/svg+xml" }, { L"png", "image/png" }, { L"jpg", "image/jpeg" }, { L"webp", "image/webp" }, { L"gif", "image/gif" }, { L"ico", "image/x-icon" }, { L"cur", "image/x-icon" },
    { L"woff2", "font/woff2" }, { L"wasm", "application/wasm" },
  };
  const WCHAR *u = wcsrchr(yol, L'.');
  if (u) for (size_t i = 0; i < ARRAYSIZE(T); i++) if (!_wcsicmp(u + 1, T[i].uzanti)) return T[i].tur;
  return "application/octet-stream";
}

/** Adresi stüdyo klasöründeki dosyaya çevirir. Yalnızca harf, rakam ve . _ - / geçer; noktayla başlayan parça geçmez, yani klasörden çıkılamaz. */
static BOOL dosyasi(const char *a, size_t n, WCHAR *yol) {
  WCHAR g[YOL]; size_t i, j = 0;
  if (!n || a[0] != '/' || n > 400) return FALSE;
  for (i = 1; i < n; i++) {
    char c = a[i];
    if (c == '/') { if (i + 1 >= n || a[i + 1] == '/') return FALSE; g[j++] = L'\\'; continue; }
    if (c == '.' && (a[i - 1] == '/' || i + 1 == n || a[i + 1] == '/')) return FALSE;
    if (!((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '.' || c == '_' || c == '-')) return FALSE;
    g[j++] = (WCHAR)c;
  }
  g[j] = 0;
  return SUCCEEDED(StringCchPrintfW(yol, YOL, L"%s\\%s", kok, j ? g : L"index.html"));
}

static BOOL yolla(SOCKET s, const char *v, int n) { while (n > 0) { int g = send(s, v, n, 0); if (g <= 0) return FALSE; v += g; n -= g; } return TRUE; }

static BOOL kisaYanit(SOCKET s, const char *durum, const char *govde, BOOL yalnizBaslik) {
  char b[512];
  StringCchPrintfA(b, sizeof b, "HTTP/1.1 %s\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: %d\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n%s", durum, (int)strlen(govde), yalnizBaslik ? "" : govde);
  yolla(s, b, (int)strlen(b));
  return FALSE; // bağlantıyı kapat
}

/** İstekteki başlığın değerini verir ("host" gibi küçük harfle aranır). */
static BOOL baslik(const char *istek, const char *ad, char *deger, size_t boy) {
  size_t n = strlen(ad);
  for (const char *s = strstr(istek, "\r\n"); s; s = strstr(s, "\r\n")) {
    s += 2;
    if (_strnicmp(s, ad, n) || s[n] != ':') continue;
    s += n + 1; while (*s == ' ' || *s == '\t') s++;
    const char *b = strstr(s, "\r\n"); size_t u = b ? (size_t)(b - s) : strlen(s);
    if (u >= boy) return FALSE;
    memcpy(deger, s, u); deger[u] = 0; return TRUE;
  }
  return FALSE;
}

/** Yalnızca localhost adıyla gelen istek yanıtlanır; bir internet sitesi bu sunucuyu kendi adıymış gibi kullanamaz. */
static BOOL sahibiUygun(const char *istek) {
  char h[128], u[64];
  if (!baslik(istek, "host", h, sizeof h)) return FALSE;
  StringCchPrintfA(u, sizeof u, "localhost:%d", kapi); if (!_stricmp(h, u)) return TRUE;
  StringCchPrintfA(u, sizeof u, "127.0.0.1:%d", kapi); if (!strcmp(h, u)) return TRUE;
  StringCchPrintfA(u, sizeof u, "[::1]:%d", kapi); return !strcmp(h, u);
}

/** Açık her stüdyo penceresi burada bir bağlantı tutar; pencere kapanınca bağlantı kopar. */
static BOOL sayfayiBekle(SOCKET s, char *t) {
  static const char B[] = "HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\n\r\n: acik\n\n";
  if (!yolla(s, B, sizeof B - 1)) return FALSE;
  InterlockedIncrement(&acikSayfa);
  for (;;) {
    struct timeval sure = { 5, 0 }; fd_set o; int g; FD_ZERO(&o); FD_SET(s, &o);
    if ((g = select(0, &o, NULL, NULL, &sure)) < 0 || (g && recv(s, t, 256, 0) <= 0) || (!g && !yolla(s, ": acik\n\n", 8))) break;
  }
  InterlockedDecrement(&acikSayfa);
  return FALSE;
}

/** @returns bağlantı açık kalsın mı */
static BOOL yanitla(SOCKET s, const char *istek, char *parca) {
  BOOL yalnizBaslik = !strncmp(istek, "HEAD ", 5), kalsin; char d[128], b[640], etiket[64]; WCHAR yol[YOL]; DWORD n;
  if (!yalnizBaslik && strncmp(istek, "GET ", 4)) return kisaYanit(s, "405 Method Not Allowed", "Yalnizca GET", FALSE);
  if (!sahibiUygun(istek)) return kisaYanit(s, "403 Forbidden", "Bu adres yalnizca bu bilgisayardan acilir", yalnizBaslik);
  const char *a = istek + (yalnizBaslik ? 5 : 4); size_t u = strcspn(a, " ?#\r\n");
  if (u == 12 && !strncmp(a, "/_afi/kimlik", u)) return kisaYanit(s, "200 OK", KIMLIK, yalnizBaslik);
  if (u == 10 && !strncmp(a, "/_afi/acik", u) && !yalnizBaslik) return sayfayiBekle(s, parca);

  HANDLE h = dosyasi(a, u, yol) ? CreateFileW(yol, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_DELETE, NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL | FILE_FLAG_SEQUENTIAL_SCAN, NULL) : INVALID_HANDLE_VALUE;
  LARGE_INTEGER boy; FILETIME z;
  if (h == INVALID_HANDLE_VALUE || GetFileType(h) != FILE_TYPE_DISK || !GetFileSizeEx(h, &boy) || boy.HighPart || !GetFileTime(h, NULL, NULL, &z)) { if (h != INVALID_HANDLE_VALUE) CloseHandle(h); return kisaYanit(s, "404 Not Found", "Boyle bir dosya yok", yalnizBaslik); }

  kalsin = !(baslik(istek, "connection", d, sizeof d) && !_stricmp(d, "close"));
  StringCchPrintfA(etiket, sizeof etiket, "\"%lx-%lx%08lx\"", boy.LowPart, z.dwHighDateTime, z.dwLowDateTime);
  BOOL ayni = baslik(istek, "if-none-match", d, sizeof d) && !strcmp(d, etiket);
  if (ayni) StringCchPrintfA(b, sizeof b, "HTTP/1.1 304 Not Modified\r\nETag: %s\r\nCache-Control: no-cache\r\nConnection: %s\r\n\r\n", etiket, kalsin ? "keep-alive" : "close");
  else StringCchPrintfA(b, sizeof b, "HTTP/1.1 200 OK\r\nContent-Type: %s\r\nContent-Length: %lu\r\nETag: %s\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nCross-Origin-Resource-Policy: same-origin\r\nConnection: %s\r\n\r\n", turu(yol), boy.LowPart, etiket, kalsin ? "keep-alive" : "close");
  BOOL tamam = yolla(s, b, (int)strlen(b)); DWORD kalan = ayni || yalnizBaslik ? 0 : boy.LowPart;
  while (tamam && kalan) { if (!ReadFile(h, parca, min(kalan, PARCA), &n, NULL) || !n) { tamam = FALSE; break; } tamam = yolla(s, parca, (int)n); kalan -= n; }
  CloseHandle(h);
  return tamam && kalsin;
}

static DWORD WINAPI hizmet(LPVOID p) {
  SOCKET s = (SOCKET)p; int dolu = 0, bir = 1; DWORD ms = 30000; char *t = HeapAlloc(GetProcessHeap(), 0, ISTEK + PARCA), *son;
  setsockopt(s, SOL_SOCKET, SO_RCVTIMEO, (char *)&ms, sizeof ms); setsockopt(s, SOL_SOCKET, SO_SNDTIMEO, (char *)&ms, sizeof ms); setsockopt(s, IPPROTO_TCP, TCP_NODELAY, (char *)&bir, sizeof bir);
  if (InterlockedIncrement(&baglanti) <= EN_COK_BAGLANTI && t) for (;;) {
    t[dolu] = 0;
    while (!(son = strstr(t, "\r\n\r\n"))) {
      int g;
      if (dolu >= ISTEK - 1) { kisaYanit(s, "431 Request Header Fields Too Large", "Istek cok uzun", FALSE); goto bitti; }
      if ((g = recv(s, t + dolu, ISTEK - 1 - dolu, 0)) <= 0) goto bitti;
      dolu += g; t[dolu] = 0;
    }
    son[2] = 0;
    if (!yanitla(s, t, t + ISTEK)) break;
    dolu -= (int)(son + 4 - t); memmove(t, son + 4, dolu);
  }
bitti:
  InterlockedDecrement(&baglanti); shutdown(s, SD_SEND); closesocket(s);
  if (t) HeapFree(GetProcessHeap(), 0, t);
  return 0;
}

static DWORD WINAPI dinle(LPVOID p) {
  for (;;) {
    SOCKET s = accept((SOCKET)p, NULL, NULL); HANDLE i;
    if (s == INVALID_SOCKET) { Sleep(50); continue; }
    if ((i = CreateThread(NULL, 0, hizmet, (LPVOID)s, 0, NULL))) CloseHandle(i); else closesocket(s);
  }
  return 0;
}

/** localhost hem IPv4 hem IPv6 olarak dinlenir. @returns FALSE: kapıyı başka bir program tutuyor */
static BOOL kapiyiAc(int k) {
  struct sockaddr_in a4 = { 0 }; struct sockaddr_in6 a6 = { 0 }; int bir = 1; HANDLE i;
  SOCKET d4 = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP), d6 = socket(AF_INET6, SOCK_STREAM, IPPROTO_TCP);
  a4.sin_family = AF_INET; a4.sin_port = htons((u_short)k); a4.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  a6.sin6_family = AF_INET6; a6.sin6_port = htons((u_short)k); a6.sin6_addr = in6addr_loopback;
  if (d4 == INVALID_SOCKET || bind(d4, (struct sockaddr *)&a4, sizeof a4) || listen(d4, SOMAXCONN)) { if (d4 != INVALID_SOCKET) closesocket(d4); if (d6 != INVALID_SOCKET) closesocket(d6); return FALSE; }
  if (d6 != INVALID_SOCKET) {
    setsockopt(d6, IPPROTO_IPV6, IPV6_V6ONLY, (char *)&bir, sizeof bir);
    if (bind(d6, (struct sockaddr *)&a6, sizeof a6) || listen(d6, SOMAXCONN)) { int h = WSAGetLastError(); closesocket(d6); d6 = INVALID_SOCKET; if (h == WSAEADDRINUSE || h == WSAEACCES) { closesocket(d4); return FALSE; } }
  }
  kapi = k;
  if ((i = CreateThread(NULL, 0, dinle, (LPVOID)d4, 0, NULL))) CloseHandle(i);
  if (d6 != INVALID_SOCKET && (i = CreateThread(NULL, 0, dinle, (LPVOID)d6, 0, NULL))) CloseHandle(i);
  return TRUE;
}

/** Kapıyı tutan, bu programın aynı sürümü mü? (Aynı bilgisayarda oturumu açık başka bir Windows kullanıcısı olabilir.) */
static BOOL bizimMi(int k) {
  struct sockaddr_in a = { 0 }; char b[1024]; int dolu = 0, g; DWORD ms = 1500; BOOL oldu = FALSE; SOCKET s = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
  if (s == INVALID_SOCKET) return FALSE;
  a.sin_family = AF_INET; a.sin_port = htons((u_short)k); a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  setsockopt(s, SOL_SOCKET, SO_RCVTIMEO, (char *)&ms, sizeof ms); setsockopt(s, SOL_SOCKET, SO_SNDTIMEO, (char *)&ms, sizeof ms);
  if (!connect(s, (struct sockaddr *)&a, sizeof a)) {
    StringCchPrintfA(b, sizeof b, "GET /_afi/kimlik HTTP/1.1\r\nHost: localhost:%d\r\nConnection: close\r\n\r\n", k);
    if (yolla(s, b, (int)strlen(b))) { while (dolu < (int)sizeof b - 1 && (g = recv(s, b + dolu, (int)sizeof b - 1 - dolu, 0)) > 0) dolu += g; b[dolu] = 0; char *v = strstr(b, "\r\n\r\n"); oldu = v && !strcmp(v + 4, KIMLIK); }
  }
  closesocket(s); return oldu;
}

/* ------------------------------------------------------------------ tarayıcı */

static const struct { const WCHAR *ad, *gorunen, *exe, *yol; } TARAYICI[] = {
  { L"chrome", L"Chrome", L"chrome.exe", L"Google\\Chrome\\Application\\chrome.exe" },
  { L"edge", L"Edge", L"msedge.exe", L"Microsoft\\Edge\\Application\\msedge.exe" },
};

static BOOL varMi(const WCHAR *yol) { DWORD o = GetFileAttributesW(yol); return o != INVALID_FILE_ATTRIBUTES && !(o & FILE_ATTRIBUTE_DIRECTORY); }

static BOOL tarayiciBul(int i, WCHAR *yol) {
  static const HKEY ANA[] = { HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE }; static const WCHAR *YER[] = { L"%ProgramW6432%", L"%ProgramFiles%", L"%ProgramFiles(x86)%", L"%LOCALAPPDATA%" };
  WCHAR a[200], k[YOL]; DWORD n;
  StringCchPrintfW(a, 200, L"SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\%s", TARAYICI[i].exe);
  for (int j = 0; j < 2; j++) { n = sizeof k; if (!RegGetValueW(ANA[j], a, NULL, RRF_RT_REG_SZ, NULL, k, &n)) { WCHAR *b = k; if (*b == L'"') { b++; WCHAR *s = wcschr(b, L'"'); if (s) *s = 0; } if (varMi(b)) { StringCchCopyW(yol, YOL, b); return TRUE; } } }
  for (size_t j = 0; j < ARRAYSIZE(YER); j++) { StringCchPrintfW(a, 200, L"%s\\%s", YER[j], TARAYICI[i].yol); if (ExpandEnvironmentStringsW(a, yol, YOL) && varMi(yol)) return TRUE; }
  return FALSE;
}

static int anaSurum(const WCHAR *yol) {
  DWORD n = GetFileVersionInfoSizeW(yol, NULL); int s = 0; UINT u; VS_FIXEDFILEINFO *b; void *v = n ? HeapAlloc(GetProcessHeap(), 0, n) : NULL;
  if (v && GetFileVersionInfoW(yol, 0, n, v) && VerQueryValueW(v, L"\\", (void **)&b, &u)) s = HIWORD(b->dwFileVersionMS);
  if (v) HeapFree(GetProcessHeap(), 0, v);
  return s;
}

/** İlk açılışta Chrome, yoksa Edge seçilir ve hatırlanır: projeler o tarayıcının profilinde durduğu için sonra değişmemesi gerekir. */
static int tarayiciSec(WCHAR *yol) {
  WCHAR son[16], m[300]; int eski = -1, eskiSurum = 0, sira[2] = { 0, 1 };
  GetPrivateProfileStringW(L"studyo", L"tarayici", L"", son, 16, ayar);
  if (!wcscmp(son, TARAYICI[1].ad)) { sira[0] = 1; sira[1] = 0; }
  for (int j = 0; j < 2; j++) {
    int i = sira[j], s; if (!tarayiciBul(i, yol)) continue;
    s = anaSurum(yol); yaz(L"%s %d: %s", TARAYICI[i].gorunen, s, yol);
    if (!s || s >= EN_AZ_SURUM) { WritePrivateProfileStringW(L"studyo", L"tarayici", TARAYICI[i].ad, ayar); return i; }
    eski = i; eskiSurum = s;
  }
  if (eski >= 0) StringCchPrintfW(m, 300, L"Bu bilgisayardaki %s çok eski (sürüm %d). Stüdyo en az %d sürümünü istiyor.\n\nTarayıcıyı güncelleyip yeniden dene.", TARAYICI[eski].gorunen, eskiSurum, EN_AZ_SURUM);
  else StringCchCopyW(m, 300, L"Bu bilgisayarda Chrome ya da Edge bulunamadı. Stüdyo bunlardan biriyle açılır.\n\nBirini kurup yeniden dene.");
  ileti(m, MB_OK | MB_ICONWARNING); return -1;
}

/* Penceresi açık olan tarayıcının süreç numarası ayar.ini'de durur; simgeye ikinci kez tıklanınca pencere bununla bulunur. */
static DWORD calisan(void) { return GetPrivateProfileIntW(L"calisan", L"surec", 0, ayar); }
static void calisanYaz(DWORD surec) { WCHAR y[16]; StringCchPrintfW(y, 16, L"%lu", surec); WritePrivateProfileStringW(L"calisan", surec ? L"surec" : NULL, surec ? y : NULL, ayar); }

/** @returns süreç kaç ms'dir açık; kapanmışsa -1 */
static LONGLONG yasi(DWORD surec) {
  HANDLE h = surec ? OpenProcess(SYNCHRONIZE | PROCESS_QUERY_LIMITED_INFORMATION, FALSE, surec) : NULL; FILETIME a, b, simdi; LONGLONG y = -1;
  if (h && WaitForSingleObject(h, 0) == WAIT_TIMEOUT && GetProcessTimes(h, &a, &b, &b, &b)) { GetSystemTimeAsFileTime(&simdi); y = ((((LONGLONG)simdi.dwHighDateTime << 32) | simdi.dwLowDateTime) - (((LONGLONG)a.dwHighDateTime << 32) | a.dwLowDateTime)) / 10000; if (y < 0) y = 0; }
  if (h) CloseHandle(h);
  return y;
}

typedef struct { DWORD surec; HWND pencere; } Arama;
static BOOL CALLBACK pencereyeBak(HWND h, LPARAM p) {
  Arama *a = (Arama *)p; DWORD s = 0; WCHAR sinif[32];
  GetWindowThreadProcessId(h, &s);
  if (s != a->surec || !IsWindowVisible(h) || GetWindow(h, GW_OWNER) || !GetWindowTextLengthW(h) || !GetClassNameW(h, sinif, 32) || wcsncmp(sinif, L"Chrome_WidgetWin", 16)) return TRUE;
  a->pencere = h; return FALSE;
}

/** Stüdyo zaten açıksa penceresini öne getirir. Daha yeni açılıyorsa penceresinin çıkmasını bekler. */
static BOOL acikPencereyiGetir(void) {
  for (int d = 0; d < 100; d++, Sleep(100)) {
    Arama a = { calisan(), NULL }; LONGLONG y = yasi(a.surec);
    if (a.surec ? y < 0 : d > 20) return FALSE;
    if (a.surec) EnumWindows(pencereyeBak, (LPARAM)&a);
    if (a.pencere) { if (IsIconic(a.pencere)) ShowWindow(a.pencere, SW_RESTORE); SetForegroundWindow(a.pencere); return TRUE; }
    if (y > 15000) return FALSE;
  }
  return FALSE;
}

/** Tarayıcı, açık kaldığı sürece profil klasöründeki "lockfile" dosyasını tutar. Elektrik kesintisinden kalmışsa silinir. */
static BOOL profilKullanimda(void) { WCHAR k[YOL]; StringCchPrintfW(k, YOL, L"%s\\lockfile", profil); return !DeleteFileW(k) && GetLastError() != ERROR_FILE_NOT_FOUND && GetLastError() != ERROR_PATH_NOT_FOUND; }

/** Tarayıcı, uygulama penceresinin görev çubuğu simgesini 16 piksellik site simgesinden büyütür ve bulanık gösterir; programın kendi simgesi konur. */
static void simgeKoy(HWND h, HICON simge) {
  DWORD_PTR y = 0;
  SendMessageTimeoutW(h, WM_GETICON, ICON_BIG, 0, SMTO_ABORTIFHUNG, 500, &y);
  if ((HICON)y != simge) SendMessageTimeoutW(h, WM_SETICON, ICON_BIG, (LPARAM)simge, SMTO_ABORTIFHUNG, 500, &y);
}

/** Açık pencere görev çubuğuna sabitlenirse oradaki simge tarayıcıyı değil stüdyoyu açsın diye pencereye programın kimliği, komutu ve adı yazılır. */
static void kimlikKoy(HWND h) {
  WCHAR program[YOL], komut[YOL + 2], simge[YOL + 2]; IPropertyStore *d = NULL; PROPVARIANT v; BOOL bizim;
  if (FAILED(SHGetPropertyStoreForWindow(h, &IID_IPropertyStore, (void **)&d)) || !d) return;
  PropVariantInit(&v); bizim = SUCCEEDED(IPropertyStore_GetValue(d, &PKEY_AppUserModel_ID, &v)) && v.vt == VT_LPWSTR && v.pwszVal && !wcscmp(v.pwszVal, GOREV_KIMLIGI); PropVariantClear(&v);
  if (!bizim && GetModuleFileNameW(NULL, program, YOL)) {
    StringCchPrintfW(komut, ARRAYSIZE(komut), L"\"%s\"", program); StringCchPrintfW(simge, ARRAYSIZE(simge), L"%s,0", program);
    const struct { const PROPERTYKEY *anahtar; const WCHAR *deger; } Y[] = { { &PKEY_AppUserModel_RelaunchCommand, komut }, { &PKEY_AppUserModel_RelaunchDisplayNameResource, AD }, { &PKEY_AppUserModel_RelaunchIconResource, simge }, { &PKEY_AppUserModel_ID, GOREV_KIMLIGI } };
    for (size_t i = 0; i < ARRAYSIZE(Y); i++) { v.vt = VT_LPWSTR; v.pwszVal = (WCHAR *)Y[i].deger; IPropertyStore_SetValue(d, Y[i].anahtar, &v); } // değerler kopyalanır
    IPropertyStore_Commit(d);
  }
  IPropertyStore_Release(d);
}

/* ------------------------------------------------------------------ izinler */

/** JSON değerinin bittiği yer (ardındaki virgül ya da kapanan ayraç). */
static char *degerSonu(char *p) {
  for (int derin = 0; *p; p++) {
    if (*p == '"') { for (p++; *p && *p != '"'; p++) if (*p == '\\' && p[1]) p++; if (!*p) break; }
    else if (*p == '{' || *p == '[') derin++;
    else if (*p == '}' || *p == ']') { if (--derin < 0) break; }
    else if (*p == ',' && !derin) break;
  }
  return p;
}

/** Bir kez "izin verme" denirse tarayıcı bir daha sormaz; bu pencerede adres çubuğu olmadığı için geri de alınamaz.
 *  Bu yüzden stüdyonun kendi adresine ait ret kayıtları açılışta silinir ve izin yeniden sorulur. Verilmiş izinlere dokunulmaz. */
static void retleriSil(int k) {
  WCHAR y[YOL], g[YOL]; char a[64], *m = NULL, *p; HANDLE h; LARGE_INTEGER b; DWORD n = 0, u; int silinen = 0;
  StringCchPrintfW(y, YOL, L"%s\\Default\\Preferences", profil);
  if ((h = CreateFileW(y, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL)) == INVALID_HANDLE_VALUE) return;
  if (GetFileSizeEx(h, &b) && b.QuadPart > 0 && b.QuadPart < 32 << 20 && (m = HeapAlloc(GetProcessHeap(), 0, b.LowPart + 1)) && !(ReadFile(h, m, b.LowPart, &n, NULL) && n == b.LowPart)) { HeapFree(GetProcessHeap(), 0, m); m = NULL; }
  CloseHandle(h);
  if (!m) return;
  m[n] = 0; StringCchPrintfA(a, sizeof a, "\"http://localhost:%d,*\":", k);
  for (p = m; (p = strstr(p, a));) {
    char *deger = p + strlen(a), *s = degerSonu(deger), son = *s; BOOL ret;
    *s = 0; ret = strstr(deger, "\"setting\":2,") || strstr(deger, "\"setting\":2}") || strstr(deger, "\"dismiss_count\":") || strstr(deger, "\"ignore_count\":"); *s = son;
    if (!ret) { p = s; continue; }
    if (*s == ',') s++; else if (p > m && p[-1] == ',') p--;
    memmove(p, s, strlen(s) + 1); silinen++;
  }
  if (silinen) {
    StringCchPrintfW(g, YOL, L"%s.afi", y); u = (DWORD)strlen(m);
    if ((h = CreateFileW(g, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL)) != INVALID_HANDLE_VALUE) { BOOL tamam = WriteFile(h, m, u, &n, NULL) && n == u; CloseHandle(h); if (tamam && MoveFileExW(g, y, MOVEFILE_REPLACE_EXISTING)) yaz(L"%d izin reddi silindi", silinen); else DeleteFileW(g); }
  }
  HeapFree(GetProcessHeap(), 0, m);
}

/* ------------------------------------------------------------------ akış */

static BOOL kapiSec(void) {
  int k = GetPrivateProfileIntW(L"studyo", L"kapi", 0, ayar); WCHAR y[16], m[400];
  if (k < 1024 || k > 65535) { // ilk açılış: boş bir kapı seçilir; projeler adrese bağlı olduğu için sonra hep aynı kapı kullanılır
    for (k = ILK_KAPI; k <= SON_KAPI && !kapiyiAc(k); k++);
    if (k > SON_KAPI) { ileti(L"Stüdyo bu bilgisayarda kendine bir adres açamadı.\n\nBilgisayarı yeniden başlatıp dene.", MB_OK | MB_ICONERROR); return FALSE; }
    StringCchPrintfW(y, 16, L"%d", k); WritePrivateProfileStringW(L"studyo", L"kapi", y, ayar); return TRUE;
  }
  for (;;) {
    for (int d = 0; d < 12; d++) { if (kapiyiAc(k)) return TRUE; if (bizimMi(k)) { kapi = 0; StringCchPrintfW(y, 16, L"%d", k); yaz(L"%s kapısında stüdyo zaten sunuluyor", y); return TRUE; } Sleep(250); }
    StringCchPrintfW(m, 400, L"Stüdyonun adresini (localhost:%d) başka bir program kullanıyor.\n\nO programı kapatıp Yeniden Dene'ye bas. Olmazsa bilgisayarı yeniden başlat.", k);
    if (ileti(m, MB_RETRYCANCEL | MB_ICONWARNING) != IDRETRY) return FALSE;
  }
}

int WINAPI wWinMain(HINSTANCE ornek, HINSTANCE eski, PWSTR komutSatiri, int goster) {
  WCHAR yol[YOL], komut[4 * YOL], klasor[YOL], *s; WSADATA w; PROCESS_INFORMATION is; STARTUPINFOW b = { .cb = sizeof b }; HANDLE tarayici; HICON simge; DWORD bizim, onceki; int t, k, bos = 0; BOOL goruldu = FALSE, sunuyor;
  (void)eski; (void)komutSatiri; (void)goster;

  GetModuleFileNameW(NULL, kok, YOL); if ((s = wcsrchr(kok, L'\\'))) *s = 0;
  if (FAILED(SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA | CSIDL_FLAG_CREATE, NULL, 0, yol))) return ileti(L"Windows kullanıcı klasörü bulunamadı.", MB_OK | MB_ICONERROR), 1;
  StringCchPrintfW(veri, YOL, L"%s\\AFI Web Studyo", yol); CreateDirectoryW(veri, NULL);
  StringCchPrintfW(ayar, YOL, L"%s\\ayar.ini", veri); StringCchPrintfW(gunluk, YOL, L"%s\\gunluk.txt", veri);

  HANDLE tek = CreateMutexW(NULL, FALSE, TEK_ORNEK);
  if (tek && GetLastError() == ERROR_ALREADY_EXISTS) { if (acikPencereyiGetir()) return 0; }
  else { calisanYaz(0); DeleteFileW(gunluk); }
  yaz(L"AFİ Web Stüdyo %hs, klasör: %s", SURUM, kok);

  StringCchPrintfW(yol, YOL, L"%s\\index.html", kok);
  if (!varMi(yol)) return ileti(L"Stüdyonun dosyaları eksik.\n\nKurulum dosyasını yeniden çalıştırırsan tamamlanır.", MB_OK | MB_ICONERROR), 1;
  if (WSAStartup(MAKEWORD(2, 2), &w)) return ileti(L"Windows ağ bileşeni açılamadı. Bilgisayarı yeniden başlatıp dene.", MB_OK | MB_ICONERROR), 1;
  if ((t = tarayiciSec(yol)) < 0 || !kapiSec()) return 1;
  sunuyor = kapi != 0; k = GetPrivateProfileIntW(L"studyo", L"kapi", ILK_KAPI, ayar);

  // Kendi profili: kamera ve kart izinleri ile projeler burada kalır, günlük kullanılan tarayıcıya karışmaz
  StringCchPrintfW(profil, YOL, L"%s\\profil-%s", veri, TARAYICI[t].ad);
  if (!profilKullanimda()) retleriSil(k);
  StringCchPrintfW(komut, 4 * YOL, L"\"%s\" --app=http://localhost:%d/?kurulu --user-data-dir=\"%s\" --lang=tr --start-maximized --no-first-run --no-default-browser-check --hide-crash-restore-bubble"
    L" --disable-background-mode --disable-background-networking --disable-component-update --disable-sync --edge-skip-compat-layer-relaunch", yol, k, profil);
  StringCchCopyW(klasor, YOL, yol); if ((s = wcsrchr(klasor, L'\\'))) *s = 0;
  if (!CreateProcessW(yol, komut, NULL, NULL, FALSE, 0, NULL, klasor, &b, &is)) { StringCchPrintfW(komut, 400, L"%s açılamadı (hata %lu).\n\nTarayıcıyı kendin açıp denedikten sonra yeniden dene.", TARAYICI[t].gorunen, GetLastError()); return ileti(komut, MB_OK | MB_ICONERROR), 1; }
  CloseHandle(is.hThread); tarayici = is.hProcess; bizim = is.dwProcessId; onceki = calisan(); calisanYaz(bizim);
  yaz(L"pencere açıldı: http://localhost:%d", k);

  CoInitializeEx(NULL, COINIT_MULTITHREADED);
  simge = LoadImageW(ornek, MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXICON), GetSystemMetrics(SM_CYICON), LR_SHARED);
  // Pencere açık kaldıkça sunucu çalışır. Sunan öteki kopya kapanırsa görevi bu kopya alır.
  while (bos < (goruldu ? 3 : 20)) {
    BOOL acik = tarayici && WaitForSingleObject(tarayici, 1000) == WAIT_TIMEOUT;
    if (tarayici && !acik) { CloseHandle(tarayici); tarayici = NULL; if (yasi(onceki) >= 0) calisanYaz(bizim = onceki); } // pencereyi açık olan tarayıcı devraldı
    else if (!tarayici) Sleep(1000);
    if (yasi(bizim) >= 0) { Arama a = { bizim, NULL }; EnumWindows(pencereyeBak, (LPARAM)&a); if (a.pencere) { if (simge) simgeKoy(a.pencere, simge); kimlikKoy(a.pencere); } }
    if (!sunuyor && kapiyiAc(k)) { sunuyor = TRUE; yaz(L"sunucuyu bu kopya devraldı"); }
    acik = acik || acikSayfa > 0 || profilKullanimda();
    if (acikSayfa > 0) goruldu = TRUE;
    bos = acik ? 0 : bos + 1;
  }
  yaz(L"pencere kapandı"); if (calisan() == bizim) calisanYaz(0);
  return 0;
}
