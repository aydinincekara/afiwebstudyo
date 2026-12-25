// Blok çalışma alanı: tema, araç kutusu, sağ tık menüsü, elle koda çevirme, çalışan bloğu parlatma.
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as Tr from 'blockly/msg/tr';
import { MESAJLAR } from './mesajlar.js';
import { alanlariKaydet } from './alanlar.js';
import { butunTanimlar, aracKutusu, dolu, KATEGORILER } from './cevir.js';
import { BLOKLAR, RENKLER } from './tanimlar.js';
import { blokAra } from './arama.js';
import { Uretici } from './uretici.js';
import { sozdizimi } from './sozdizimi.js';
import { kimlik } from '../tasarim/ad.js';

export { Blockly };
let kuruldu = false;
let sonTiklanan = null; // silik değerin üstüne sağ tıklanınca menü üst bloğun olur; hangi yuvanın istendiği buradan bilinir

const koyu = (h, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
const acik = (h, k) => `#${[1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('')}`;

function temaYap() {
  const blockStyles = {}, categoryStyles = {};
  for (const [ad, r] of Object.entries(RENKLER)) {
    const s = { colourPrimary: r, colourSecondary: acik(r, 0.22), colourTertiary: ad === 'kod' ? '#6462A8' : koyu(r, 0.72) };
    blockStyles[ad] = s; blockStyles[`${ad}_sapka`] = { ...s, hat: 'cap' };
    categoryStyles[ad] = { colour: r };
  }
  // Blockly'nin hazır blokları da aynı renkleri kullansın
  Object.assign(blockStyles, { logic_blocks: blockStyles.kontrol, loop_blocks: blockStyles.kontrol, list_blocks: blockStyles.deger, text_blocks: blockStyles.deger, math_blocks: blockStyles.deger, procedure_blocks: blockStyles.degisken, variable_blocks: blockStyles.degisken });
  return Blockly.Theme.defineTheme('afi', { name: 'afi', base: 'zelos', blockStyles, categoryStyles, fontStyle: { family: '"Segoe UI", system-ui, "Noto Sans", sans-serif', weight: '600', size: 11 },
    componentStyles: { workspaceBackgroundColour: '#F5F6FB', toolboxBackgroundColour: '#FFFFFF', toolboxForegroundColour: '#1B1A3D', flyoutBackgroundColour: '#E9ECF8', flyoutForegroundColour: '#3A3960', flyoutOpacity: 1, scrollbarColour: '#B9BDD6', scrollbarOpacity: 0.7, insertionMarkerColour: '#1B1A3D', insertionMarkerOpacity: 0.25, selectedGlowColour: '#FFC53D' } });
}

function kur(ortam, pencereler) {
  if (kuruldu) return;
  kuruldu = true;
  Blockly.setLocale(Tr);
  Object.assign(Blockly.Msg, MESAJLAR);
  alanlariKaydet(Blockly, ortam);
  Blockly.common.defineBlocksWithJsonArray(butunTanimlar());
  Blockly.dialog.setPrompt((mesaj, ilk, geri) => pencereler.sor(mesaj, { ilk }).then((v) => geri(v || null)));
  Blockly.dialog.setConfirm((mesaj, geri) => pencereler.onayla('Emin misin?', mesaj, 'Evet').then(geri));
  Blockly.dialog.setAlert((mesaj, geri) => { pencereler.bildir(mesaj, 'uyari'); geri?.(); });

  /* Değer alanı seçilen bileşene göre tür değiştirir: kaydırıcı sayı, onay kutusu doğru-yanlış verir. */
  const asil = Blockly.Blocks.sayfa_deger.init;
  Blockly.Blocks.sayfa_deger.init = function () {
    asil.call(this);
    const tip = (ad) => ({ sayi: 'Number', mantik: 'Boolean', yazi: 'String', renk: ['Renk', 'String'] })[ortam.bilesenTuru(ad)?.deger] ?? null;
    const f = this.getField('B');
    f.setValidator((v) => { this.setOutput(true, tip(v)); return v; });
    this.setOutput(true, tip(f.getValue()));
  };

  /* İki bileşen seçilen blokta ikincisi birinciden farklı başlasın. */
  const degiyor = Blockly.Blocks.sahne_degiyor.init;
  Blockly.Blocks.sahne_degiyor.init = function () { degiyor.call(this); const l = ortam.bilesenler('sahnede'); if (l.length > 1) this.getField('B').setValue(l[1]); };
  Object.assign(Blockly.FlyoutButton, { TEXT_MARGIN_X: 14, TEXT_MARGIN_Y: 8 });

  /* Zelos görünümü, tek farkla: açılır listeyle başlayan blokların solunda boşluk kalmaz. */
  const Z = Blockly.zelos;
  class Bilgi extends Z.RenderInfo { adjustXPosition_() { /* alanlar çentiğin altına sığıyor, kaydırmaya gerek yok */ } }
  Blockly.blockRendering.register('afi', class extends Z.Renderer { makeRenderInfo_(blok) { return new Bilgi(this, blok); } });

  const R = Blockly.ContextMenuRegistry.registry, T = Blockly.ContextMenuRegistry.ScopeType || {};
  for (const id of ['blockInline', 'blockHelp', 'collapseWorkspace', 'expandWorkspace']) if (R.getItem(id)) R.unregister(id);
  const ekle = (id, metin, olur, is, agirlik) => R.register({ id, scopeType: T.BLOCK, displayText: metin, weight: agirlik, preconditionFn: (s) => (s.block && !s.block.isInFlyout && olur(s.block) ? 'enabled' : 'hidden'), callback: (s) => is(s.block) });
  ekle('afiKodaCevir', 'Bu bloğu koda çevir', (b) => !BLOKLAR[b.type]?.kok && BLOKLAR[b.type] && !b.type.startsWith('kod_') && !b.isShadow(), (b) => kodaCevir(b, ortam), 0.1);
  const golge = (b) => { const g = sonTiklanan; if (!g || g.disposed || !g.isShadow() || !g.outputConnection) return null; for (let p = g; p; p = p.getParent()) if (p === b) return g; return null; };
  ekle('afiElleYaz', 'Bu yuvaya elle kod yaz', (b) => !!golge(b), (ust) => {
    const b = golge(ust), c = b.outputConnection.targetConnection, ws = b.workspace, kod = b.type === 'metin' ? JSON.stringify(b.getFieldValue('TEXT')) : String(b.getFieldValue('NUM') ?? b.getFieldValue('TEXT') ?? b.getFieldValue('C') ?? 0);
    Blockly.Events.setGroup(true);
    const y = Blockly.serialization.blocks.append({ type: 'kod_deger', fields: { K: b.type === 'renk' ? JSON.stringify(kod) : kod } }, ws, { recordUndo: true });
    c.connect(y.outputConnection); Blockly.Events.setGroup(false);
    y.getField('K').showEditor();
  }, 0.1);
}

/** Bloğu, ürettiği JavaScript'i taşıyan bir kod bloğuyla değiştirir. Geri al ile eski hâline döner. */
function kodaCevir(b, ortam) {
  const ws = b.workspace, durum = Blockly.serialization.workspaces.save(ws);
  const p = new Uretici(BLOKLAR, { bilesenler: ortam.bilesenHaritasi(), sozdizimi }).parca(durum, b.id, false);
  if (!p) return;
  Blockly.Events.setGroup(true);
  try {
    const yeni = Blockly.serialization.blocks.append({ type: p.deger ? 'kod_deger' : 'kod_js', fields: { K: p.kod } }, ws, { recordUndo: true });
    if (p.deger) { const c = b.outputConnection?.targetConnection; if (c) { b.unplug(false); c.connect(yeni.outputConnection); } else yeni.moveBy(...yerFarki(b, yeni)); }
    else {
      const ust = b.previousConnection?.targetConnection, altB = b.getNextBlock();
      if (!ust) yeni.moveBy(...yerFarki(b, yeni));
      if (altB) altB.previousConnection.disconnect();
      if (ust) { b.previousConnection.disconnect(); ust.connect(yeni.previousConnection); }
      if (altB) yeni.nextConnection.connect(altB.previousConnection);
    }
    b.dispose(false);
    Blockly.common.setSelected(yeni);
  } finally { Blockly.Events.setGroup(false); }
}
const yerFarki = (a, b) => { const p = a.getRelativeToSurfaceXY(), q = b.getRelativeToSurfaceXY(); return [p.x - q.x, p.y - q.y]; };

export class BlokDuzenleyici {
  /** @param ortam alanlar.js'teki ortam + bilesenTuru(ad), bilesenHaritasi() @param olaylar { degisti(json), secildi(id) } */
  constructor(kap, ortam, olaylar, pencereler, medya) {
    kur(ortam, pencereler);
    this.ortam = ortam; this.olaylar = olaylar; this.temel = false; this.yukleniyor = false;
    this.ws = Blockly.inject(kap, {
      renderer: 'afi', theme: temaYap(), media: medya, toolbox: aracKutusu(false), trashcan: true, sounds: false, comments: true, collapse: true, disable: true,
      grid: { spacing: 28, length: 2, colour: '#D3D7EA', snap: false }, zoom: { controls: true, wheel: true, startScale: 0.8, maxScale: 1.6, minScale: 0.35, scaleSpeed: 1.15 }, move: { scrollbars: true, drag: true, wheel: true },
    });
    this.ws.registerToolboxCategoryCallback('DEGISKEN', (ws) => this.#degiskenler(ws));
    this.ws.registerButtonCallback('yeniDegisken', () => Blockly.Variables.createVariableButtonHandler(this.ws, () => this.#bolumAc('DEGISKEN')));
    this.ws.addChangeListener((o) => this.#olay(o));
    this.#renklendir();
    kap.addEventListener('pointerdown', (o) => { const g = o.target.closest?.('[data-id]'); if (g || o.target.closest?.('.blocklySvg')) sonTiklanan = g ? this.ws.getBlockById(g.dataset.id) : null; }, true);
  }
  /** Pencere açılınca araç kutusu kapanır; iş bitince aynı bölüm yeni içeriğiyle geri açılır. */
  #bolumAc(icerik) { const k = this.ws.getToolbox(), o = k?.getToolboxItems().find((i) => i.getContents?.() === icerik); if (o) { k.clearSelection(); k.setSelectedItem(o); } }
  /** Araç kutusundaki her bölümün yanında kendi renginde küçük bir blok durur. */
  #renklendir() { const l = KATEGORILER.filter(Boolean); (this.ws.getToolbox()?.getToolboxItems() || []).filter((i) => i.isSelectable?.() && i !== this.#aramaBolumu()).forEach((i, n) => { if (l[n]) i.getDiv().style.setProperty('--renk', RENKLER[l[n][1]]); }); }

  #degiskenler(ws) {
    const l = [{ kind: 'button', text: 'Yeni değişken', callbackkey: 'yeniDegisken' }], v = ws.getVariableMap().getAllVariables().filter((x) => !x.getType?.());
    if (!v.length) return [...l, { kind: 'label', text: 'Değişken, bir değeri aklında tutan kutudur: puan, ad, son poz…' }];
    const son = v.at(-1), alan = { V: { id: son.getId(), name: son.getName(), type: '' } }, al = (tip, ek = {}) => ({ ...dolu(tip), fields: alan, ...ek });
    return [...l, al('deg_ayarla'), al('deg_artir'),
      { kind: 'label', text: 'Değeri elle yazılan kodla' }, al('deg_ayarla', { inputs: { X: { block: { type: 'kod_deger', fields: { K: `${kimlik(son.getName(), 'x')} * 2` } } } } }),
      { kind: 'label', text: 'Değerleri' }, ...v.sort((a, b) => a.getName().localeCompare(b.getName(), 'tr')).map((x) => ({ kind: 'block', type: 'deg_al', fields: { V: { id: x.getId(), name: x.getName(), type: '' } } }))];
  }

  #olay(o) {
    if (this.yukleniyor) return;
    if (o.type === Blockly.Events.SELECTED) { this.olaylar.secildi?.(o.newElementId || null); return; }
    if (o.isUiEvent || o.type === Blockly.Events.FINISHED_LOADING) return;
    this.olaylar.degisti?.();
  }

  /** Blockly boş çalışma alanını {} olarak verir; projede blok listesi hep bulunmalıdır. */
  kaydet() { return { blocks: { languageVersion: 0, blocks: [] }, variables: [], ...Blockly.serialization.workspaces.save(this.ws) }; }
  yukle(durum) {
    this.yukleniyor = true;
    try {
      this.ws.clear();
      const d = structuredClone(durum || {});
      const bozuk = [];
      const temizle = (b) => { if (!b) return b; if (!Blockly.Blocks[b.type]) { bozuk.push(b.type); return temizle(b.next?.block); } for (const [k, i] of Object.entries(b.inputs || {})) { if (i.block) i.block = temizle(i.block); if (i.shadow && !Blockly.Blocks[i.shadow.type]) delete i.shadow; if (!i.block && !i.shadow) delete b.inputs[k]; else if (!i.block) delete i.block; } if (b.next) { b.next.block = temizle(b.next.block); if (!b.next.block) delete b.next; } return b; };
      if (d.blocks) d.blocks.blocks = (d.blocks.blocks || []).map(temizle).filter(Boolean);
      Blockly.serialization.workspaces.load(d, this.ws, { recordUndo: false });
      this.ws.clearUndo();
      return bozuk;
    } finally { setTimeout(() => { this.yukleniyor = false; }, 0); }
  }

  #aramaBolumu() { return this.ws.getToolbox()?.getToolboxItemById('arama') || null; }
  #degiskenListesi() { return this.ws.getVariableMap().getAllVariables().filter((x) => !x.getType?.()).map((x) => ({ id: x.getId(), name: x.getName(), type: '' })); }
  /** Yazılan söze uyan blokları araç kutusunun yanında listeler. Boş söz listeyi kapatır. @returns bulunan blokların tanımları */
  ara(soz) {
    const k = this.ws.getToolbox(), b = this.#aramaBolumu(); if (!b) return [];
    if (!soz.trim()) { if (k.getSelectedItem() === b) k.clearSelection(); return []; }
    const l = blokAra(soz, { bilesenler: this.ortam.bilesenler, degiskenler: this.#degiskenListesi() });
    b.updateFlyoutContents(l.length ? l : [{ kind: 'label', text: `“${soz.trim().slice(0, 24)}” için blok bulunamadı.` }, { kind: 'label', text: 'Daha kısa ya da başka bir söz dene.' }]);
    if (k.getSelectedItem() === b) k.refreshSelection(); else k.setSelectedItem(b);
    return l;
  }
  get aramaAcik() { const b = this.#aramaBolumu(); return !!b && this.ws.getToolbox().getSelectedItem() === b; }
  /** Çalışma alanında seçili duran bloğun kimliği */
  get seciliId() { const b = Blockly.common.getSelected(); return b?.workspace === this.ws && b.nextConnection !== undefined ? b.id : null; }
  /** Aramada bulunan bloğu çalışma alanına koyar: altına blok takılabiliyorsa `hedef` bloğunun altına, yoksa boş bir yere. */
  bulunaniEkle({ kind, ...tanim }, hedef = null) {
    void kind; const ust = hedef && this.ws.getBlockById(hedef), t = BLOKLAR[tanim.type]; Blockly.Events.setGroup(true);
    try {
      const y = this.blokEkle(tanim); if (t.kok || t.deger || !ust?.nextConnection || ust.isShadow()) return y;
      const alt = ust.nextConnection.targetConnection; ust.nextConnection.connect(y.previousConnection); if (alt && !alt.targetConnection && y.nextConnection) y.nextConnection.connect(alt); this.goster(y.id); return y;
    } finally { Blockly.Events.setGroup(false); }
  }

  boyutla() { Blockly.svgResize(this.ws); }
  ortala() { if (this.ws.getAllBlocks(false).length) { this.ws.scrollCenter?.(); const m = this.ws.getMetrics(), r = this.ws.getBlocksBoundingBox(); if (r) this.ws.scroll(-r.left * this.ws.scale + 26, -r.top * this.ws.scale + 26); void m; } }
  takim(temel) { if (temel === this.temel) return; this.temel = temel; this.ws.updateToolbox(aracKutusu(temel)); this.#renklendir(); }
  geri() { this.ws.undo(false); }
  ileri() { this.ws.undo(true); }

  /** Bloğu ekranın ortasına getirip seçer. */
  goster(id) { const b = this.ws.getBlockById(id); if (!b) return false; let k = b; while (k.isShadow?.() && k.getParent()) k = k.getParent(); this.ws.getToolbox()?.clearSelection(); this.ws.centerOnBlock(k.id); Blockly.common.setSelected(k); return true; }
  parlat(id) { const b = this.ws.getBlockById(id), g = b?.getSvgRoot(); if (!g) return; g.classList.remove('afiParla'); void g.getBoundingClientRect(); g.classList.add('afiParla'); clearTimeout(b.afiZ); b.afiZ = setTimeout(() => g.classList.remove('afiParla'), 650); }
  /** Olay bloğunun okunur adı: "kollar yukarıda pozu yapılınca" */
  metni(id) { const b = this.ws.getBlockById(id); return b ? b.inputList.flatMap((i) => i.fieldRow).map((f) => f.getText()).join(' ').replace(/\s+/g, ' ').trim() : ''; }

  /** Sorunlu bloklara uyarı simgesi koyar. */
  uyarilar(sorunlar) {
    const m = new Map(sorunlar.map((s) => [s.id, s.mesaj]));
    this.yukleniyor = true;
    try { for (const b of this.ws.getAllBlocks(false)) { const s = m.get(b.id) || null; if ((b.afiUyari || null) !== s) { b.afiUyari = s; b.setWarningText(s, 'afi'); } } } finally { this.yukleniyor = false; }
  }
  /** Bileşen listesi değişince açık olan araç kutusu yenilensin. */
  yenile() { this.ws.getToolbox()?.refreshSelection?.(); for (const b of this.ws.getAllBlocks(false)) for (const i of b.inputList) for (const f of i.fieldRow) if (f.menuGenerator_) f.forceRerender(); }
  /** Çalışma alanının altına yeni bir blok koyar ve gösterir. */
  blokEkle(tanim) { const bos = !this.ws.getAllBlocks(false).length, r = this.ws.getBlocksBoundingBox(), b = Blockly.serialization.blocks.append({ ...tanim, x: 40, y: bos ? 40 : r.bottom + 40 }, this.ws, { recordUndo: true }); this.goster(b.id); return b; }
  /** Sayfa tasarımından: bir bileşenin olay bloğunu bulur ya da oluşturur. */
  olayBlogu(ad, olay) {
    const b = this.ws.getTopBlocks(false).find((x) => x.type === 'olay_bilesen' && x.getFieldValue('B') === ad && x.getFieldValue('O') === olay);
    if (!b) return this.blokEkle({ type: 'olay_bilesen', fields: { B: ad, O: olay } });
    this.goster(b.id);
    return b;
  }
}
