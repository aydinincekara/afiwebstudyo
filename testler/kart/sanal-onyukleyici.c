/* Arduino'nun gerçek önyükleyicisini simavr ile çalıştırır; seri hattı standart giriş ve çıkıştır.
   Kullanım: sanal-onyukleyici <işlemci> <önyükleyici.hex> <çıktı.bin>
   SIGUSR1: karta sıfırlama (DTR). SIGTERM: program belleğini dosyaya yazıp çıkar.
   Derleme: gcc -O2 -o sanal-onyukleyici sanal-onyukleyici.c -lsimavr -lelf */
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <time.h>
#include <simavr/sim_avr.h>
#include <simavr/sim_hex.h>
#include <simavr/avr_uart.h>

static volatile sig_atomic_t sifirla = 0, cik = 0;
static void s1(int s) { (void)s; sifirla = 1; }
static void s2(int s) { (void)s; cik = 1; }
static unsigned char kuyruk[65536];
static unsigned bas = 0, son = 0;
static int hazir = 1;
static avr_irq_t* giris;

static void cikti(struct avr_irq_t* i, uint32_t v, void* p) { (void)i; (void)p; unsigned char c = v; if (write(1, &c, 1) < 0) cik = 1; }
static void xon(struct avr_irq_t* i, uint32_t v, void* p) { (void)i; (void)v; (void)p; hazir = 1; }
static void xoff(struct avr_irq_t* i, uint32_t v, void* p) { (void)i; (void)v; (void)p; hazir = 0; }

int main(int n, char** a) {
  if (n < 4) return 2;
  avr_t* avr = avr_make_mcu_by_name(a[1]);
  if (!avr) return 3;
  avr_init(avr);
  avr->frequency = 16000000;
  uint32_t boy, adres;
  uint8_t* k = read_ihex_file(a[2], &boy, &adres);
  if (!k) return 4;
  memset(avr->flash, 0xff, avr->flashend + 1);
  memcpy(avr->flash + adres, k, boy);
  avr->pc = adres; avr->codeend = avr->flashend; avr->reset_pc = adres; avr->log = LOG_NONE;
  uint32_t f = 0;
  avr_ioctl(avr, AVR_IOCTL_UART_GET_FLAGS('0'), &f); f &= ~AVR_UART_FLAG_STDIO; f &= ~AVR_UART_FLAG_POLL_SLEEP; avr_ioctl(avr, AVR_IOCTL_UART_SET_FLAGS('0'), &f);
  avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUTPUT), cikti, 0);
  avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUT_XON), xon, 0);
  avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUT_XOFF), xoff, 0);
  giris = avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_INPUT);
  signal(SIGUSR1, s1); signal(SIGTERM, s2);
  fcntl(0, F_SETFL, O_NONBLOCK);
  fprintf(stderr, "HAZIR\n");
  struct timespec t0; clock_gettime(CLOCK_MONOTONIC, &t0);
  avr_cycle_count_t c0 = avr->cycle;
  unsigned long say = 0;
  while (!cik) {
    if (sifirla) { sifirla = 0; avr_reset(avr); avr->pc = adres; *(&avr->data[0x54]) = 2; /* MCUSR: dıştan sıfırlama */ hazir = 1; bas = son = 0; }
    int d = avr_run(avr);
    if (d == cpu_Done || d == cpu_Crashed) { fprintf(stderr, "islemci durdu %d\n", d); break; }
    if ((++say & 255) == 0) {
      unsigned char t[256]; int r = read(0, t, sizeof t);
      if (r == 0) break;
      for (int i = 0; i < r; i++) { kuyruk[son] = t[i]; son = (son + 1) % sizeof kuyruk; }
      while (hazir && bas != son) { avr_raise_irq(giris, kuyruk[bas]); bas = (bas + 1) % sizeof kuyruk; }
      struct timespec t1; clock_gettime(CLOCK_MONOTONIC, &t1);
      double gercek = (t1.tv_sec - t0.tv_sec) + (t1.tv_nsec - t0.tv_nsec) / 1e9, sanal = (avr->cycle - c0) / 16e6;
      if (sanal > gercek + 0.002) usleep(500);
    }
  }
  FILE* c = fopen(a[3], "wb"); if (c) { fwrite(avr->flash, 1, avr->flashend + 1, c); fclose(c); }
  return 0;
}
