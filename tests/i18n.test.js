/**
 * tests/i18n.test.js — EN/ES dictionary (DOM-18)
 *
 * Every interface key exists in EN and ES. The toggle, detection
 * and storage helpers are DOM-free and tested here; applyI18n
 * needs a DOM and is exercised in the live QA.
 *
 * Run: node --test tests/i18n.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var i18n = require('../public/js/i18n.js');

test('translate returns the EN and ES strings', function () {
  assert.strictEqual(i18n.translate('nav.qa', 'en'), 'Ask a question');
  assert.strictEqual(i18n.translate('nav.qa', 'es'), 'Preguntar');
  assert.strictEqual(i18n.translate('qa.askBtn', 'en'), 'Ask');
  assert.strictEqual(i18n.translate('qa.askBtn', 'es'), 'Preguntar');
});

test('translate defaults to EN for an unknown lang', function () {
  assert.strictEqual(i18n.translate('nav.qa', 'fr'), 'Ask a question');
  assert.strictEqual(i18n.translate('nav.qa', null), 'Ask a question');
});

test('translate returns empty for an unknown key', function () {
  assert.strictEqual(i18n.translate('no.such.key', 'en'), '');
});

test('every key exists in both languages', function () {
  Object.keys(i18n.STRINGS).forEach(function (key) {
    var entry = i18n.STRINGS[key];
    assert.ok(entry.en && entry.en.length > 0, 'missing EN: ' + key);
    assert.ok(entry.es && entry.es.length > 0, 'missing ES: ' + key);
  });
});

test('the Q&A and metrics keys exist', function () {
  ['sections.qa', 'sections.examples', 'sections.base', 'sections.metrics',
   'sections.log', 'sections.unanswered', 'qa.placeholder', 'qa.source',
   'qa.viewSource', 'qa.notFound', 'qa.viaRules', 'qa.viaGemini',
   'metrics.total', 'metrics.answered', 'metrics.notFound',
   'metrics.coverage', 'metrics.documents', 'metrics.sections',
   'dashboard.title', 'dashboard.addDoc', 'dashboard.removeDoc',
   'hero.title', 'hero.subtitle', 'hero.demoNote', 'footer.text',
  ].forEach(function (key) {
    assert.ok(key in i18n.STRINGS, 'missing key: ' + key);
  });
});

test('toggleLang switches es <-> en', function () {
  assert.strictEqual(i18n.toggleLang('es'), 'en');
  assert.strictEqual(i18n.toggleLang('en'), 'es');
  assert.strictEqual(i18n.toggleLang('fr'), 'es');
});

test('normalizeLang maps anything unknown to en', function () {
  assert.strictEqual(i18n.normalizeLang('es'), 'es');
  assert.strictEqual(i18n.normalizeLang('en'), 'en');
  assert.strictEqual(i18n.normalizeLang('de'), 'en');
  assert.strictEqual(i18n.normalizeLang(), 'en');
});

test('detectLang detects Spanish browsers', function () {
  assert.strictEqual(i18n.detectLang('es-ES'), 'es');
  assert.strictEqual(i18n.detectLang('es-MX'), 'es');
  assert.strictEqual(i18n.detectLang('en-US'), 'en');
  assert.strictEqual(i18n.detectLang(''), 'en');
  assert.strictEqual(i18n.detectLang(null), 'en');
});

test('getSavedLang / saveLang round-trip through a fake storage', function () {
  var store = {};
  var fake = {
    getItem: function (k) { return store[k] || null; },
    setItem: function (k, v) { store[k] = v; },
  };
  assert.strictEqual(i18n.getSavedLang(fake), null);
  i18n.saveLang('es', fake);
  assert.strictEqual(i18n.getSavedLang(fake), 'es');
  assert.strictEqual(store[i18n.STORAGE_KEY], 'es');
  i18n.saveLang('en', fake);
  assert.strictEqual(i18n.getSavedLang(fake), 'en');
});

test('getSavedLang ignores an invalid saved value', function () {
  var fake = { getItem: function () { return 'fr'; }, setItem: function () {} };
  assert.strictEqual(i18n.getSavedLang(fake), null);
});

test('getSavedLang tolerates a throwing storage', function () {
  var fake = { getItem: function () { throw new Error('denied'); }, setItem: function () { throw new Error('denied'); } };
  assert.strictEqual(i18n.getSavedLang(fake), null);
  i18n.saveLang('es', fake); // must not throw
});

test('applyI18n returns 0 without a DOM', function () {
  assert.strictEqual(i18n.applyI18n(null, 'es'), 0);
});

test('init returns the default lang without a DOM', function () {
  assert.strictEqual(i18n.init(null), 'en');
});

test('the storage key is namespaced to this specialist', function () {
  assert.strictEqual(i18n.STORAGE_KEY, 'conocimiento-v1-lang');
  assert.strictEqual(i18n.DEFAULT_LANG, 'en');
});
