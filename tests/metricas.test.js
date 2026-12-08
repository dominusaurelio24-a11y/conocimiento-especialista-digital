/**
 * tests/metricas.test.js — Question log + coverage metrics (DOM-18)
 *
 * The operator panel is computed from the question log, never
 * hard-coded: answered with source, not found, coverage, top
 * questions, questions per document.
 *
 * Run: node --test tests/metricas.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var engine = require('../public/js/conocimiento.js');
var catalog = require('../public/js/catalog.js');

var DOCS = catalog.listDocuments();

function sampleLog() {
  var log = [];
  var entries = [
    { question: '¿Cuál es el horario?', lang: 'es', found: true, docId: 'doc-horarios', at: '2026-12-07T09:00:00Z' },
    { question: '¿Cuál es el horario?', lang: 'es', found: true, docId: 'doc-horarios', at: '2026-12-07T09:05:00Z' },
    { question: 'How much does a cleaning cost?', lang: 'en', found: true, docId: 'doc-servicios', at: '2026-12-07T10:00:00Z' },
    { question: '¿Cuánto cuesta un implante dental?', lang: 'es', found: false, docId: null, at: '2026-12-07T11:00:00Z' },
    { question: '¿Venden cepillos eléctricos?', lang: 'es', found: false, docId: null, at: '2026-12-07T12:00:00Z' },
  ];
  entries.forEach(function (e) {
    var r = engine.logQuestion(log, e);
    assert.strictEqual(r.ok, true);
  });
  return log;
}

// ── logQuestion ────────────────────────────────────────────────

test('logQuestion records a question with id, lang and timestamp', function () {
  var log = [];
  var r = engine.logQuestion(log, { question: '¿horario?', lang: 'es', found: true, docId: 'doc-horarios' });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.record.id, 'q-1');
  assert.strictEqual(r.record.question, '¿horario?');
  assert.strictEqual(r.record.lang, 'es');
  assert.strictEqual(r.record.found, true);
  assert.ok(r.record.at);
  assert.strictEqual(log.length, 1);
});

test('logQuestion defaults lang to en and found to false', function () {
  var log = [];
  var r = engine.logQuestion(log, { question: 'hello?' });
  assert.strictEqual(r.record.lang, 'en');
  assert.strictEqual(r.record.found, false);
  assert.strictEqual(r.record.docId, null);
});

test('logQuestion rejects an empty question', function () {
  var log = [];
  assert.strictEqual(engine.logQuestion(log, { question: '   ' }).ok, false);
  assert.strictEqual(engine.logQuestion(log, {}).ok, false);
  assert.strictEqual(log.length, 0);
});

test('logQuestion assigns sequential ids', function () {
  var log = [];
  engine.logQuestion(log, { question: 'a?', found: true });
  var r = engine.logQuestion(log, { question: 'b?', found: false });
  assert.strictEqual(r.record.id, 'q-2');
});

// ── computeMetrics ─────────────────────────────────────────────

test('computeMetrics counts answered, not-found and coverage', function () {
  var m = engine.computeMetrics(sampleLog(), DOCS);
  assert.strictEqual(m.totalQuestions, 5);
  assert.strictEqual(m.answeredWithSource, 3);
  assert.strictEqual(m.notFound, 2);
  assert.strictEqual(m.coverage, 60);
});

test('computeMetrics reports documents and sections', function () {
  var m = engine.computeMetrics(sampleLog(), DOCS);
  assert.strictEqual(m.documents, 6);
  assert.strictEqual(m.sections, 16);
});

test('computeMetrics groups questions per document', function () {
  var m = engine.computeMetrics(sampleLog(), DOCS);
  assert.strictEqual(m.questionsByDocument['doc-horarios'], 2);
  assert.strictEqual(m.questionsByDocument['doc-servicios'], 1);
  assert.strictEqual(m.questionsByDocument['doc-seguros'], undefined);
});

test('computeMetrics ranks top questions by count', function () {
  var m = engine.computeMetrics(sampleLog(), DOCS);
  assert.strictEqual(m.topQuestions[0].question, '¿Cuál es el horario?');
  assert.strictEqual(m.topQuestions[0].count, 2);
  assert.strictEqual(m.topQuestions[0].found, true);
  assert.ok(m.topQuestions.length <= 5);
});

test('computeMetrics on an empty log is 0% coverage, not NaN', function () {
  var m = engine.computeMetrics([], DOCS);
  assert.strictEqual(m.totalQuestions, 0);
  assert.strictEqual(m.answeredWithSource, 0);
  assert.strictEqual(m.notFound, 0);
  assert.strictEqual(m.coverage, 0);
  assert.deepStrictEqual(m.topQuestions, []);
});

test('computeMetrics handles a missing documents list', function () {
  var m = engine.computeMetrics(sampleLog(), null);
  assert.strictEqual(m.documents, 0);
  assert.strictEqual(m.sections, 0);
  assert.strictEqual(m.totalQuestions, 5);
});

test('computeMetrics is 100% when everything is answered', function () {
  var log = [];
  engine.logQuestion(log, { question: '¿horario?', found: true, docId: 'doc-horarios' });
  engine.logQuestion(log, { question: '¿seguro?', found: true, docId: 'doc-seguros' });
  var m = engine.computeMetrics(log, DOCS);
  assert.strictEqual(m.coverage, 100);
  assert.strictEqual(m.notFound, 0);
});
