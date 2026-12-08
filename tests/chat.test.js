/**
 * tests/chat.test.js — Q&A widget logic (DOM-18)
 *
 * Pure helpers of the widget: local answers (rules engine), HTML
 * rendering of answers with citations and the honest not-found,
 * example questions from the FAQ. DOM wiring (initChat) needs a
 * browser and is exercised in the live QA.
 *
 * Run: node --test tests/chat.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var chat = require('../public/js/chat.js');
var catalog = require('../public/js/catalog.js');
var academia = require('../public/js/catalog-academia.js');

var DOCS = catalog.listDocuments();

// ── askLocally ─────────────────────────────────────────────────

test('askLocally answers the hours question with the rules engine', function () {
  var a = chat.askLocally(DOCS, '¿Cuál es el horario?', 'es');
  assert.strictEqual(a.found, true);
  assert.strictEqual(a.via, 'rules');
  assert.ok(a.answer.indexOf('lunes a sábado') !== -1);
  assert.ok(a.sourceText.indexOf('La clínica abre') !== -1);
  assert.strictEqual(a.citations[0].docId, 'doc-horarios');
});

test('askLocally answers honestly when the question is not in the base', function () {
  var a = chat.askLocally(DOCS, '¿Cuánto cuesta un implante dental?', 'es');
  assert.strictEqual(a.found, false);
  assert.strictEqual(a.via, 'rules');
  assert.ok(a.answer.indexOf('No está en nuestra base') !== -1);
});

test('askLocally returns an error for an empty question', function () {
  var a = chat.askLocally(DOCS, '   ', 'es');
  assert.strictEqual(a.ok, false);
});

test('askLocally works on the second business catalogue', function () {
  var a = chat.askLocally(academia.listDocuments(), '¿Cuánto cuesta el curso de inglés?', 'es');
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('US$159') !== -1);
});

// ── formatCitation ─────────────────────────────────────────────

test('formatCitation returns the citation label', function () {
  var a = chat.askLocally(DOCS, '¿Cuál es el horario?', 'es');
  assert.strictEqual(chat.formatCitation(a.citations[0], 'es'),
    'Guía de horarios y ubicación → Horario de apertura (p. 1)');
  assert.strictEqual(chat.formatCitation(null, 'es'), '');
});

// ── exampleQuestions ───────────────────────────────────────────

test('exampleQuestions returns the FAQ in the active language', function () {
  var es = chat.exampleQuestions(catalog.listFaq(), 'es');
  assert.strictEqual(es.length, 6);
  assert.ok(es.indexOf('¿Cuál es el horario?') !== -1);
  var en = chat.exampleQuestions(catalog.listFaq(), 'en');
  assert.ok(en.indexOf('What are your opening hours?') !== -1);
  assert.deepStrictEqual(chat.exampleQuestions([], 'es'), []);
});

// ── renderAnswer ───────────────────────────────────────────────

test('renderAnswer shows the answer, the citation and the source toggle', function () {
  var a = chat.askLocally(DOCS, '¿Cuál es el horario?', 'es');
  var html = chat.renderAnswer(a, 'es');
  assert.ok(html.indexOf('lunes a sábado') !== -1);
  assert.ok(html.indexOf('Guía de horarios y ubicación') !== -1);
  assert.ok(html.indexOf('Ver fuente') !== -1);
  assert.ok(html.indexOf('La clínica abre') !== -1, 'source text must be visible behind the toggle');
  assert.ok(html.indexOf('motor de recuperación') !== -1);
});

test('renderAnswer shows the honest not-found message', function () {
  var a = chat.askLocally(DOCS, '¿Cuánto cuesta un implante dental?', 'es');
  var html = chat.renderAnswer(a, 'es');
  assert.ok(html.indexOf('No está en la base de conocimiento') !== -1);
  assert.ok(html.indexOf('No está en nuestra base') !== -1);
  assert.ok(html.indexOf('Ver fuente') === -1, 'not-found must not show a source toggle');
});

test('renderAnswer in English uses the English labels', function () {
  var a = chat.askLocally(DOCS, 'How much does a cleaning cost?', 'en');
  var html = chat.renderAnswer(a, 'en');
  assert.ok(html.indexOf('View source') !== -1);
  assert.ok(html.indexOf('Source:') !== -1);
});

test('renderAnswer marks a Gemini answer as live AI', function () {
  var a = chat.askLocally(DOCS, '¿Cuál es el horario?', 'es');
  a.via = 'gemini';
  var html = chat.renderAnswer(a, 'es');
  assert.ok(html.indexOf('IA en vivo') !== -1);
});

test('renderAnswer escapes HTML in answers', function () {
  var fake = {
    ok: true, found: true, question: 'q', lang: 'es', via: 'rules',
    answer: '<script>alert(1)</script>',
    citations: [{ label: '<b>x</b>', docId: 'doc-horarios' }],
    sourceText: '',
  };
  var html = chat.renderAnswer(fake, 'es');
  assert.ok(html.indexOf('<script>') === -1);
  assert.ok(html.indexOf('&lt;script&gt;') !== -1);
});

test('renderAnswer handles an invalid answer object', function () {
  var html = chat.renderAnswer({ ok: false }, 'es');
  assert.ok(html.indexOf('No se pudo procesar') !== -1);
  assert.ok(chat.renderAnswer(null, 'es').indexOf('No se pudo procesar') !== -1);
});

// ── escapeHtml ─────────────────────────────────────────────────

test('escapeHtml escapes the five characters', function () {
  assert.strictEqual(chat.escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  assert.strictEqual(chat.escapeHtml(null), '');
  assert.strictEqual(chat.escapeHtml(42), '42');
});

// ── log storage ────────────────────────────────────────────────

test('loadLog returns an empty array without a DOM', function () {
  assert.deepStrictEqual(chat.loadLog(), []);
});

test('recordQuestion logs an answered question', function () {
  var log = [];
  var a = chat.askLocally(DOCS, '¿Cuál es el horario?', 'es');
  var r = chat.recordQuestion(log, a);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(log.length, 1);
  assert.strictEqual(log[0].docId, 'doc-horarios');
});
