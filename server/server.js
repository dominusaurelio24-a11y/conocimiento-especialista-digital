/**
 * server.js — Knowledge Specialist backend (DOM-18)
 *
 * Same pattern as Aura (specialist #1) and DOM-15: Node + Express,
 * static frontend served from ../public, Gemini free tier via
 * GEMINI_API_KEY from process.env (server/.env, never committed,
 * never sent to the browser).
 *
 * This backend serves Q&A WITH CITATIONS from the business's own
 * knowledge base (catalog.js), not a general chat. Routes:
 *
 *   GET  /api/health        — { status, gemini, model }
 *   GET  /api/catalog       — business + hours + services + offers + documents
 *   GET  /api/documentos    — the knowledge base (with provenance)
 *   POST /api/documentos    — add a document (operator, validated)
 *   DELETE /api/documentos/:id — remove a document (operator)
 *   POST /api/buscar        — retrieval only: top sections + scores
 *   POST /api/pregunta      — answer with citations: rule answer,
 *                              or Gemini rephrase of the retrieved
 *                              evidence (503 without a key)
 *   GET  /api/faq           — example questions (demo mode)
 *   GET  /api/preguntas     — question log (seeded demo data)
 *   GET  /api/metricas      — coverage metrics panel
 *
 * How /api/pregunta works (the Aprendiz discipline, server-side):
 * the retrieval engine (conocimiento.js) runs FIRST and returns
 * the evidence (section sentences + citation). If there is no
 * evidence the endpoint answers with the honest not-found message
 * — it never asks Gemini to guess. If there IS evidence, Gemini
 * rephrases ONLY that evidence in the requested language, with the
 * citation attached; the model is told to answer only from the
 * evidence and to say it does not know otherwise. If Gemini is not
 * configured the endpoint answers 503 (like Aura/DOM-15) and the
 * frontend falls back to the rule-based answer silently, so the
 * demo never breaks. If the Gemini call itself fails the endpoint
 * answers 502 for the same reason. Pass { "rules": true } to get
 * the rule-based answer without Gemini.
 *
 * The Gemini model is GEMINI_MODEL in env (default
 * 'gemini-flash-lite-latest', same as Aura/DOM-15); the Supervisor
 * confirms the exact model at deploy time. The live call is verified
 * at deploy, when the Supervisor recovers the Gemini API key in AI
 * Studio and sets it in the Render env — the key is never written
 * in the repo, the board or the chat.
 *
 * Run:
 *   cd server && npm install && node server.js
 */

'use strict';

require('dotenv').config();

var express = require('express');
var cors = require('cors');
var path = require('path');
var GoogleGenerativeAI = null;
try {
  GoogleGenerativeAI = require('@google/generative-ai').GoogleGenerativeAI;
} catch (e) {
  // @google/generative-ai not installed (npm install not run yet):
  // the server still starts and serves the rule-based endpoints;
  // /api/pregunta answers 503 until the dependency is installed.
  console.warn('[Conocimiento] @google/generative-ai not installed — run npm install in server/');
}

// ── Load shared modules from public/js ─────────────────────────

var catalog = require('../public/js/catalog.js');
var engine = require('../public/js/conocimiento.js');
var demoDataLib = require('../public/js/demo-data.js');

// ── System prompt (knowledge base as ground truth) ─────────────

