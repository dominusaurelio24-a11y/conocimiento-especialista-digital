/**
 * chat.js — Q&A widget logic for the Knowledge Specialist (DOM-18)
 *
 * The widget on index.html: a question box, example questions, and
 * answers that always show their source. Flow:
 *   1. The user asks a question (or taps an example).
 *   2. If a live backend URL is configured
 *      (window.CONOCIMIENTO_BACKEND_URL, set at deploy time), the
 *      widget asks POST /api/pregunta — the Gemini path when the
 *      key is set, 503 without it.
 *   3. Without a backend (or when it is down), the widget answers
 *      with the local rule/retrieval engine (conocimiento.js) from
 *      the catalogue loaded in the page — so the demo never breaks.
 *   4. Every answer renders its citation (document → section →
 *      page) with a "View source" toggle that shows the exact
 *      source text. A "not in the knowledge base" answer renders
 *      the honest message plus the human-contact suggestion.
 *
 * Pure helpers (formatCitation, renderAnswer, exampleQuestions,
 * askLocally) are DOM-free and covered by tests. DOM rendering
 * runs only when `document` exists.
 *
 * No ES module syntax — classic script for GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(
      require('./catalog.js'),
      require('./conocimiento.js'),
      require('./i18n.js')
    );
  } else {
    root.ConocimientoChat = factory(
      root.ConocimientoCatalog,
      root.ConocimientoEngine,
      root.ConocimientoI18n
    );
  }
}(typeof self !== 'undefined' ? self : this, function (catalog, engine, i18n) {

  'use strict';

  var STORAGE_KEY = 'conocimiento-v1-qa-log';

  // ── Pure helpers ─────────────────────────────────────────────

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Citation label: "Guide → Opening hours (p. 1)". The label is
  // built from the citation object the engine returns, in the
  // active language.
  function formatCitation(citation, lang) {
    if (!citation) return '';
    return citation.label || '';
  }

  // Example questions for the demo mode: the catalogue FAQ in the
  // active language.
  function exampleQuestions(faq, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    return (faq || []).map(function (f) {
      return (f.q && f.q[l]) || f.q.en || '';
    }).filter(function (q) { return q; });
  }

  // Local answer (rules/retrieval engine): the fallback when there
  // is no backend or it is down. Returns the engine answer plus
  // the source section text for the "View source" toggle.
  function askLocally(documents, question, lang) {
    var answer = engine.answerQuestion(documents, question, lang);
    if (!answer.ok) return answer;
    if (answer.found) {
      var best = engine.retrieve(documents, question, 1, lang)[0];
      answer.sourceText = best
        ? ((best.section.text && best.section.text[lang === 'es' ? 'es' : 'en']) || best.section.text.en)
        : '';
      answer.via = 'rules';
    } else {
      answer.via = 'rules';
    }
    return answer;
  }

  // Render one answer as HTML (string, no DOM needed): the answer
  // text, the citation(s) with "View source" toggles, or the honest
  // not-found message. The "via" line says whether the answer came
  // from the rules engine or from live AI.
  function renderAnswer(answer, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    if (!answer || !answer.ok) {
      return '<p class="answer answer--error">' +
        escapeHtml((l === 'es' ? 'No se pudo procesar la pregunta.' : 'The question could not be processed.')) +
        '</p>';
    }
    var via = answer.via === 'gemini'
      ? i18n.translate('qa.viaGemini', l)
      : i18n.translate('qa.viaRules', l);
    if (!answer.found) {
      return '<div class="answer answer--notfound"><p><strong>' +
        escapeHtml(i18n.translate('qa.notFound', l)) + '</strong></p><p>' +
        escapeHtml(answer.answer) + '</p><p class="answer__via">' +
        escapeHtml(via) + '</p></div>';
    }
    var cites = (answer.citations || []).map(function (c, idx) {
      return '<li><strong>' + escapeHtml(i18n.translate('qa.source', l)) + ':</strong> ' +
        escapeHtml(formatCitation(c, l)) +
        (idx === 0 && answer.sourceText
          ? ' <details class="answer__source"><summary>' +
            escapeHtml(i18n.translate('qa.viewSource', l)) +
            '</summary><p>' + escapeHtml(answer.sourceText) + '</p></details>'
          : '') +
        '</li>';
    }).join('');
    return '<div class="answer"><p>' + escapeHtml(answer.answer) + '</p>' +
      '<ul class="answer__citations">' + cites + '</ul>' +
      '<p class="answer__via">' + escapeHtml(via) + '</p></div>';
  }

  // ── Question log (demo, localStorage) ────────────────────────

  function loadLog() {
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (e) { /* corrupted demo storage: start empty */ }
    return [];
  }

  function saveLog(log) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
      }
    } catch (e) { /* demo storage is best-effort */ }
  }

  function recordQuestion(log, answer) {
    var entry = {
      question: answer.question,
      lang: answer.lang,
      found: answer.found,
      docId: answer.found && answer.citations.length ? answer.citations[0].docId : null,
      sectionId: null,
      at: new Date().toISOString(),
    };
    var logged = engine.logQuestion(log, entry);
    if (logged.ok) saveLog(logged.log);
    return logged;
  }

  // ── DOM ──────────────────────────────────────────────────────

  function initChat(doc, options) {
    if (typeof document === 'undefined' || !doc) return null;
    var opts = options || {};
    var catalogData = opts.catalog || catalog;
    var documents = catalogData.listDocuments();
    var faq = catalogData.listFaq();
    var lang = i18n.init(doc);
    var backendUrl = (typeof window !== 'undefined' && window.CONOCIMIENTO_BACKEND_URL) || '';

    var input = doc.getElementById('qa-input');
    var button = doc.getElementById('qa-ask');
    var answers = doc.getElementById('qa-answers');
    var examples = doc.getElementById('qa-examples');
    var businessBtn = doc.getElementById('business-switch');
    var businessLabel = doc.getElementById('business-name');
    var log = loadLog();

    function renderExamples() {
      if (!examples) return;
      examples.innerHTML = exampleQuestions(faq, lang).map(function (q) {
        return '<button type="button" class="button button--secondary qa-example">' +
          escapeHtml(q) + '</button>';
      }).join(' ');
      Array.prototype.forEach.call(examples.querySelectorAll('.qa-example'), function (btn) {
        btn.addEventListener('click', function () {
          if (input) input.value = btn.textContent;
          ask(btn.textContent);
        });
      });
    }

    function showAnswer(answer) {
      if (!answers) return;
      var block = doc.createElement('article');
      block.className = 'qa-turn';
      block.innerHTML = '<p class="qa-turn__q"><strong>' +
        escapeHtml(answer.question || '') + '</strong></p>' +
        renderAnswer(answer, lang);
      answers.insertBefore(block, answers.firstChild);
    }

    function ask(question) {
      var q = String(question || '').trim();
      if (!q) return;
      if (backendUrl && typeof fetch !== 'undefined') {
        fetch(backendUrl.replace(/\/$/, '') + '/api/pregunta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: q, lang: lang }),
        }).then(function (res) { return res.json().then(function (body) { return { status: res.status, body: body }; }); })
          .then(function (r) {
            if (r.status === 200 && r.body && r.body.ok) {
              r.body.via = r.body.via || 'gemini';
              recordQuestion(log, r.body);
              showAnswer(r.body);
            } else {
              var local = askLocally(documents, q, lang);
              recordQuestion(log, local);
              showAnswer(local);
            }
          })
          .catch(function () {
            var local = askLocally(documents, q, lang);
            recordQuestion(log, local);
            showAnswer(local);
          });
      } else {
        var local = askLocally(documents, q, lang);
        recordQuestion(log, local);
        showAnswer(local);
      }
    }

    renderExamples();
    if (businessLabel) {
      businessLabel.textContent = catalogData.BUSINESS.name;
    }
    if (businessBtn) {
      businessBtn.addEventListener('click', function () {
        // Switch to the second business (academia): same engine,
        // only the catalogue file changes.
        var other = (typeof window !== 'undefined' && window.ConocimientoCatalogAcademia)
          ? window.ConocimientoCatalogAcademia : null;
        if (!other) return;
        var swap = catalogData;
        catalogData = other;
        documents = catalogData.listDocuments();
        faq = catalogData.listFaq();
        businessLabel.textContent = catalogData.BUSINESS.name;
        businessBtn.textContent = swap.BUSINESS.name;
        renderExamples();
        if (answers) answers.innerHTML = '';
      });
    }
    if (button) {
      button.addEventListener('click', function () { ask(input ? input.value : ''); });
    }
    if (input) {
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') ask(input.value);
      });
    }
    var toggle = doc.getElementById('lang-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        lang = i18n.toggleLang(lang);
        i18n.saveLang(lang);
        i18n.applyI18n(doc, lang);
        toggle.textContent = i18n.translate('lang.toggle', lang);
        renderExamples();
      });
    }
    return { ask: ask, lang: lang };
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    escapeHtml: escapeHtml,
    formatCitation: formatCitation,
    exampleQuestions: exampleQuestions,
    askLocally: askLocally,
    renderAnswer: renderAnswer,
    loadLog: loadLog,
    saveLog: saveLog,
    recordQuestion: recordQuestion,
    initChat: initChat,
  };
}));
