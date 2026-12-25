// CodeMirror 6 üzerine kod düzenleyici: Türkçe hata denetimi, afi önerileri, satır parlatma.
import { EditorState, Compartment, StateEffect, StateField } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, Decoration, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { syntaxHighlighting, HighlightStyle, bracketMatching, indentOnInput, foldGutter, indentUnit } from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, snippetCompletion } from '@codemirror/autocomplete';
import { linter, lintGutter } from '@codemirror/lint';
import { search, searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { tags as t } from '@lezer/highlight';
import { denetle } from '../blok/sozdizimi.js';
import { AFI } from './afi-yardim.js';

const gorunum = EditorView.theme({
  '&': { height: '100%', backgroundColor: '#17163A', color: '#E9EBF8', fontSize: '14px' },
  '.cm-content': { fontFamily: 'var(--mono)', caretColor: '#FFC53D', padding: '10px 0' }, '.cm-scroller': { lineHeight: '1.55', fontFamily: 'var(--mono)' },
  '.cm-cursor': { borderLeftColor: '#FFC53D', borderLeftWidth: '2px' }, '&.cm-focused': { outline: 'none' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: '#3B3A7A !important' },
  '.cm-gutters': { backgroundColor: '#17163A', color: '#8D8FB8', border: 'none' }, '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,.045)' }, '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#E9EBF8' },
  '.cm-parla': { backgroundColor: 'rgba(255,197,61,.2)', boxShadow: 'inset 3px 0 0 #FFC53D' }, '.cm-foldGutter': { width: '12px' }, '.cm-placeholder': { color: '#8D8FB8' },
  '.cm-tooltip': { backgroundColor: '#28275A', color: '#E9EBF8', border: '1px solid #4A498A', borderRadius: '8px' }, '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#3048F0', color: '#fff' }, '.cm-tooltip-autocomplete ul': { fontFamily: 'var(--mono)', maxHeight: '15em' }, '.cm-completionInfo': { fontFamily: 'var(--text)', maxWidth: '260px', padding: '8px 10px' }, '.cm-completionDetail': { color: '#B9BBE0', fontStyle: 'normal' },
  '.cm-diagnostic': { fontFamily: 'var(--text)', padding: '7px 10px', borderLeft: '4px solid #E5484D' }, '.cm-panels': { backgroundColor: '#1E1D47', color: '#E9EBF8' }, '.cm-textfield, .cm-button': { backgroundColor: '#28275A', color: '#E9EBF8', backgroundImage: 'none', border: '1px solid #4A498A' }, '.cm-matchingBracket': { backgroundColor: 'rgba(255,197,61,.28) !important', outline: 'none' }, '.cm-searchMatch': { backgroundColor: 'rgba(255,197,61,.3)' },
}, { dark: true });
const renkler = syntaxHighlighting(HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.operatorKeyword], color: '#A9B5FF', fontWeight: '600' }, { tag: [t.string, t.special(t.string), t.attributeValue], color: '#8FE3B4' }, { tag: [t.number, t.bool, t.null, t.unit], color: '#FFC53D' },
  { tag: [t.comment, t.meta], color: '#8D8FB8', fontStyle: 'italic' }, { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#7FD3F7' }, { tag: [t.propertyName, t.attributeName], color: '#C9CBF5' }, { tag: [t.tagName, t.className, t.typeName], color: '#FF9DB0' }, { tag: [t.angleBracket, t.punctuation, t.bracket], color: '#B9BBE0' }, { tag: t.definition(t.variableName), color: '#fff' }, { tag: [t.color, t.atom], color: '#FFB37A' }, { tag: t.invalid, color: '#FF8A8A' },
]));
const cumleler = { // CodeMirror'ın kendi metinleri
  Find: 'Bul', Replace: 'Değiştir', next: 'sonraki', previous: 'önceki', all: 'hepsi', 'match case': 'büyük-küçük harf', 'by word': 'tam sözcük', regexp: 'düzenli ifade', replace: 'değiştir', 'replace all': 'hepsini değiştir', close: 'kapat', Completions: 'Öneriler', Diagnostics: 'Sorunlar', 'No diagnostics': 'Sorun yok',
};

const parlaKur = StateEffect.define();
const parlaAlan = StateField.define({
  create: () => Decoration.none,
  update(d, tr) { d = d.map(tr.changes); for (const e of tr.effects) if (e.is(parlaKur)) { const [a, b] = e.value || [0, 0], l = []; if (b >= a && a > 0) for (let i = a; i <= Math.min(b, tr.state.doc.lines); i++) l.push(Decoration.line({ class: 'cm-parla' }).range(tr.state.doc.line(i).from)); d = Decoration.set(l); } return d; },
  provide: (f) => EditorView.decorations.from(f),
});

const dilBul = (dil) => (dil === 'html' ? html() : dil === 'css' ? css() : dil === 'json' ? json() : dil === 'js' || dil === 'deger' ? javascript() : []);

