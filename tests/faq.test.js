/**
 * tests/faq.test.js — FAQ matching for demo mode (DOM-18)
 *
 * findFaq matches a user question to the closest FAQ entry when
 * at least half of the FAQ's own searchable terms match — a loose
 * question ("what time do you open?") still finds the hours FAQ,
 * while an unrelated question does not steal it.
 *
 * Run: node --test tests/faq.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var engine = require('../public/js/conocimiento.js');
var catalog = require('../public/js/catalog.js');

var FAQ = catalog.listFaq();

test('findFaq matches the exact FAQ question (ES)', function () {
  var faq = engine.findFaq(FAQ, '¿Cuál es el horario?', 'es');
  assert.ok(faq);
  assert.strictEqual(faq.docId, 'doc-horarios');
  assert.strictEqual(faq.sectionId, 'horarios');
});

test('findFaq matches the exact FAQ question (EN)', function () {
  var faq = engine.findFaq(FAQ, 'What are your opening hours?', 'en');
  assert.ok(faq);
  assert.strictEqual(faq.docId, 'doc-horarios');
});

test('findFaq matches a loose paraphrase of the cleaning FAQ', function () {
  var faq = engine.findFaq(FAQ, 'How much is a cleaning?', 'en');
  assert.ok(faq);
  assert.strictEqual(faq.sectionId, 'limpieza-servicio');
});

test('findFaq matches the insurance FAQ', function () {
  var faq = engine.findFaq(FAQ, '¿Aceptan mi seguro?', 'es');
  assert.ok(faq);
  assert.strictEqual(faq.sectionId, 'seguros-aceptados');
});

test('findFaq matches the booking FAQ', function () {
  var faq = engine.findFaq(FAQ, '¿Cómo reservo una cita?', 'es');
  assert.ok(faq);
  assert.strictEqual(faq.sectionId, 'reservar-cita');
});

test('findFaq returns null for an unrelated question', function () {
  assert.strictEqual(engine.findFaq(FAQ, '¿Venden cepillos eléctricos?', 'es'), null);
  assert.strictEqual(engine.findFaq(FAQ, 'Do you sell electric toothbrushes?', 'en'), null);
  assert.strictEqual(engine.findFaq(FAQ, '¿Hacen ortodoncia invisible?', 'es'), null);
});

test('findFaq returns null for an empty question', function () {
  assert.strictEqual(engine.findFaq(FAQ, '', 'es'), null);
  assert.strictEqual(engine.findFaq(FAQ, 'el la de', 'es'), null);
});

test('findFaq returns null for an empty FAQ list', function () {
  assert.strictEqual(engine.findFaq([], '¿Cuál es el horario?', 'es'), null);
  assert.strictEqual(engine.findFaq(null, '¿Cuál es el horario?', 'es'), null);
});