function buildSystemPrompt(cat) {
  var docs = cat.listDocuments().map(function (d) {
    var title = (d.title && d.title.en) || '';
    var sections = d.sections.map(function (s) {
      return '  - ' + s.id + ' | ' + ((s.heading && s.heading.en) || '') + ' (p. ' + (s.page || '?') + ')';
    }).join('\n');
    return '- ' + d.id + ' | ' + title + ' (source: ' + (d.source || 'unknown') + ', updated ' + (d.updated || 'unknown') + ')\n' + sections;
  }).join('\n');
  var b = cat.BUSINESS;
  return 'You are the AI knowledge assistant of ' + b.name +
    ', a fictional dental clinic in Miami, FL (demo business).\n\n' +
    'Business details:\n' +
    '- Address: ' + b.address + '\n' +
    '- Phone: ' + b.phone + '\n' +
    '- Hours: ' + cat.HOURS.label.en + '\n\n' +
    'Knowledge base (the ONLY source you may use — document → section → page):\n' + docs + '\n\n' +
    'Behaviour rules:\n' +
    '1. Answer ONLY from the evidence given in the request. Never invent prices, hours, services, availability, testimonials or real-business data. If the evidence does not cover the question, say so honestly: "This is not in our knowledge base."\n' +
    '2. Keep every fact and number exactly as in the evidence. Never rephrase a price, a time or a phone number differently.\n' +
    '3. Be warm, professional, and brief (under 120 words). Answer in the requested language (Spanish or English).\n' +
    '4. Never present an inference as a fact. If the evidence says the guide does not diagnose, repeat that — do not diagnose.\n' +
    '5. Never ask for payment data. This is a demo: no real payments, no real WhatsApp.\n' +
    '6. Say you are the AI assistant when asked; never claim to be human.';
}

// ── Gemini setup ───────────────────────────────────────────────

var GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
var GEMINI_KEY = process.env.GEMINI_API_KEY;
var geminiModel = null;

if (GEMINI_KEY && GoogleGenerativeAI) {
  try {
    var genAI = new GoogleGenerativeAI(GEMINI_KEY);
    geminiModel = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: buildSystemPrompt(catalog),
    });
    console.log('[Conocimiento] Gemini model loaded: ' + GEMINI_MODEL);
  } catch (err) {
    console.error('[Conocimiento] Failed to init Gemini:', err.message);
  }
} else if (!GEMINI_KEY) {
  console.warn('[Conocimiento] GEMINI_API_KEY not set — /api/pregunta will return 503');
}

// ── In-memory store (seeded demo data) ─────────────────────────

var _data = demoDataLib.seedDemoData(new Date());
var _store = engine.createStore(_data.documents);
var _log = _data.log.slice();

function documents() { return _store.listDocuments(); }

// ── Rule-based answer (exported for tests) ─────────────────────

function answerWithRules(question, lang) {
  return engine.answerQuestion(documents(), question, lang);
}

// ── Express ────────────────────────────────────────────────────

var app = express();
var PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve the public folder so the same Node process can serve the full site.
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── GET /api/health ────────────────────────────────────────────

app.get('/api/health', function (_req, res) {
  res.json({
    status: 'ok',
    gemini: !!geminiModel,
    model: geminiModel ? GEMINI_MODEL : null,
  });
});

// ── GET /api/catalog ───────────────────────────────────────────

app.get('/api/catalog', function (_req, res) {
  res.json({
    business: catalog.BUSINESS,
    hours: catalog.HOURS,
    services: catalog.listServices(),
    offers: catalog.listOffers(),
    documents: documents().map(function (d) {
      return { id: d.id, title: d.title, source: d.source, updated: d.updated,
               sections: d.sections.length };
    }),
  });
});

// ── GET /api/documentos ────────────────────────────────────────

app.get('/api/documentos', function (_req, res) {
  return res.json({ documents: documents() });
});

// ── POST /api/documentos ───────────────────────────────────────
// Body: a full document { id, title, source?, updated?, sections }.
// Validated by the engine store; 400 on invalid data, 409 on a
// duplicate id.

app.post('/api/documentos', function (req, res) {
  var doc = req.body || {};
  var result = _store.addDocument(doc);
  if (!result.ok) {
    var status = result.error && result.error.indexOf('already exists') !== -1 ? 409 : 400;
    return res.status(status).json({ error: result.error });
  }
  _data.documents = documents();
  return res.status(201).json({ document: result.document });
});

// ── DELETE /api/documentos/:id ─────────────────────────────────

app.delete('/api/documentos/:id', function (req, res) {
  var result = _store.removeDocument(req.params.id);
  if (!result.ok) {
    return res.status(404).json({ error: result.error });
  }
  _data.documents = documents();
  return res.json({ document: result.document });
});

// ── POST /api/buscar ───────────────────────────────────────────
// Body: { question: "...", lang?: 'es'|'en', topN?: 3 }
// Retrieval only: top sections with scores and citations, no
// generated text. The frontend and the operator panel use it to
// show WHY an answer cites a document.