export class KodDuzenleyici {
  /** @param secenek { dil: 'js'|'deger'|'html'|'css'|'json'|'metin', salt, degisti(metin), adlar() => [{ad, tur}], tek, ipucu, imlec(satir) } */
  constructor(kap, { metin = '', dil = 'js', salt = false, degisti = null, adlar = () => [], numara = true, ipucu = '', imlec = null, odak = false } = {}) {
    this.dilBolum = new Compartment(); this.saltBolum = new Compartment(); this.dil = dil; this.adlar = adlar;
    const oneri = (c) => {
      const k = c.matchBefore(/[\w$.]*/);
      if (!k || (k.from === k.to && !c.explicit)) return null;
      return { from: k.from, validFor: /^[\w$.]*$/, options: [
        ...AFI.map(([ad, p, aciklama]) => ({ label: ad, detail: p, info: aciklama, type: 'function', boost: 1, apply: p.startsWith('(') ? (v, _c, a, b) => { const bos = p === '()'; const yaz = ad + (bos ? '()' : p.includes('"') || /^\(\d/.test(p) ? p.replace('işlev', '() => { }') : '()'); v.dispatch({ changes: { from: a, to: b, insert: yaz }, selection: { anchor: a + (bos ? yaz.length : yaz.length - 1) } }); } : ad })),
        ...this.adlar().map((x) => ({ label: x.ad, detail: x.tur, type: x.tur === 'değişken' ? 'variable' : x.tur === 'işlev' ? 'function' : 'property', boost: 3 })),
        snippetCompletion('if (${koşul}) {\n\t${}\n}', { label: 'if', detail: 'eğer', type: 'keyword' }), snippetCompletion('for (let i = 0; i < ${10}; i++) {\n\t${}\n}', { label: 'for', detail: 'tekrarla', type: 'keyword' }), snippetCompletion('function ${ad}(${}) {\n\t${}\n}', { label: 'function', detail: 'işlev', type: 'keyword' }),
      ] };
    };
    const uzanti = [
      numara ? [lineNumbers(), foldGutter(), highlightActiveLineGutter()] : [], history(), drawSelection(), indentOnInput(), bracketMatching(), closeBrackets(), highlightActiveLine(), highlightSelectionMatches(), search({ top: true }), indentUnit.of('  '), EditorState.tabSize.of(2), EditorState.phrases.of(cumleler), EditorView.lineWrapping,
      this.dilBolum.of(dilBul(dil)), javascriptLanguage.data.of({ autocomplete: oneri }), autocompletion({ icons: false }), gorunum, renkler, parlaAlan, ipucu ? placeholder(ipucu) : [],
      linter((v) => { if (this.salt || !['js', 'deger'].includes(this.dil)) return []; const m = v.state.doc.toString(), h = m.trim() ? denetle(m, this.dil === 'deger' ? 'deger' : 'deyim') : null; if (!h) return []; const p = Math.min(h.konum, v.state.doc.length); return [{ from: Math.max(0, p - 1), to: Math.max(p, 0), severity: 'error', message: h.mesaj }]; }, { delay: 450 }), numara ? lintGutter() : [],
      this.saltBolum.of([EditorState.readOnly.of(salt), EditorView.editable.of(!salt)]), keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
      EditorView.updateListener.of((u) => { if (u.docChanged && !this.sessiz) degisti?.(u.state.doc.toString()); if (u.selectionSet && !this.sessiz) imlec?.(u.state.doc.lineAt(u.state.selection.main.head).number); }), EditorView.contentAttributes.of({ 'aria-label': 'Kod düzenleyici', spellcheck: 'false', tabindex: '0' }),
    ];
    this.salt = salt; this.uzanti = uzanti;
    this.v = new EditorView({ parent: kap, state: EditorState.create({ doc: metin, extensions: uzanti }) });
    if (odak) requestAnimationFrame(() => { this.v.focus(); this.v.dispatch({ selection: { anchor: 0, head: this.v.state.doc.length } }); });
  }
  get metin() { return this.v.state.doc.toString(); }
  /** Yeni dosya: geri alma geçmişi temiz başlar. */
  ac(metin, dil, salt) { this.sessiz = true; this.dil = dil; this.salt = salt; this.v.setState(EditorState.create({ doc: metin, extensions: this.uzanti })); this.v.dispatch({ effects: [this.dilBolum.reconfigure(dilBul(dil)), this.saltBolum.reconfigure([EditorState.readOnly.of(salt), EditorView.editable.of(!salt)])] }); this.sessiz = false; }
  /** Aynı dosyanın yeni içeriği: kaydırma yeri korunur. */
  guncelle(metin) { if (metin === this.metin) return; this.sessiz = true; const y = this.v.scrollDOM.scrollTop; this.v.dispatch({ changes: { from: 0, to: this.v.state.doc.length, insert: metin } }); this.v.scrollDOM.scrollTop = y; this.sessiz = false; }
  parlat(ilk, son = ilk, kaydir = true) { const d = this.v.state.doc; const ef = [parlaKur.of(ilk ? [ilk, son] : null)]; if (ilk && kaydir) ef.push(EditorView.scrollIntoView(d.line(Math.min(ilk, d.lines)).from, { y: 'center' })); this.v.dispatch({ effects: ef }); }
  satiraGit(satir) { const d = this.v.state.doc, l = d.line(Math.max(1, Math.min(satir, d.lines))); this.v.dispatch({ selection: { anchor: l.from }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) }); this.v.focus(); }
  ekle(metin) { const s = this.v.state.selection.main; this.v.dispatch({ changes: { from: s.from, to: s.to, insert: metin }, selection: { anchor: s.from + metin.length } }); this.v.focus(); }
  kapat() { this.v.destroy(); }
}
