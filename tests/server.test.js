/**
 * tests/server.test.js — HTTP endpoints of the Knowledge Specialist backend
 *
 * The live Gemini call itself is NOT tested here: it needs the free
 * key, which the Supervisor recovers in AI Studio at deploy time.
 * The server is started on an ephemeral port with plain node http —
 * no test framework, no extra deps beyond the server's own.
 *
 * Run: node --test tests/server.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var http = require('http');
var server = require('../server/server.js');
var catalog = require('../public/js/catalog.js');

var PORT = 0;
var srv = null;

test.before(function () {
  return new Promise(function (resolve, reject) {
    srv = server.listen(0, '127.0.0.1', function () {
      PORT = srv.address().port;
      resolve();
    });
    srv.on('error', reject);
  });
});

test.after(function () {
  return new Promise(function (resolve) { srv.close(resolve); });
});

function request(method, path, body) {
  return new Promise(function (resolve, reject) {
    var payload = body ? JSON.stringify(body) : null;
    var req = http.request({
      host: '127.0.0.1', port: PORT, path: path, method: method,
      headers: payload
        ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
        : {},
    }, function (res) {
      var chunks = '';
      res.on('data', function (c) { chunks += c; });
      res.on('end', function () {
        var parsed = null;
        try { parsed = JSON.parse(chunks); } catch (e) { parsed = null; }
        resolve({ status: res.statusCode, body: parsed, raw: chunks });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ── System prompt (ground truth) ─────────────────────────────────

test('buildSystemPrompt lists the knowledge base and the never-invent rule', function () {
  var prompt = server.buildSystemPrompt(catalog);
  catalog.listDocuments().forEach(function (d) {
    assert.ok(prompt.indexOf(d.id) !== -1, 'prompt missing document ' + d.id);
  });
  assert.ok(prompt.indexOf('Never invent prices') !== -1);
  assert.ok(prompt.indexOf('not in our knowledge base') !== -1);
  assert.ok(prompt.indexOf(catalog.BUSINESS.name) !== -1);
  assert.ok(prompt.indexOf('never claim to be human') !== -1);
});

// ── Rule engine on the server ────────────────────────────────────

test('answerWithRules answers the hours question with a citation', function () {
  var a = server.answerWithRules('¿Cuál es el horario?', 'es');
  assert.strictEqual(a.found, true);
  assert.strictEqual(a.citations[0].docId, 'doc-horarios');
  assert.ok(a.answer.indexOf('lunes a sábado') !== -1);
});

test('answerWithRules is honestly not found for the implant question', function () {
  var a = server.answerWithRules('¿Cuánto cuesta un implante dental?', 'es');
  assert.strictEqual(a.found, false);
  assert.strictEqual(a.reason, 'not_in_knowledge_base');
});

// ── HTTP ─────────────────────────────────────────────────────────

test('GET /api/health reports ok and gemini=false without a key', async function () {
  var r = await request('GET', '/api/health');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.status, 'ok');
  assert.strictEqual(r.body.gemini, false);
});

test('GET /api/catalog returns the clinic, 4 services and 6 documents', async function () {
  var r = await request('GET', '/api/catalog');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.business.name, 'Clínica Dental Sonrisa Miami');
  assert.strictEqual(r.body.services.length, 4);
  assert.strictEqual(r.body.offers.length, 3);
  assert.strictEqual(r.body.documents.length, 6);
  assert.strictEqual(r.body.documents[0].sections, 2);
});

test('GET /api/documentos returns the 6 knowledge documents with provenance', async function () {
  var r = await request('GET', '/api/documentos');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.documents.length, 6);
  assert.ok(r.body.documents[0].source);
  assert.ok(r.body.documents[0].updated);
  assert.ok(r.body.documents[0].sections.length > 0);
});

test('POST /api/buscar returns the top section with score and citation', async function () {
  var r = await request('POST', '/api/buscar', { question: '¿Cuál es el horario?', lang: 'es' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.results[0].docId, 'doc-horarios');
  assert.strictEqual(r.body.results[0].sectionId, 'horarios');
  assert.ok(r.body.results[0].score >= 4);
  assert.strictEqual(r.body.results[0].citation.page, 1);
});

test('POST /api/buscar returns no results for a question outside the base', async function () {
  var r = await request('POST', '/api/buscar', { question: '¿Cuánto cuesta un implante dental?', lang: 'es' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.results.length, 0);
});

test('POST /api/buscar answers 400 without a question', async function () {
  var r = await request('POST', '/api/buscar', {});
  assert.strictEqual(r.status, 400);
});

test('GET /api/preguntas returns the seeded question log (10)', async function () {
  var r = await request('GET', '/api/preguntas');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.log.length, 10);
});

test('GET /api/metricas returns the seed metrics (10 questions, 80% coverage)', async function () {
  var r = await request('GET', '/api/metricas');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.totalQuestions, 10);
  assert.strictEqual(r.body.answeredWithSource, 8);
  assert.strictEqual(r.body.notFound, 2);
  assert.strictEqual(r.body.coverage, 80);
});

// NOTE: the /api/pregunta tests below log questions into the demo
// log, so the counts above must be checked BEFORE them.

test('POST /api/pregunta with rules=true returns the rule answer (200, via rules)', async function () {
  var r = await request('POST', '/api/pregunta', { question: '¿Cuál es el horario?', lang: 'es', rules: true });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.via, 'rules');
  assert.strictEqual(r.body.found, true);
  assert.ok(r.body.answer.indexOf('lunes a sábado') !== -1);
  assert.strictEqual(r.body.citations[0].docId, 'doc-horarios');
});

test('POST /api/pregunta without rules answers 503 without a Gemini key (like Aura)', async function () {
  var r = await request('POST', '/api/pregunta', { question: '¿Cuál es el horario?', lang: 'es' });
  assert.strictEqual(r.status, 503);
  assert.ok(r.body.error);
});

test('POST /api/pregunta answers the not-found question with 200 (no Gemini needed)', async function () {
  var r = await request('POST', '/api/pregunta', { question: '¿Cuánto cuesta un implante dental?', lang: 'es' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.found, false);
  assert.strictEqual(r.body.via, 'rules');
  assert.ok(r.body.answer.indexOf('No está en nuestra base') !== -1);
});

test('POST /api/pregunta answers 400 without a question', async function () {
  var r = await request('POST', '/api/pregunta', { rules: true });
  assert.strictEqual(r.status, 400);
});

test('GET /api/faq returns the 6 example questions', async function () {
  var r = await request('GET', '/api/faq');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.faq.length, 6);
});

test('POST /api/documentos adds a document (201) and it is retrievable', async function () {
  var doc = {
    id: 'doc-http-test',
    title: { en: 'HTTP Test Document', es: 'Documento de prueba HTTP' },
    source: 'HTTP test (demo)',
    updated: '2026-12-07',
    sections: [{
      id: 'sec-http',
      heading: { en: 'HTTP section', es: 'Sección HTTP' },
      page: 1,
      keywords: ['http-test'],
      text: { en: 'This is an HTTP test section about http-test topics.', es: 'Esta es una sección de prueba HTTP sobre temas http-test.' },
    }],
  };
  var r = await request('POST', '/api/documentos', doc);
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.body.document.id, 'doc-http-test');
  var r2 = await request('GET', '/api/documentos');
  assert.strictEqual(r2.body.documents.length, 7);
  var r3 = await request('POST', '/api/buscar', { question: 'http-test topics', lang: 'en' });
  assert.ok(r3.body.results.length > 0);
  assert.strictEqual(r3.body.results[0].docId, 'doc-http-test');
});

test('POST /api/documentos answers 409 for a duplicate id', async function () {
  var r = await request('POST', '/api/documentos', {
    id: 'doc-horarios',
    title: { en: 'Dup', es: 'Dup' },
    sections: [{ id: 's', heading: { en: 'S', es: 'S' }, text: { en: 'T', es: 'T' } }],
  });
  assert.strictEqual(r.status, 409);
});

test('POST /api/documentos answers 400 for an invalid document', async function () {
  var r = await request('POST', '/api/documentos', { id: 'doc-bad' });
  assert.strictEqual(r.status, 400);
});

test('DELETE /api/documentos/:id removes the test document', async function () {
  var r = await request('DELETE', '/api/documentos/doc-http-test');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.document.id, 'doc-http-test');
  var r2 = await request('GET', '/api/documentos');
  assert.strictEqual(r2.body.documents.length, 6);
});

test('DELETE /api/documentos/:id answers 404 for an unknown id', async function () {
  var r = await request('DELETE', '/api/documentos/doc-nope');
  assert.strictEqual(r.status, 404);
});

test('the frontend index is served statically', async function () {
  var r = await request('GET', '/index.html');
  assert.strictEqual(r.status, 200);
  assert.ok(r.raw.indexOf('Especialista de Conocimiento') !== -1);
});

test('the operator dashboard is served statically', async function () {
  var r = await request('GET', '/dashboard.html');
  assert.strictEqual(r.status, 200);
  assert.ok(r.raw.indexOf('Panel del operador') !== -1);
});
