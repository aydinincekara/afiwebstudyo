// Stüdyonun kendi HTML etiketleri: <afi-kamera>, <afi-gosterge>, <afi-grafik>, <afi-kart>.
import { iskeletCiz } from './iskelet.js';
import { Yuzey } from './ciz.js';

const tasarimda = () => !!window.__afiTasarim;
const kacis = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function bilesenleriTanimla(afi, ic) {
  if (customElements.get('afi-kamera')) return;

  customElements.define('afi-kamera', class extends HTMLElement {
    static observedAttributes = ['goruntu', 'iskelet'];
    connectedCallback() {
      if (this.shadowRoot) return;
      const k = this.attachShadow({ mode: 'open' });
      k.innerHTML = `<style>
        :host{display:block;position:relative;overflow:hidden;background:#17163A;color:#E9EBF8;aspect-ratio:4/3;font:15px/1.45 "Segoe UI",system-ui,sans-serif}
        :host([hidden]){display:none}
        canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
        .on{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;padding:16px;text-align:center}
        .on[hidden]{display:none}
        button{font:600 15px/1 inherit;font-family:inherit;min-height:44px;padding:0 20px;border:0;border-radius:8px;background:#FFC53D;color:#1B1A3D;cursor:pointer}
        button:focus-visible{outline:3px solid #fff;outline-offset:2px}
        p{margin:0;max-width:34ch}
        .c{width:min(220px,60%);height:8px;border-radius:4px;background:#33326A;overflow:hidden}.c i{display:block;height:100%;background:#FFC53D}
      </style><canvas width="640" height="480" part="goruntu"></canvas><canvas width="640" height="480"></canvas><div class="on" role="status"></div>`;
      [this.alt, this.ust] = k.querySelectorAll('canvas');
      this.on = k.querySelector('.on');
      this.cizimYuzeyi = new Yuzey(this.ust, () => ic.goz.sonuc?.oran || null);
      if (tasarimda()) { this.on.innerHTML = '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><path d="M6 14h8l3-5h14l3 5h8v25H6z" fill="none" stroke="#8D8FB8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="26" r="8" fill="none" stroke="#FFC53D" stroke-width="2.5"/></svg><p>Kamera burada görünür</p>'; return; }
      ic.kuklaTut?.(this.ust); // stüdyoda kukla sayfanın içinden de oynatılır
      this.boyutla();
      new ResizeObserver(() => this.boyutla()).observe(this);
      ic.kayit(ic.goz.dinle((s) => this.kare(s)));
      ic.kayit(ic.goz.durumDinle(() => this.durum()));
      this.durum();
      if (this.getAttribute('baslat') === 'hemen') afi.kamera.baslat().catch(() => {});
    }
    boyutla() {
      const o = Math.min(2, window.devicePixelRatio || 1), w = Math.round(this.clientWidth * o), h = Math.round(this.clientHeight * o);
      if (!w || !h || (this.alt.width === w && this.alt.height === h)) return;
      for (const t of [this.alt, this.ust]) { t.width = w; t.height = h; }
    }
    durum() {
      const g = ic.goz, on = this.on;
      if (g.durum === 'acik') { on.hidden = true; return; }
      on.hidden = false;
      if (g.durum === 'aciliyor') {
        const y = g.yukleme;
        on.innerHTML = y ? `<p>${kacis(y.ad)} modeli yükleniyor</p><div class="c"><i style="width:${y.yuzde}%"></i></div>` : '<p>Kamera açılıyor. Tarayıcı sorarsa izin ver.</p>';
        return;
      }
      const c = this.alt.getContext('2d'); c.clearRect(0, 0, this.alt.width, this.alt.height); this.cizimYuzeyi.temizle();
      on.innerHTML = `${g.hata && g.hata.kod !== 'vazgecildi' ? `<p>${kacis(g.hata.message)}</p>` : ''}<button type="button">${g.hata ? 'Yeniden dene' : 'Kamerayı aç'}</button>`;
      on.querySelector('button').onclick = () => afi.kamera.baslat().catch(() => {});
    }
    kare(s) {
      const c = this.alt.getContext('2d'), w = this.alt.width, h = this.alt.height, tur = this.getAttribute('goruntu') || 'video';
      if (tur === 'noktalar') { c.fillStyle = '#17163A'; c.fillRect(0, 0, w, h); }
      else {
        ic.goz.goruntuCiz(c, w, h);
        if (tur === 'karanlik') { c.fillStyle = 'rgba(23,22,58,.62)'; c.fillRect(0, 0, w, h); }
      }
      if (this.getAttribute('iskelet') !== 'kapali' || tur === 'noktalar') iskeletCiz(c, s, w, h);
    }
    /** Ekranda görünenin (görüntü ve üstüne çizilenler) resmini verir. */
    fotograf() {
      const t = document.createElement('canvas'); t.width = this.alt.width; t.height = this.alt.height;
      const c = t.getContext('2d'); c.drawImage(this.alt, 0, 0); c.drawImage(this.ust, 0, 0);
      return t.toDataURL('image/jpeg', 0.9);
    }
  });

  customElements.define('afi-gosterge', class extends HTMLElement {
    static observedAttributes = ['deger', 'enaz', 'encok', 'birim'];
    connectedCallback() { if (!this.shadowRoot) { this.attachShadow({ mode: 'open' }); this.setAttribute('role', 'meter'); } this.ciz(); }
    attributeChangedCallback() { if (this.shadowRoot) this.ciz(); }
    get value() { return Number(this.getAttribute('deger')) || 0; }
    set value(v) { this.setAttribute('deger', Number(v) || 0); }
    ciz() {
      const en = Number(this.getAttribute('enaz')) || 0, cok = Number(this.getAttribute('encok') ?? 100), v = this.value;
      const o = Math.max(0, Math.min(1, (v - en) / (cok - en || 1))), r = 42, cevre = Math.PI * r;
      const yazi = Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
      this.setAttribute('aria-valuenow', v); this.setAttribute('aria-valuemin', en); this.setAttribute('aria-valuemax', cok);
      this.shadowRoot.innerHTML = `<style>:host{display:block;text-align:center}:host([hidden]){display:none}svg{width:100%;max-height:100%;display:block}text{font:700 21px "Segoe UI",system-ui,sans-serif;fill:currentColor}.b{font-size:8.5px;font-weight:600;opacity:.65}</style>
        <svg viewBox="0 0 100 62" aria-hidden="true"><path d="M8 52a42 42 0 0 1 84 0" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="11" stroke-linecap="round"/>
        <path d="M8 52a42 42 0 0 1 84 0" fill="none" stroke="var(--ana,#3048F0)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(o * cevre).toFixed(1)} 200" ${o <= 0 ? 'opacity="0"' : ''}/>
        <text x="50" y="50" text-anchor="middle">${kacis(yazi)}</text><text class="b" x="50" y="60" text-anchor="middle">${kacis(this.getAttribute('birim') || '')}</text></svg>`;
    }
  });

  customElements.define('afi-grafik', class extends HTMLElement {
    static observedAttributes = ['enaz', 'encok', 'adet'];
    connectedCallback() {
      if (this.shadowRoot) return;
      this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;position:relative;min-height:80px}:host([hidden]){display:none}canvas{position:absolute;inset:0;width:100%;height:100%}</style><canvas></canvas>';
      this.t = this.shadowRoot.querySelector('canvas');
      this.d ||= tasarimda() ? [30, 42, 38, 55, 61, 48, 70, 66, 82, 74] : [];
      new ResizeObserver(() => this.ciz()).observe(this);
      this.ciz();
    }
    attributeChangedCallback() { if (this.t) this.ciz(); }
    get value() { return this.d?.at(-1) ?? 0; }
    set value(v) { this.ekle(v); }
    ekle(v) {
      const n = Number(v);
      if (!Number.isFinite(n)) return;
      (this.d ||= []).push(n);
      const adet = Number(this.getAttribute('adet')) || 100;
      if (this.d.length > adet) this.d.splice(0, this.d.length - adet);
      if (!this.bekliyor) { this.bekliyor = true; requestAnimationFrame(() => { this.bekliyor = false; this.ciz(); }); }
    }
    temizle() { this.d = []; this.ciz(); }
    ciz() {
      if (!this.t) return;
      const o = Math.min(2, window.devicePixelRatio || 1), w = this.clientWidth, h = this.clientHeight;
      if (!w || !h) return;
      this.t.width = w * o; this.t.height = h * o;
      const c = this.t.getContext('2d'), s = getComputedStyle(this), d = this.d;
      c.scale(o, o);
      const oku = (ad, yedek) => { const a = this.getAttribute(ad); return a === null || a === '' ? yedek : Number(a); };
      let en = oku('enaz', Math.min(...d, 0)), cok = oku('encok', Math.max(...d, en + 1));
      if (cok <= en) cok = en + 1;
      const sol = 40, alt = h - 12, ust = 10, y = (v) => alt - ((Math.max(en, Math.min(cok, v)) - en) / (cok - en)) * (alt - ust);
      c.font = '11px "Segoe UI",system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
      for (const v of [en, (en + cok) / 2, cok]) {
        c.globalAlpha = 0.18; c.strokeStyle = s.color; c.lineWidth = 1; c.beginPath(); c.moveTo(sol, y(v)); c.lineTo(w - 6, y(v)); c.stroke();
        c.globalAlpha = 0.75; c.fillStyle = s.color; c.fillText(String(Math.round(v * 10) / 10).replace('.', ','), sol - 6, y(v));
      }
      c.globalAlpha = 1;
      if (d.length < 1) return;
      const adet = Math.max(Number(this.getAttribute('adet')) || 100, 2), x = (i) => sol + ((i + (adet - d.length)) / (adet - 1)) * (w - sol - 10);
      const xs = tasarimda() ? (i) => sol + (i / (d.length - 1)) * (w - sol - 10) : x;
      c.strokeStyle = s.getPropertyValue('--ana').trim() || '#3048F0'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath();
      d.forEach((v, i) => (i ? c.lineTo(xs(i), y(v)) : c.moveTo(xs(i), y(v)))); c.stroke();
      c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(xs(d.length - 1), y(d.at(-1)), 4, 0, 7); c.fill();
    }
  });

  const KART_ADI = { uno: 'Arduino Uno', mega: 'Arduino Mega', leonardo: 'Arduino Leonardo', esp32: 'ESP32', esp8266: 'ESP8266', sanal: 'Sanal kart' };
  customElements.define('afi-kart', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      this.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{display:inline-block;font:15px/1.4 "Segoe UI",system-ui,sans-serif}:host([hidden]){display:none}
        button{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 18px;border:0;border-radius:var(--kose,10px);background:var(--ana,#3048F0);color:var(--ana-yazi,#fff);font:600 15px/1.2 inherit;font-family:inherit;cursor:pointer}
        button:focus-visible{outline:3px solid var(--vurgu,#FFC53D);outline-offset:2px}button:disabled{opacity:.6;cursor:default}
        i{width:10px;height:10px;border-radius:50%;background:currentColor;opacity:.45}.b i{background:#12B886;opacity:1;box-shadow:0 0 0 3px rgba(18,184,134,.3)}
        p{margin:6px 0 0;max-width:42ch;font-size:13.5px}p:empty{display:none}</style><button type="button"><i></i><span></span></button><p role="status"></p>`;
      const d = this.shadowRoot.querySelector('button');
      d.onclick = async () => {
        this.yaz('');
        try { if (afi.kart.bagli) await afi.kart.kes(); else await afi.kart.baglan(this.getAttribute('yol') || 'usb', { adres: this.getAttribute('adres') }); }
        catch (h) { if (h.kod !== 'vazgecildi') this.yaz(h.message); }
      };
      this.goster();
      if (!tasarimda()) ic.kayit(afi.kart.dinle('durum', () => this.goster()));
    }
    yaz(m) { this.shadowRoot.querySelector('p').textContent = m; }
    goster() {
      const d = this.shadowRoot.querySelector('button'), s = tasarimda() ? 'kapali' : afi.kart.durum;
      d.className = s === 'bagli' ? 'b' : '';
      d.disabled = s === 'baglaniyor';
      d.querySelector('span').textContent = s === 'bagli' ? `${KART_ADI[afi.kart.tur] || 'Kart'} bağlı` : s === 'baglaniyor' ? 'Bağlanıyor' : this.getAttribute('yazi') || 'Kartı bağla';
      if (s === 'bagli' && !afi.kart.yazilim) this.yaz('Kart bağlandı ama AFİ yazılımı yanıt vermiyor. Kendi programını kullanıyorsan mesajlaşabilirsin.');
    }
  });
}
