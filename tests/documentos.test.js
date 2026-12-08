/**
 * tests/documentos.test.js — Operator document store (DOM-18)
 *
 * The operator manages the base itself: add / edit / remove
 * documents, each with provenance metadata. Validation rejects a
 * document without id, bilingual title or at least one section
 * with text — the base must never hold an empty shell that looks
 * like an answer.
 *
 * Run: node --test tests/documentos.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var engine = require('../public/js/conocimiento.js');
var catalog = require('../public/js/catalog.js');

function validDoc(id) {
  return {
    id: id || 'doc-test',
    title: { en: 'Test Document', es: 'Documento de prueba' },
    source: 'Test source (demo)',
    updated: '2026-12-07',
    author: 'Test team (demo)',
    sections: [
      {
        id: 'sec-1',
        heading: { en: 'First section', es: 'Primera sección' },
        page: 1,
        keywords: ['test', 'prueba'],
        text: { en: 'This is a test section about appointments.', es: 'Esta es una sección de prueba sobre citas.' },
      },
    ],
  };
}

// ── Validation ─────────────────────────────────────────────────

test('validateDocument accepts a complete document', function () {
  assert.deepStrictEqual(engine.validateDocument(validDoc()), { ok: true });
});

test('validateDocument rejects a document without id', function () {
  var doc = validDoc();
  delete doc.id;
  assert.strictEqual(engine.validateDocument(doc).ok, false);
});

test('validateDocument rejects a document without a title', function () {
  var doc = validDoc();
  doc.title = {};
  assert.strictEqual(engine.validateDocument(doc).ok, false);
});

test('validateDocument rejects a document without sections', function () {
  var doc = validDoc();
  doc.sections = [];
  assert.strictEqual(engine.validateDocument(doc).ok, false);
});

test('validateDocument rejects a section without text', function () {
  var doc = validDoc();
  doc.sections[0].text = {};
  assert.strictEqual(engine.validateDocument(doc).ok, false);
});

test('validateDocument rejects a section without id', function () {
  var doc = validDoc();
  delete doc.sections[0].id;
  assert.strictEqual(engine.validateDocument(doc).ok, false);
});

test('validateDocument rejects null', function () {
  assert.strictEqual(engine.validateDocument(null).ok, false);
});

// ── Store CRUD ─────────────────────────────────────────────────

test('createStore lists the seeded documents', function () {
  var store = engine.createStore(catalog.listDocuments());
  assert.strictEqual(store.listDocuments().length, 6);
  assert.strictEqual(store.getDocument('doc-horarios').title.es, 'Guía de horarios y ubicación');
  assert.strictEqual(store.getDocument('doc-nope'), null);
});

test('addDocument adds a valid document', function () {
  var store = engine.createStore(catalog.listDocuments());
  var res = store.addDocument(validDoc());
  assert.strictEqual(res.ok, true);
  assert.strictEqual(store.listDocuments().length, 7);
  assert.strictEqual(store.getDocument('doc-test').title.en, 'Test Document');
});

test('addDocument rejects a duplicate id', function () {
  var store = engine.createStore(catalog.listDocuments());
  var res = store.addDocument(validDoc('doc-horarios'));
  assert.strictEqual(res.ok, false);
  assert.ok(res.error.indexOf('already exists') !== -1);
  assert.strictEqual(store.listDocuments().length, 6);
});

test('addDocument rejects an invalid document', function () {
  var store = engine.createStore(catalog.listDocuments());
  var res = store.addDocument({ id: 'doc-bad' });
  assert.strictEqual(res.ok, false);
  assert.strictEqual(store.listDocuments().length, 6);
});

test('updateDocument edits a document and keeps the rest', function () {
  var store = engine.createStore(catalog.listDocuments());
  var res = store.updateDocument('doc-horarios', { updated: '2026-12-07' });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.document.updated, '2026-12-07');
  assert.strictEqual(res.document.id, 'doc-horarios');
  assert.strictEqual(store.getDocument('doc-horarios').updated, '2026-12-07');
  assert.strictEqual(store.listDocuments().length, 6);
});

test('updateDocument rejects an unknown id', function () {
  var store = engine.createStore(catalog.listDocuments());
  assert.strictEqual(store.updateDocument('doc-nope', { updated: '2026-12-07' }).ok, false);
});

test('updateDocument rejects an invalid merge', function () {
  var store = engine.createStore(catalog.listDocuments());
  var res = store.updateDocument('doc-horarios', { sections: [] });
  assert.strictEqual(res.ok, false);
  assert.strictEqual(store.getDocument('doc-horarios').sections.length, 2);
});

test('removeDocument removes a document', function () {
  var store = engine.createStore(catalog.listDocuments());
  var res = store.removeDocument('doc-faq-salud');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.document.id, 'doc-faq-salud');
  assert.strictEqual(store.listDocuments().length, 5);
  assert.strictEqual(store.getDocument('doc-faq-salud'), null);
});

test('removeDocument rejects an unknown id', function () {
  var store = engine.createStore(catalog.listDocuments());
  assert.strictEqual(store.removeDocument('doc-nope').ok, false);
  assert.strictEqual(store.listDocuments().length, 6);
});

test('a newly added document is immediately retrievable', function () {
  var store = engine.createStore(catalog.listDocuments());
  store.addDocument(validDoc());
  var results = engine.retrieve(store.listDocuments(), 'test section about appointments', 3, 'en');
  assert.ok(results.length > 0);
  assert.strictEqual(results[0].docId, 'doc-test');
});

test('a removed document is no longer retrievable', function () {
  var store = engine.createStore(catalog.listDocuments());
  store.removeDocument('doc-horarios');
  var answer = engine.answerQuestion(store.listDocuments(), '¿Cuál es el horario?', 'es');
  assert.strictEqual(answer.found, false);
});

test('searchDocuments finds documents by keyword', function () {
  var store = engine.createStore(catalog.listDocuments());
  var found = store.searchDocuments('seguro', 'es');
  assert.ok(found.length >= 1);
  assert.ok(found.some(function (d) { return d.id === 'doc-seguros'; }));
  assert.deepStrictEqual(store.searchDocuments('', 'es'), []);
});
