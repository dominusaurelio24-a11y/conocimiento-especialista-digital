/**
 * i18n.js — EN/ES dictionary + toggle for the Knowledge Specialist (DOM-18)
 *
 * The whole interface is bilingual: EN is the default, ES is one
 * click away. This module covers the static interface strings of
 * index.html (Q&A widget + knowledge base) and dashboard.html
 * (operator panel: documents, questions, metrics). Dynamic content
 * (answers, citations, document titles, question log) is rendered
 * by chat.js / dashboard.js from conocimiento.js in the active
 * language.
 *
 * Usage (browser):
 *   ConocimientoI18n.init();                 // detect + apply saved/detected lang
 *   ConocimientoI18n.toggleLang();           // switch es <-> en, persist, re-apply
 *   ConocimientoI18n.applyI18n(document, 'en');
 *
 * Elements use data-i18n="key" (textContent), data-i18n-placeholder
 * (placeholder attribute) and data-i18n-aria-label (aria-label).
 *
 * Pure core (translate, toggle) is DOM-free and unit-tested in
 * tests/i18n.test.js. No ES module syntax — classic script for
 * GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();          // Node / tests
  } else {
    root.ConocimientoI18n = factory();   // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  'use strict';

  var STORAGE_KEY = 'conocimiento-v1-lang';
  var DEFAULT_LANG = 'en';

  // ── Dictionary ───────────────────────────────────────────────
  // Every key exists in EN and ES. Values are interface labels
  // only — no prices, hours or business facts live here (those
  // come from catalog.js, never invented).

  var STRINGS = {
    'nav.qa':        { en: 'Ask a question', es: 'Preguntar' },
    'nav.base':      { en: 'Knowledge base', es: 'Base de conocimiento' },
    'nav.metrics':   { en: 'Metrics', es: 'Métricas' },
    'nav.dashboard': { en: 'Operator panel', es: 'Panel del operador' },
    'hero.title':     { en: 'Answers from your own knowledge base, always with the source',
                        es: 'Respuestas desde tu propia base de conocimiento, siempre con la fuente' },
    'hero.subtitle':  { en: 'The Knowledge Specialist answers the questions your customers repeat, using only your documents — and shows the exact source of every answer. If a question is not in the base, it says so honestly.',
                        es: 'El Especialista de Conocimiento responde las preguntas que tus clientes repiten, usando solo tus documentos — y muestra la fuente exacta de cada respuesta. Si una pregunta no está en la base, lo dice con honestidad.' },
    'hero.demoNote':  { en: 'Demo — fictional businesses, demo prices, no real payment, no real WhatsApp.',
                        es: 'Demo — negocios ficticios, precios de demo, sin pagos reales, sin WhatsApp real.' },
    'sections.qa':       { en: 'Ask a question', es: 'Haz una pregunta' },
    'sections.examples': { en: 'Example questions', es: 'Preguntas de ejemplo' },
    'sections.base':     { en: 'Knowledge base — documents', es: 'Base de conocimiento — documentos' },
    'sections.metrics':  { en: 'Metrics', es: 'Métricas' },
    'sections.log':      { en: 'Question log', es: 'Registro de preguntas' },
    'sections.unanswered': { en: 'Questions with no answer yet', es: 'Preguntas sin respuesta aún' },
    'sections.business2': { en: 'Second business (same engine, different data)', es: 'Segundo negocio (mismo motor, otros datos)' },
    'footer.text':    { en: 'Clínica Dental Sonrisa Miami is a fictional business created for this demo. Fictional address and phone. The Specialist answers only from the documents in the base, with citations.',
                        es: 'Clínica Dental Sonrisa Miami es un negocio ficticio creado para esta demo. Dirección y teléfono ficticios. El Especialista responde solo desde los documentos de la base, con citas.' },
    'qa.askBtn':     { en: 'Ask', es: 'Preguntar' },
    'qa.placeholder': { en: 'Ask about hours, prices, insurance, appointments…', es: 'Pregunta por horarios, precios, seguros, citas…' },
    'qa.source':     { en: 'Source', es: 'Fuente' },
    'qa.viewSource': { en: 'View source', es: 'Ver fuente' },
    'qa.notFound':   { en: 'Not in the knowledge base', es: 'No está en la base de conocimiento' },
    'qa.viaRules':   { en: 'Answered by the retrieval engine (rules)', es: 'Respondido por el motor de recuperación (reglas)' },
    'qa.viaGemini':  { en: 'Answered with live AI (Gemini), from the retrieved source', es: 'Respondido con IA en vivo (Gemini), desde la fuente recuperada' },
    'qa.reset':      { en: 'Reset demo data', es: 'Restablecer datos demo' },
    'dashboard.title': { en: 'Today: documents, questions and coverage',
                         es: 'Hoy: documentos, preguntas y cobertura' },
    'dashboard.demoNote': { en: 'Demo — fictional data for today; questions are answered only from the documents in the base.',
                            es: 'Demo — datos ficticios de hoy; las preguntas se responden solo desde los documentos de la base.' },
    'dashboard.reset': { en: 'Reset demo data', es: 'Restablecer datos demo' },
    'dashboard.addDoc': { en: 'Add document', es: 'Añadir documento' },
    'dashboard.removeDoc': { en: 'Remove', es: 'Eliminar' },
    'lang.toggle':    { en: 'Español', es: 'English' },
    'metrics.total':     { en: 'Questions', es: 'Preguntas' },
    'metrics.answered':  { en: 'Answered with source', es: 'Respondidas con fuente' },
    'metrics.notFound':  { en: 'Not found', es: 'Sin respuesta' },
    'metrics.coverage':  { en: 'Coverage (%)', es: 'Cobertura (%)' },
    'metrics.documents': { en: 'Documents', es: 'Documentos' },
    'metrics.sections':  { en: 'Sections', es: 'Secciones' },
  };

  // ── Core (DOM-free) ──────────────────────────────────────────

  function normalizeLang(lang) {
    return lang === 'es' ? 'es' : 'en';
  }

  function translate(key, lang) {
    var entry = STRINGS[key];
    if (!entry) return '';
    return entry[normalizeLang(lang)] || entry.en || '';
  }

  function toggleLang(lang) {
    return normalizeLang(lang) === 'es' ? 'en' : 'es';
  }

  function detectLang(navigatorLang) {
    var nav = (navigatorLang || '').toLowerCase();
    return nav.indexOf('es') === 0 ? 'es' : 'en';
  }

  function getSavedLang(storage) {
    try {
      var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (!store) return null;
      var saved = store.getItem(STORAGE_KEY);
      return saved === 'es' || saved === 'en' ? saved : null;
    } catch (e) { return null; }
  }

  function saveLang(lang, storage) {
    try {
      var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (store) store.setItem(STORAGE_KEY, normalizeLang(lang));
    } catch (e) { /* demo storage is best-effort */ }
  }

  // ── DOM ──────────────────────────────────────────────────────

  function applyI18n(root, lang) {
    if (typeof document === 'undefined' || !root || !root.querySelectorAll) return 0;
    var l = normalizeLang(lang);
    var updated = 0;
    var els = root.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      var text = translate(key, l);
      if (text) { els[i].textContent = text; updated++; }
    }
    var ph = root.querySelectorAll('[data-i18n-placeholder]');
    for (var j = 0; j < ph.length; j++) {
      var ptext = translate(ph[j].getAttribute('data-i18n-placeholder'), l);
      if (ptext) { ph[j].setAttribute('placeholder', ptext); updated++; }
    }
    var al = root.querySelectorAll('[data-i18n-aria-label]');
    for (var k = 0; k < al.length; k++) {
      var atext = translate(al[k].getAttribute('data-i18n-aria-label'), l);
      if (atext) { al[k].setAttribute('aria-label', atext); updated++; }
    }
    if (root === document || (root && root.documentElement)) {
      var html = root.documentElement || (typeof document !== 'undefined' ? document.documentElement : null);
      if (html) html.setAttribute('lang', l);
    }
    return updated;
  }

  function init(root) {
    var doc = root || (typeof document !== 'undefined' ? document : null);
    if (!doc) return DEFAULT_LANG;
    var navLang = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language : '';
    var lang = getSavedLang() || detectLang(navLang);
    applyI18n(doc, lang);
    return lang;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_LANG: DEFAULT_LANG,
    STRINGS: STRINGS,
    normalizeLang: normalizeLang,
    translate: translate,
    toggleLang: toggleLang,
    detectLang: detectLang,
    getSavedLang: getSavedLang,
    saveLang: saveLang,
    applyI18n: applyI18n,
    init: init,
  };
}));
