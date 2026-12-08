/**
 * tests/dashboard.test.js — Operator panel logic (DOM-18)
 *
 * The panel is built from the seed demo data: documents with
 * provenance, metrics, top questions, unanswered questions, and
 * the full question log. Document add/remove goes through the
 * engine store and refreshes the metrics.
 *
 * Run: node --test tests/dashboard.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var dashboard = require('../public/js/dashboard.js');
var demoData = require('../public/js/demo-data.js');

var NOW = new Date('2026-12-07T18:00:00Z');

function seed() { return demoData.seedDemoData(NOW); }

// ── Pure helpers ───────────────────────────────────────────────

test('formatCoverage shows the percentage', function () {
  assert.strictEqual(dashboard.formatCoverage({ totalQuestions: 10, coverage: 80 }), '80%');
  assert.strictEqual(dashboard.formatCoverage({ totalQuestions: 0, coverage: 0 }), '0%');
  assert.strictEqual(dashboard.formatCoverage(null), '0%');
});

test('documentSummary keeps provenance visible', function () {
  var data = seed();
  var summary = dashboard.documentSummary(data.documents[0], 'es');
  assert.strictEqual(summary.id, 'doc-horarios');
  assert.strictEqual(summary.title, 'Guía de horarios y ubicación');
  assert.strictEqual(summary.sections, 2);
  assert.ok(summary.source.indexOf('front desk') !== -1);
  assert.strictEqual(summary.updated, '2026-11-20');
  var en = dashboard.documentSummary(data.documents[0], 'en');
  assert.strictEqual(en.title, 'Hours and Location Guide');
});

// ── buildDashboardModel ────────────────────────────────────────

test('buildDashboardModel returns documents, metrics and gaps', function () {
  var model = dashboard.buildDashboardModel(seed());
  assert.strictEqual(model.documents.length, 6);
  assert.strictEqual(model.metrics.totalQuestions, 10);
  assert.strictEqual(model.metrics.coverage, 80);
  assert.strictEqual(model.coverage, '80%');
  assert.strictEqual(model.unanswered.length, 2);
  assert.strictEqual(model.log.length, 10);
  assert.ok(model.topQuestions.length > 0);
});

test('buildDashboardModel lists the two unanswered questions as gaps', function () {
  var model = dashboard.buildDashboardModel(seed());
  var questions = model.unanswered.map(function (r) { return r.question; });
  assert.ok(questions.indexOf('¿Cuánto cuesta un implante dental?') !== -1);
  assert.ok(questions.indexOf('¿Venden cepillos eléctricos en la clínica?') !== -1);
});

// ── renderMetrics ──────────────────────────────────────────────

test('renderMetrics shows all six metrics', function () {
  var html = dashboard.renderMetrics(seed().metrics, 'es');
  ['Preguntas', 'Respondidas con fuente', 'Sin respuesta', 'Cobertura (%)', 'Documentos', 'Secciones'].forEach(function (label) {
    assert.ok(html.indexOf(label) !== -1, 'missing metric label: ' + label);
  });
  assert.ok(html.indexOf('80%') !== -1);
  var en = dashboard.renderMetrics(seed().metrics, 'en');
  assert.ok(en.indexOf('Answered with source') !== -1);
});

// ── Storage ────────────────────────────────────────────────────

test('loadData seeds when there is no DOM storage', function () {
  var data = dashboard.loadData(function () { return seed(); });
  assert.strictEqual(data.log.length, 10);
});

test('resetData re-seeds', function () {
  var data = dashboard.resetData(function () { return seed(); });
  assert.strictEqual(data.metrics.coverage, 80);
});

// ── Document management ────────────────────────────────────────

test('addDocumentToData adds a document and keeps metrics', function () {
  var data = seed();
  var res = dashboard.addDocumentToData(data, {
    id: 'doc-test',
    title: { en: 'Test Document', es: 'Documento de prueba' },
    source: 'Test (demo)',
    updated: '2026-12-07',
    sections: [{
      id: 'sec-1',
      heading: { en: 'Test', es: 'Prueba' },
      page: 1,
      keywords: ['test'],
      text: { en: 'Test section.', es: 'Sección de prueba.' },
    }],
  });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(data.documents.length, 7);
  assert.strictEqual(data.metrics.documents, 7);
  assert.strictEqual(data.metrics.sections, 17);
});

test('addDocumentToData rejects an invalid document', function () {
  var data = seed();
  var res = dashboard.addDocumentToData(data, { id: 'doc-bad' });
  assert.strictEqual(res.ok, false);
  assert.strictEqual(data.documents.length, 6);
});

test('removeDocumentFromData removes a document and refreshes metrics', function () {
  var data = seed();
  var res = dashboard.removeDocumentFromData(data, 'doc-faq-salud');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(data.documents.length, 5);
  assert.strictEqual(data.metrics.documents, 5);
  assert.strictEqual(data.metrics.sections, 14);
});

test('removeDocumentFromData rejects an unknown id', function () {
  var data = seed();
  assert.strictEqual(dashboard.removeDocumentFromData(data, 'doc-nope').ok, false);
  assert.strictEqual(data.documents.length, 6);
});

test('renderDashboard returns null without a DOM', function () {
  assert.strictEqual(dashboard.renderDashboard(null, seed(), 'es'), null);
});

test('the storage key is namespaced to this specialist', function () {
  assert.strictEqual(dashboard.STORAGE_KEY, 'conocimiento-v1-dashboard-demo');
});
