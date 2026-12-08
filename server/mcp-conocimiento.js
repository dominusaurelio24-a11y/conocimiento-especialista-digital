/**
 * mcp-conocimiento.js — MCP server for the Knowledge Specialist (DOM-18)
 *
 * stdio JSON-RPC 2.0 server (MCP protocol 2024-11-05), no external
 * dependencies — same read-only tools registered in
 * .kiro/settings/mcp.json as `conocimiento-catalogue`:
 *
 *   list_documents   — the knowledge base documents (with provenance)
 *   list_metrics     — the coverage metrics panel (seeded demo data)
 *   answer_question  — answer a question with citations, rules
 *                      engine only (never invents; honest not-found)
 *
 * The tools read the SAME catalogue and retrieval logic as the
 * backend (catalog.js, conocimiento.js, demo-data.js), so the MCP
 * panel verifies the base without reading the code. Read-only:
 * no tool writes, books or contacts anything.
 *
 * Protocol: newline-delimited JSON on stdin, responses on stdout,
 * logs on stderr only. Handles initialize, notifications/initialized,
 * tools/list and tools/call; unknown methods → -32601, unknown
 * tools → -32602, malformed JSON → -32700.
 *
 * Run (stdio):
 *   node server/mcp-conocimiento.js
 *
 * Smoke test:
 *   printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"smoke","version":"0"}}}' \
 *     '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
 *     '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"list_documents","arguments":{}}}' \
 *     | node server/mcp-conocimiento.js
 */

'use strict';

var catalog = require('../public/js/catalog.js');
var engine = require('../public/js/conocimiento.js');
var demoDataLib = require('../public/js/demo-data.js');

var PROTOCOL_VERSION = '2024-11-05';
var SERVER_INFO = { name: 'conocimiento-catalogue', version: '1.0.0' };

// ── Tools (pure, exported for tests) ───────────────────────────

function listDocuments() {
  return catalog.listDocuments().map(function (d) {
    return {
      id: d.id,
      title: d.title,
      source: d.source || null,
      updated: d.updated || null,
      sections: d.sections.map(function (s) {
        return { id: s.id, heading: s.heading, page: s.page || null };
      }),
    };
  });
}

function listMetrics() {
  var data = demoDataLib.seedDemoData(new Date());
  return engine.computeMetrics(data.log, data.documents);
}

function answerQuestion(args) {
  var question = args && args.question;
  if (!question || typeof question !== 'string' || !question.trim()) {
    var err = new Error('question is required');
    err.code = -32602;
    throw err;
  }
  var lang = args.lang === 'es' ? 'es' : 'en';
  var answer = engine.answerQuestion(catalog.listDocuments(), question, lang);
  if (!answer.ok) {
    var err2 = new Error(answer.error || 'could not answer');
    err2.code = -32602;
    throw err2;
  }
  return {
    question: answer.question,
    found: answer.found,
    answer: answer.answer,
    citations: answer.citations || [],
    reason: answer.reason || null,
  };
}

var TOOLS = {
  list_documents: {
    name: 'list_documents',
    description: 'List the knowledge base documents of Clínica Dental Sonrisa Miami (fictional) with provenance (source, updated) and their sections. Read-only.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run: listDocuments,
  },
  list_metrics: {
    name: 'list_metrics',
    description: 'List the coverage metrics panel (questions, answered with source, not found, coverage, documents, sections, top questions) from the seeded demo data. Read-only.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run: listMetrics,
  },
  answer_question: {
    name: 'answer_question',
    description: 'Answer a question from the knowledge base with citations (rules/retrieval engine only). If the question is not in the base it answers honestly that it is not in the base. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'The question to answer.' },
        lang: { type: 'string', enum: ['es', 'en'], description: 'Answer language (default en).' },
      },
      required: ['question'],
      additionalProperties: false,
    },
    run: answerQuestion,
  },
};

function callTool(name, args) {
  var tool = TOOLS[name];
  if (!tool) {
    var err = new Error('Unknown tool: ' + name);
    err.code = -32602;
    throw err;
  }
  if (args && typeof args !== 'object') {
    var argErr = new Error('arguments must be an object');
    argErr.code = -32602;
    throw argErr;
  }
  return tool.run(args || {});
}

// ── JSON-RPC dispatch (pure, exported for tests) ───────────────

function handleRequest(req) {
  if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return { jsonrpc: '2.0', id: (req && typeof req.id !== 'undefined') ? req.id : null,
             error: { code: -32600, message: 'Invalid Request' } };
  }
  var isNotification = typeof req.id === 'undefined';
  var result = null;
  try {
    switch (req.method) {
      case 'initialize': {
        var clientVersion = (req.params && req.params.protocolVersion) || PROTOCOL_VERSION;
        result = {
          protocolVersion: clientVersion,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        };
        break;
      }
      case 'notifications/initialized':
      case 'notifications/cancelled':
        return null; // notification: no response
      case 'tools/list':
        result = {
          tools: Object.keys(TOOLS).map(function (name) {
            return {
              name: TOOLS[name].name,
              description: TOOLS[name].description,
              inputSchema: TOOLS[name].inputSchema,
            };
          }),
        };
        break;
      case 'tools/call': {
        var params = req.params || {};
        var output = callTool(params.name, params.arguments);
        result = {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
          structuredContent: { result: output },
        };
        break;
      }
      default:
        if (isNotification) return null;
        return { jsonrpc: '2.0', id: req.id,
                 error: { code: -32601, message: 'Method not found: ' + req.method } };
    }
  } catch (err) {
    if (isNotification) return null;
    return { jsonrpc: '2.0', id: req.id,
             error: { code: err.code || -32603, message: err.message || 'Internal error' } };
  }
  if (isNotification) return null;
  return { jsonrpc: '2.0', id: req.id, result: result };
}

// ── stdio loop ─────────────────────────────────────────────────

function main() {
  var buffer = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', function (chunk) {
    buffer += chunk;
    var idx;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      var line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      var req = null;
      var response = null;
      try {
        req = JSON.parse(line);
      } catch (e) {
        response = { jsonrpc: '2.0', id: null,
                     error: { code: -32700, message: 'Parse error' } };
      }
      if (req !== null) response = handleRequest(req);
      if (response) process.stdout.write(JSON.stringify(response) + '\n');
    }
  });
  process.stdin.on('end', function () { process.exit(0); });
}

if (require.main === module) main();

module.exports = {
  PROTOCOL_VERSION: PROTOCOL_VERSION,
  SERVER_INFO: SERVER_INFO,
  TOOLS: TOOLS,
  listDocuments: listDocuments,
  listMetrics: listMetrics,
  answerQuestion: answerQuestion,
  callTool: callTool,
  handleRequest: handleRequest,
};
