/**
 * tests/respuesta.test.js — Answers with citations (DOM-18)
 *
 * The contract: an answer is either (a) quoted from the source
 * section's own sentences, with an exact citation (document →
 * section → page), or (b) the honest "not in our knowledge base"
 * message with the human-contact suggestion. Never invented,
 * never filled with general knowledge.
 *
 * Run: node --test tests/respuesta.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var engine = require('../public/js/conocimiento.js');
var catalog = require('../public/js/catalog.js');
var academia = require('../public/js/catalog-academia.js');

var DOCS = catalog.listDocuments();

// ── Found answers ──────────────────────────────────────────────

test('hours question is answered from the source sentences', function () {
  var a = engine.answerQuestion(DOCS, '¿Cuál es el horario de la clínica?', 'es');
  assert.strictEqual(a.ok, true);
  assert.strictEqual(a.found, true);
  assert.strictEqual(a.reason, 'answered_with_source');
  assert.ok(a.answer.indexOf('lunes a sábado') !== -1, 'answer must quote the source: ' + a.answer);
  assert.ok(a.answer.indexOf('8:00 AM') !== -1);
  assert.strictEqual(a.citations.length, 1);
  assert.strictEqual(a.citations[0].docId, 'doc-horarios');
  assert.strictEqual(a.citations[0].section, 'Horario de apertura');
  assert.strictEqual(a.citations[0].page, 1);
});

test('citation label is exact: document → section → page', function () {
  var a = engine.answerQuestion(DOCS, '¿Cuál es el horario?', 'es');
  assert.strictEqual(a.citations[0].label, 'Guía de horarios y ubicación → Horario de apertura (p. 1)');
});

test('cleaning price answer quotes the demo price from the source', function () {
  var a = engine.answerQuestion(DOCS, 'How much does a cleaning cost?', 'en');
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('US$89') !== -1, 'answer must quote the demo price: ' + a.answer);
  assert.strictEqual(a.citations[0].document, 'Services and Demo Prices');
  assert.strictEqual(a.citations[0].page, 1);
});

test('insurance answer names the accepted plans from the source', function () {
  var a = engine.answerQuestion(DOCS, '¿Aceptan seguro Delta Dental?', 'es');
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('Delta Dental') !== -1);
  assert.ok(a.answer.indexOf('Cigna') !== -1);
});

test('tooth-pain question is answered with the no-diagnosis rule from the source', function () {
  var a = engine.answerQuestion(DOCS, '¿Me pueden diagnosticar por el chat si me duele la muela?', 'es');
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('no diagnostica') !== -1, 'answer must repeat the no-diagnosis rule: ' + a.answer);
  assert.ok(a.answer.indexOf('urgencia') !== -1);
});

test('parking question is answered in English', function () {
  var a = engine.answerQuestion(DOCS, 'Do you have parking?', 'en');
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('Free parking') !== -1);
  assert.strictEqual(a.lang, 'en');
});

test('whitening during pregnancy is answered: not recommended, from the source', function () {
  var a = engine.answerQuestion(DOCS, '¿Tienen blanqueamiento para embarazadas?', 'es');
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('no se recomienda durante el embarazo') !== -1);
});

test('answer language follows the requested lang', function () {
  var es = engine.answerQuestion(DOCS, '¿Cuál es el horario?', 'es');
  var en = engine.answerQuestion(DOCS, 'What are your opening hours?', 'en');
  assert.ok(es.answer.indexOf('La clínica abre') !== -1);
  assert.ok(en.answer.indexOf('The clinic is open') !== -1);
});

test('bestScore and matchedTerms are reported', function () {
  var a = engine.answerQuestion(DOCS, '¿Cuál es el horario?', 'es');
  assert.ok(typeof a.bestScore === 'number' && a.bestScore >= engine.MIN_SCORE);
  assert.ok(a.matchedTerms.indexOf('horario') !== -1);
});

// ── Honest not-found ───────────────────────────────────────────

test('implant question is honestly not found', function () {
  var a = engine.answerQuestion(DOCS, '¿Cuánto cuesta un implante dental?', 'es');
  assert.strictEqual(a.found, false);
  assert.strictEqual(a.reason, 'not_in_knowledge_base');
  assert.ok(a.answer.indexOf('No está en nuestra base de conocimiento') !== -1);
  assert.ok(a.answer.indexOf('llámanos') !== -1, 'not-found must suggest human contact: ' + a.answer);
  assert.deepStrictEqual(a.citations, []);
});

test('electric toothbrush question is honestly not found (EN)', function () {
  var a = engine.answerQuestion(DOCS, 'Do you sell electric toothbrushes?', 'en');
  assert.strictEqual(a.found, false);
  assert.ok(a.answer.indexOf('not in our knowledge base') !== -1);
  assert.strictEqual(a.reason, 'not_in_knowledge_base');
});

test('a question with only stopwords is not found (no searchable terms)', function () {
  var a = engine.answerQuestion(DOCS, '¿el la de y?', 'es');
  assert.strictEqual(a.found, false);
  assert.strictEqual(a.reason, 'no_searchable_terms');
});

test('empty question is an error, not an answer', function () {
  var a = engine.answerQuestion(DOCS, '   ', 'es');
  assert.strictEqual(a.ok, false);
  assert.strictEqual(a.error, 'question is required');
  var b = engine.answerQuestion(DOCS, null, 'es');
  assert.strictEqual(b.ok, false);
});

// ── Evidence extraction ────────────────────────────────────────

test('extractEvidence quotes only sentences with matched terms', function () {
  var section = catalog.getSection('doc-servicios', 'limpieza-servicio');
  var evidence = engine.extractEvidence(section, ['limpieza'], 'es');
  assert.ok(evidence.indexOf('limpieza') !== -1);
  assert.ok(evidence.length <= section.text.es.length);
});

test('extractEvidence falls back to the first sentence when nothing matches', function () {
  var section = catalog.getSection('doc-horarios', 'horarios');
  var evidence = engine.extractEvidence(section, ['zzz'], 'es');
  assert.ok(evidence.indexOf('La clínica abre') !== -1);
});

test('citationFor uses the page when present', function () {
  var retrieved = engine.retrieve(DOCS, '¿Cuál es el horario?', 1, 'es');
  var citation = engine.citationFor(retrieved[0], 'es');
  assert.strictEqual(citation.page, 1);
  assert.strictEqual(citation.docId, 'doc-horarios');
});

// ── Second business ────────────────────────────────────────────

test('the academy answers its own questions from its own base', function () {
  var docs = academia.listDocuments();
  var a = engine.answerQuestion(docs, '¿Cuánto cuesta el curso de inglés?', 'es');
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('US$159') !== -1);
  assert.strictEqual(a.citations[0].docId, 'doc-cursos');
  var b = engine.answerQuestion(docs, 'Do you have online classes?', 'en');
  assert.strictEqual(b.found, true);
  assert.ok(b.answer.indexOf('online') !== -1);
});
