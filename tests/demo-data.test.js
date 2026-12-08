/**
 * tests/demo-data.test.js — Seed demo data (DOM-18)
 *
 * The seed is 10 fictional questions: 8 answered with a source,
 * 2 honestly not found. Every answer is computed by the real
 * engine from the catalogue — never hard-coded — so the seed
 * cannot drift from the rules.
 *
 * Run: node --test tests/demo-data.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var demoData = require('../public/js/demo-data.js');
var engine = require('../public/js/conocimiento.js');
var catalog = require('../public/js/catalog.js');

var NOW = new Date('2026-12-07T18:00:00Z');

test('seed has 10 questions', function () {
  var data = demoData.seedDemoData(NOW);
  assert.strictEqual(data.log.length, 10);
  assert.strictEqual(data.seededAt, NOW.toISOString());
  assert.strictEqual(data.business.name, 'Clínica Dental Sonrisa Miami');
});

test('seed answers 8 questions with a source', function () {
  var data = demoData.seedDemoData(NOW);
  assert.strictEqual(demoData.answeredQuestions(data).length, 8);
});

test('seed leaves 2 questions honestly unanswered', function () {
  var data = demoData.seedDemoData(NOW);
  var unanswered = demoData.unansweredQuestions(data);
  assert.strictEqual(unanswered.length, 2);
  var questions = unanswered.map(function (r) { return r.question; });
  assert.ok(questions.indexOf('¿Cuánto cuesta un implante dental?') !== -1);
  assert.ok(questions.indexOf('¿Venden cepillos eléctricos en la clínica?') !== -1);
});

test('seed metrics show 80% coverage', function () {
  var data = demoData.seedDemoData(NOW);
  assert.strictEqual(data.metrics.totalQuestions, 10);
  assert.strictEqual(data.metrics.answeredWithSource, 8);
  assert.strictEqual(data.metrics.notFound, 2);
  assert.strictEqual(data.metrics.coverage, 80);
  assert.strictEqual(data.metrics.documents, 6);
  assert.strictEqual(data.metrics.sections, 16);
});

test('seed answers match the engine (no drift)', function () {
  var data = demoData.seedDemoData(NOW);
  data.log.forEach(function (record) {
    var fresh = engine.answerQuestion(catalog.listDocuments(), record.question, record.lang);
    assert.strictEqual(fresh.found, record.found, 'drift for: ' + record.question);
    if (fresh.found) {
      assert.strictEqual(fresh.citations[0].docId, record.docId, 'doc drift for: ' + record.question);
    }
  });
});

test('seed log entries carry doc and section ids when answered', function () {
  var data = demoData.seedDemoData(NOW);
  data.log.forEach(function (record) {
    if (record.found) {
      assert.ok(record.docId, 'answered record needs docId: ' + record.question);
      assert.ok(record.sectionId, 'answered record needs sectionId: ' + record.question);
    } else {
      assert.strictEqual(record.docId, null);
    }
  });
});

test('seed is deterministic for a fixed now', function () {
  var a = demoData.seedDemoData(NOW);
  var b = demoData.seedDemoData(NOW);
  assert.deepStrictEqual(a.log, b.log);
  assert.deepStrictEqual(a.metrics, b.metrics);
});

test('seed FAQ matches the catalogue FAQ', function () {
  var data = demoData.seedDemoData(NOW);
  assert.deepStrictEqual(data.faq, catalog.listFaq());
  assert.strictEqual(data.faq.length, 6);
});

test('seed documents are the catalogue documents', function () {
  var data = demoData.seedDemoData(NOW);
  assert.strictEqual(data.documents.length, 6);
  assert.strictEqual(data.documents[0].id, 'doc-horarios');
});