app.post('/api/buscar', function (req, res) {
  var body = req.body || {};
  var question = body.question;
  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'question is required' });
  }
  var lang = body.lang === 'es' ? 'es' : 'en';
  var topN = typeof body.topN === 'number' && body.topN > 0 ? body.topN : 3;
  var results = engine.retrieve(documents(), question, topN, lang);
  return res.json({
    question: question.trim(),
    results: results.map(function (r) {
      return {
        docId: r.docId,
        sectionId: r.sectionId,
        citation: engine.citationFor(r, lang),
        score: r.score,
        matchedTerms: r.matchedTerms,
      };
    }),
  });
});

// ── POST /api/pregunta ─────────────────────────────────────────
// Body: { question: "...", lang?: 'es'|'en', rules?: true }
// rules=true → rule-based answer (200, no Gemini needed).
// Otherwise Gemini rephrases the retrieved evidence; 503 without
// a key; the honest not-found answer needs no Gemini at all.

app.post('/api/pregunta', async function (req, res) {
  var body = req.body || {};
  var question = body.question;
  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'question is required' });
  }
  var lang = body.lang === 'es' ? 'es' : 'en';
  var answer = answerWithRules(question, lang);
  if (!answer.ok) {
    return res.status(400).json({ error: answer.error });
  }
  // Log the question (demo log, in memory).
  var logged = engine.logQuestion(_log, {
    question: answer.question,
    lang: lang,
    found: answer.found,
    docId: answer.found && answer.citations.length ? answer.citations[0].docId : null,
    sectionId: null,
    at: new Date().toISOString(),
  });
  if (logged.ok) _log = logged.log;
  // Honest not-found: no Gemini needed, no guessing.
  if (!answer.found) {
    answer.via = 'rules';
    return res.json(answer);
  }
  if (body.rules === true) {
    answer.via = 'rules';
    return res.json(answer);
  }
  if (!geminiModel) {
    return res.status(503).json({ error: 'AI backend not configured — missing GEMINI_API_KEY' });
  }
  var context = 'Retrieved evidence (ground truth — answer ONLY from this, keep every fact and number exactly):\n' +
    '- evidence: ' + answer.answer + '\n' +
    '- citation: ' + answer.citations[0].label + '\n' +
    'Question (' + (lang === 'es' ? 'Spanish' : 'English') + '): ' + answer.question + '\n' +
    'Answer in ' + (lang === 'es' ? 'Spanish' : 'English') + ', under 120 words, citing the source.';
  try {
    var result = await geminiModel.generateContent(context);
    var text = result.response.text().trim() || answer.answer;
    answer.answer = text;
    answer.via = 'gemini';
    answer.ruleAnswer = engine.answerQuestion(documents(), question, lang).answer;
    return res.json(answer);
  } catch (err) {
    console.error('[Conocimiento] /api/pregunta Gemini error:', err.message);
    return res.status(502).json({ error: 'Gemini request failed: ' + err.message });
  }
});

// ── GET /api/faq ───────────────────────────────────────────────

app.get('/api/faq', function (_req, res) {
  return res.json({ faq: catalog.listFaq() });
});

// ── GET /api/preguntas ─────────────────────────────────────────

app.get('/api/preguntas', function (_req, res) {
  return res.json({ log: _log });
});

// ── GET /api/metricas ──────────────────────────────────────────

app.get('/api/metricas', function (_req, res) {
  return res.json(engine.computeMetrics(_log, documents()));
});

// ── Start ──────────────────────────────────────────────────────

if (require.main === module) {
  app.listen(PORT, function () {
    console.log('[Conocimiento] Server listening on http://localhost:' + PORT);
    if (!geminiModel) {
      console.warn('[Conocimiento] WARNING: Gemini not configured. Add GEMINI_API_KEY to server/.env');
    }
  });
}

module.exports = app;
module.exports.buildSystemPrompt = buildSystemPrompt;
module.exports.answerWithRules = answerWithRules;
module.exports.documents = documents;
module.exports.GEMINI_MODEL = GEMINI_MODEL;
