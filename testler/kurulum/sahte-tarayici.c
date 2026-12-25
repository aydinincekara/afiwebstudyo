// Denemelerde Chrome'un yerine geçen küçük program: komut satırını yazar, profil kilidini ve pencereyi gerçek Chrome gibi tutar.
// Yanındaki "kapat" dosyası belirince penceresi kapanmış gibi çıkar. Sürümü derlerken verilir (-DSURUM_SAYI).
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <strsafe.h>
static WCHAR klasor[600];
static void yaz(const WCHAR *ad, const WCHAR *satir) {
  WCHAR y[700]; char u[8192]; DWORD n; StringCchPrintfW(y, 700, L"%s\\%s", klasor, ad);
  HANDLE h = CreateFileW(y, FILE_APPEND_DATA, FILE_SHARE_READ | FILE_SHARE_WRITE, NULL, OPEN_ALWAYS, 0, NULL);
  int b = WideCharToMultiByte(CP_UTF8, 0, satir, -1, u, 8190, NULL, NULL); u[b - 1] = '\n'; WriteFile(h, u, b, &n, NULL); CloseHandle(h);
}
static LRESULT CALLBACK olay(HWND h, UINT m, WPARAM w, LPARAM l) {
  if (m == WM_SYSCOMMAND && (w & 0xFFF0) == SC_RESTORE) yaz(L"durum.txt", L"geri buyudu");
  if (m == WM_ACTIVATE && LOWORD(w) != WA_INACTIVE) yaz(L"durum.txt", L"one geldi");
  return DefWindowProcW(h, m, w, l);
}
int WINAPI wWinMain(HINSTANCE o, HINSTANCE e, PWSTR k, int g) {
  WCHAR kilit[700] = L"", kapat[700], *s, *b, *t = GetCommandLineW(); MSG m; (void)e; (void)k; (void)g;
  GetModuleFileNameW(NULL, klasor, 600); *wcsrchr(klasor, L'\\') = 0; yaz(L"komut.txt", t);
  if ((s = wcsstr(t, L"--user-data-dir=\""))) { s += 17; b = wcschr(s, L'"'); *b = 0; CreateDirectoryW(s, NULL); StringCchPrintfW(kilit, 700, L"%s\\lockfile", s); }
  if (CreateFileW(kilit, GENERIC_WRITE, FILE_SHARE_READ, NULL, CREATE_ALWAYS, FILE_FLAG_DELETE_ON_CLOSE, NULL) == INVALID_HANDLE_VALUE) { yaz(L"durum.txt", L"acik olan tarayiciya devretti"); return 0; }
  WNDCLASSW c = { .lpfnWndProc = olay, .hInstance = o, .lpszClassName = L"Chrome_WidgetWin_1", .hbrBackground = (HBRUSH)(COLOR_WINDOW + 1) }; RegisterClassW(&c);
  HWND p = CreateWindowExW(0, L"Chrome_WidgetWin_1", L"AFİ Web Stüdyo", WS_OVERLAPPEDWINDOW | WS_VISIBLE, 40, 40, 700, 420, NULL, NULL, o, NULL);
  StringCchPrintfW(kapat, 700, L"%s\\kapat", klasor); SetTimer(p, 1, 100, NULL); yaz(L"durum.txt", L"acildi");
  while (GetMessageW(&m, NULL, 0, 0) > 0) { if (m.message == WM_TIMER && GetFileAttributesW(kapat) != INVALID_FILE_ATTRIBUTES) { DeleteFileW(kapat); break; } DispatchMessageW(&m); }
  yaz(L"durum.txt", L"kapandi"); return 0;
}
