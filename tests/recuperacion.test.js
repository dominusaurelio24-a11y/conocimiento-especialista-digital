/**
 * tests/recuperacion.test.js — Retrieval engine (DOM-18)
 *
 * The Aprendiz discipline in code: retrieve evidence BEFORE
 * writing anything. These tests pin the scoring rules (heading
 * and keyword matches weigh more than body matches, exact-phrase
 * bonus, MIN_SCORE threshold) and the generic-term rule that keeps
 * a question about a missing topic from matching any section that
 * merely mentions the business type.
 *
 * Run: node --test tests/recuperacion.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var engine = require('../public/js/conocimiento.js');
var catalog = require('../public/js/catalog.js');
var academia = require('../public/js/catalog-academia.js');

var DOCS = catalog.listDocuments();

// ── Normalisation + tokenisation ───────────────────────────────

test('normalize lowercases, strips accents and punctuation', function () {
  assert.strictEqual(engine.normalize('¿Cuánto Cuesta La LIMPIEZA?'), 'cuanto cuesta la limpieza');
  assert.strictEqual(engine.normalize('Niños — ¡urgente!'), 'ninos urgente');
  assert.strictEqual(engine.normalize(''), '');
  assert.strictEqual(engine.normalize(null), '');
});

test('tokenize drops stopwords (ES + EN) and single letters', function () {
  assert.deepStrictEqual(engine.tokenize('¿Cuál es el horario?'), ['horario']);
  assert.deepStrictEqual(engine.tokenize('What are your opening hours?'), ['opening', 'hours']);
  assert.deepStrictEqual(engine.tokenize('el la de y'), []);
  assert.deepStrictEqual(engine.tokenize(''), []);
});

test('tokenize drops generic business words (dental, clínica, Miami)', function () {
  assert.deepStrictEqual(engine.tokenize('clínica dental Miami'), []);
  assert.deepStrictEqual(engine.tokenize('¿Cuánto cuesta un implante dental?'), ['cuesta', 'implante']);
  assert.ok(engine.GENERIC_TERMS.dental === 1);
  assert.ok(engine.GENERIC_TERMS.academia === 1);
});

// ── Scoring ────────────────────────────────────────────────────

test('scoreSection rewards heading and keyword matches over body matches', function () {
  var doc = catalog.getDocument('doc-servicios');
  var section = catalog.getSection('doc-servicios', 'limpieza-servicio');
  var headingScore = engine.scoreSection(doc, section, ['limpieza'], '', 'es');
  var bodyScore = engine.scoreSection(doc, section, ['recomendamos'], '', 'es');
  assert.ok(headingScore.score >= 6, 'heading+keyword match should score high, got ' + headingScore.score);
  assert.ok(bodyScore.score >= 1 && bodyScore.score < headingScore.score,
    'body-only match should score lower: ' + bodyScore.score + ' vs ' + headingScore.score);
});

test('scoreSection returns the matched terms', function () {
  var doc = catalog.getDocument('doc-horarios');
  var section = catalog.getSection('doc-horarios', 'horarios');
  var scored = engine.scoreSection(doc, section, ['horario', 'implante'], '', 'es');
  assert.deepStrictEqual(scored.matched, ['horario']);
  assert.ok(scored.score > 0);
});

test('scoreSection gives an exact-phrase bonus', function () {
  var doc = catalog.getDocument('doc-horarios');
  var section = catalog.getSection('doc-horarios', 'horarios');
  var withPhrase = engine.scoreSection(doc, section, ['horario'], 'la clinica abre de lunes a sabado', 'es');
  var withoutPhrase = engine.scoreSection(doc, section, ['horario'], 'otra pregunta distinta', 'es');
  assert.ok(withPhrase.score > withoutPhrase.score, 'phrase bonus missing');
});

test('scoreSection is 0 when no term matches', function () {
  var doc = catalog.getDocument('doc-servicios');
  var section = catalog.getSection('doc-servicios', 'limpieza-servicio');
  var scored = engine.scoreSection(doc, section, ['implante', 'cepillos'], '', 'es');
  assert.strictEqual(scored.score, 0);
  assert.deepStrictEqual(scored.matched, []);
});

// ── Retrieval ──────────────────────────────────────────────────

test('retrieve finds the opening-hours section for the hours question (ES)', function () {
  var results = engine.retrieve(DOCS, '¿Cuál es el horario de la clínica?', 3, 'es');
  assert.ok(results.length > 0);
  assert.strictEqual(results[0].sectionId, 'horarios');
  assert.strictEqual(results[0].docId, 'doc-horarios');
  assert.ok(results[0].score >= engine.MIN_SCORE);
});

test('retrieve finds the cleaning section for the cleaning price (EN)', function () {
  var results = engine.retrieve(DOCS, 'How much does a cleaning cost?', 3, 'en');
  assert.ok(results.length > 0);
  assert.strictEqual(results[0].sectionId, 'limpieza-servicio');
});

test('retrieve finds the insurance section for the Delta Dental question', function () {
  var results = engine.retrieve(DOCS, '¿Aceptan seguro Delta Dental?', 3, 'es');
  assert.strictEqual(results[0].sectionId, 'seguros-aceptados');
});

test('retrieve finds the children section for the children question', function () {
  var results = engine.retrieve(DOCS, '¿Atienden niños?', 3, 'es');
  assert.strictEqual(results[0].sectionId, 'ninos');
});

test('retrieve finds the booking section for the appointment question', function () {
  var results = engine.retrieve(DOCS, '¿Cómo reservo una cita?', 3, 'es');
  assert.strictEqual(results[0].sectionId, 'reservar-cita');
});

test('retrieve finds the parking section for the parking question (EN)', function () {
  var results = engine.retrieve(DOCS, 'Do you have parking?', 3, 'en');
  assert.strictEqual(results[0].sectionId, 'ubicacion');
});

test('retrieve ranks results by score, best first', function () {
  var results = engine.retrieve(DOCS, '¿Cuánto cuesta una limpieza?', 3, 'es');
  assert.ok(results.length >= 2, 'expected at least 2 matching sections');
  for (var i = 1; i < results.length; i++) {
    assert.ok(results[i - 1].score >= results[i].score, 'results not sorted by score');
  }
});

test('retrieve returns nothing for a question with no matching topic', function () {
  var results = engine.retrieve(DOCS, '¿Venden cepillos eléctricos?', 3, 'es');
  assert.strictEqual(results.length, 0);
});

test('retrieve does NOT match the implant question to any section', function () {
  // "dental" is generic and "implante" is nowhere in the base:
  // without the generic-term rule this would wrongly match the
  // cleaning section through the word "dental".
  var results = engine.retrieve(DOCS, '¿Cuánto cuesta un implante dental?', 3, 'es');
  assert.strictEqual(results.length, 0);
});

test('retrieve respects topN', function () {
  var results = engine.retrieve(DOCS, '¿Cuánto cuesta una limpieza?', 1, 'es');
  assert.strictEqual(results.length, 1);
  var results3 = engine.retrieve(DOCS, '¿Cuánto cuesta una limpieza?', 3, 'es');
  assert.ok(results3.length <= 3 && results3.length >= 1);
});

test('retrieve works on the second business (academia) with its own data', function () {
  var docs = academia.listDocuments();
  var results = engine.retrieve(docs, '¿Cuánto cuesta el curso de inglés?', 3, 'es');
  assert.ok(results.length > 0);
  assert.strictEqual(results[0].sectionId, 'precios-cursos');
  var levels = engine.retrieve(docs, 'What levels do you teach?', 3, 'en');
  assert.strictEqual(levels[0].sectionId, 'niveles');
  // A dental question must find nothing in the academy base.
  var dental = engine.retrieve(docs, '¿Hacen ortodoncia en la academia?', 3, 'es');
  assert.strictEqual(dental.length, 0);
});

test('retrieve handles empty documents and empty questions', function () {
  assert.deepStrictEqual(engine.retrieve([], '¿horario?', 3, 'es'), []);
  assert.deepStrictEqual(engine.retrieve(DOCS, '', 3, 'es'), []);
  assert.deepStrictEqual(engine.retrieve(null, '¿horario?', 3, 'es'), []);
});
