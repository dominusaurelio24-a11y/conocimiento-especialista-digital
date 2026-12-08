/**
 * tests/mcp.test.js — MCP server (DOM-18)
 *
 * The stdio JSON-RPC server registers three read-only tools:
 * list_documents, list_metrics and answer_question (rules engine
 * only). The live stdio loop is not tested here; handleRequest and
 * the tool functions are.
 *
 * Run: node --test tests/mcp.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var mcp = require('../server/mcp-conocimiento.js');

// ── Tools ──────────────────────────────────────────────────────

test('listDocuments returns the 6 clinic documents with provenance', function () {
  var docs = mcp.listDocuments();
  assert.strictEqual(docs.length, 6);
  docs.forEach(function (d) {
    assert.ok(d.id && d.title.en && d.title.es);
    assert.ok(d.source && d.updated);
    assert.ok(Array.isArray(d.sections) && d.sections.length > 0);
    d.sections.forEach(function (s) {
      assert.ok(s.id && s.heading.en && typeof s.page === 'number');
    });
  });
});

test('listMetrics returns the seed metrics (10 questions, 80% coverage)', function () {
  var m = mcp.listMetrics();
  assert.strictEqual(m.totalQuestions, 10);
  assert.strictEqual(m.answeredWithSource, 8);
  assert.strictEqual(m.notFound, 2);
  assert.strictEqual(m.coverage, 80);
  assert.strictEqual(m.documents, 6);
});

test('answerQuestion answers the hours question with a citation', function () {
  var a = mcp.answerQuestion({ question: '¿Cuál es el horario?', lang: 'es' });
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('lunes a sábado') !== -1);
  assert.strictEqual(a.citations[0].docId, 'doc-horarios');
  assert.strictEqual(a.reason, 'answered_with_source');
});

test('answerQuestion is honestly not found for the implant question', function () {
  var a = mcp.answerQuestion({ question: '¿Cuánto cuesta un implante dental?', lang: 'es' });
  assert.strictEqual(a.found, false);
  assert.ok(a.answer.indexOf('No está en nuestra base') !== -1);
  assert.deepStrictEqual(a.citations, []);
});

test('answerQuestion defaults to English', function () {
  var a = mcp.answerQuestion({ question: 'How much does a cleaning cost?' });
  assert.strictEqual(a.found, true);
  assert.ok(a.answer.indexOf('US$89') !== -1);
});

test('answerQuestion throws -32602 without a question', function () {
  assert.throws(function () { mcp.answerQuestion({}); }, function (err) {
    return err.code === -32602;
  });
  assert.throws(function () { mcp.answerQuestion({ question: '   ' }); }, function (err) {
    return err.code === -32602;
  });
});

test('callTool rejects an unknown tool with -32602', function () {
  assert.throws(function () { mcp.callTool('nope', {}); }, function (err) {
    return err.code === -32602;
  });
});

test('callTool rejects non-object arguments with -32602', function () {
  assert.throws(function () { mcp.callTool('list_documents', 'x'); }, function (err) {
    return err.code === -32602;
  });
});

// ── JSON-RPC dispatch ──────────────────────────────────────────

test('handleRequest answers initialize with the protocol version', function () {
  var res = mcp.handleRequest({
    jsonrpc: '2.0', id: 1, method: 'initialize',
    params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 't', version: '0' } },
  });
  assert.strictEqual(res.jsonrpc, '2.0');
  assert.strictEqual(res.id, 1);
  assert.strictEqual(res.result.protocolVersion, '2024-11-05');
  assert.strictEqual(res.result.serverInfo.name, 'conocimiento-catalogue');
});

test('handleRequest lists the 3 tools', function () {
  var res = mcp.handleRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.strictEqual(res.result.tools.length, 3);
  var names = res.result.tools.map(function (t) { return t.name; });
  assert.ok(names.indexOf('list_documents') !== -1);
  assert.ok(names.indexOf('list_metrics') !== -1);
  assert.ok(names.indexOf('answer_question') !== -1);
});

test('handleRequest calls list_metrics and returns structured content', function () {
  var res = mcp.handleRequest({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'list_metrics', arguments: {} },
  });
  assert.strictEqual(res.result.structuredContent.result.coverage, 80);
  assert.ok(res.result.content[0].text.indexOf('answeredWithSource') !== -1);
});

test('handleRequest calls answer_question and returns the answer', function () {
  var res = mcp.handleRequest({
    jsonrpc: '2.0', id: 4, method: 'tools/call',
    params: { name: 'answer_question', arguments: { question: '¿Cuál es el horario?', lang: 'es' } },
  });
  assert.strictEqual(res.result.structuredContent.result.found, true);
});

test('handleRequest returns -32601 for an unknown method', function () {
  var res = mcp.handleRequest({ jsonrpc: '2.0', id: 5, method: 'nope' });
  assert.strictEqual(res.error.code, -32601);
});

test('handleRequest returns -32602 for an unknown tool', function () {
  var res = mcp.handleRequest({
    jsonrpc: '2.0', id: 6, method: 'tools/call',
    params: { name: 'nope', arguments: {} },
  });
  assert.strictEqual(res.error.code, -32602);
});

test('handleRequest returns -32600 for an invalid request', function () {
  var res = mcp.handleRequest({ method: 'tools/list' });
  assert.strictEqual(res.error.code, -32600);
  assert.strictEqual(res.id, null);
});

test('handleRequest returns null for notifications (no response)', function () {
  assert.strictEqual(mcp.handleRequest({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  assert.strictEqual(mcp.handleRequest({ jsonrpc: '2.0', method: 'nope' }), null);
});

test('the MCP server name and protocol version are pinned', function () {
  assert.strictEqual(mcp.SERVER_INFO.name, 'conocimiento-catalogue');
  assert.strictEqual(mcp.PROTOCOL_VERSION, '2024-11-05');
  assert.strictEqual(Object.keys(mcp.TOOLS).length, 3);
});
