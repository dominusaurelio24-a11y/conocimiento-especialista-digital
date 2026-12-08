/**
 * dashboard.js — Operator panel logic for the Knowledge Specialist (DOM-18)
 *
 * Renders the seed demo data (public/js/demo-data.js) as the
 * operator panel: the knowledge base (documents with provenance,
 * add / remove), the question log, the unanswered questions (the
 * gaps the operator must fill), the top questions and the metrics
 * (answered with source, not found, coverage, documents, sections).
 *
 * State lives in localStorage (demo): the seed is stored once and
 * document add/remove updates it. Pure helpers (buildDashboardModel,
 * formatCoverage, documentSummary) are DOM-free and covered by
 * tests. DOM rendering runs only when `document` exists.
 *
 * No ES module syntax — classic script for GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(
      require('./catalog.js'),
      require('./conocimiento.js'),
      require('./demo-data.js'),
      require('./i18n.js')
    );
  } else {
    root.ConocimientoDashboard = factory(
      root.ConocimientoCatalog,
      root.ConocimientoEngine,
      root.ConocimientoDemoData,
      root.ConocimientoI18n
    );
  }
}(typeof self !== 'undefined' ? self : this, function (catalog, engine, demoData, i18n) {

  'use strict';

  var STORAGE_KEY = 'conocimiento-v1-dashboard-demo';

  // ── Pure helpers ─────────────────────────────────────────────

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatCoverage(metrics) {
    if (!metrics || !metrics.totalQuestions) return '0%';
    return metrics.coverage + '%';
  }

  // One line per document for the panel: title, sections, source,
  // last update — provenance stays visible to the operator.
  function documentSummary(doc, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var title = (doc.title && doc.title[l]) || doc.title.en;
    return {
      id: doc.id,
      title: title,
      sections: (doc.sections || []).length,
      source: doc.source || '',
      updated: doc.updated || '',
    };
  }

  // Build the view model the panel renders: documents (with
  // summaries), metrics, top questions, unanswered questions, and
  // the full question log.
  function buildDashboardModel(data) {
    var documents = data.documents || [];
    var log = data.log || [];
    var metrics = data.metrics || engine.computeMetrics(log, documents);
    return {
      documents: documents.map(function (d) { return documentSummary(d, 'es'); }),
      metrics: metrics,
      coverage: formatCoverage(metrics),
      topQuestions: metrics.topQuestions || [],
      unanswered: demoData.unansweredQuestions(data),
      log: log,
    };
  }

  // ── Storage (demo) ───────────────────────────────────────────

  function loadData(seedFn) {
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.log) && Array.isArray(parsed.documents)) return parsed;
        }
      }
    } catch (e) { /* corrupted demo storage: re-seed */ }
    var data = seedFn();
    saveData(data);
    return data;
  }

  function saveData(data) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) { /* demo storage is best-effort */ }
  }

  function resetData(seedFn) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* ignore */ }
    return loadData(seedFn);
  }

  // Add a document to the operator's base (validated by the engine
  // store) and refresh metrics; remove does the same. Both persist
  // the demo state.
  function addDocumentToData(data, doc) {
    var store = engine.createStore(data.documents || []);
    var res = store.addDocument(doc);
    if (!res.ok) return res;
    data.documents = store.listDocuments();
    data.metrics = engine.computeMetrics(data.log || [], data.documents);
    saveData(data);
    return res;
  }

  function removeDocumentFromData(data, docId) {
    var store = engine.createStore(data.documents || []);
    var res = store.removeDocument(docId);
    if (!res.ok) return res;
    data.documents = store.listDocuments();
    data.metrics = engine.computeMetrics(data.log || [], data.documents);
    saveData(data);
    return res;
  }

  // ── DOM rendering ────────────────────────────────────────────

  function renderMetrics(metrics, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    function cell(key, value) {
      return '<div class="metric"><dt>' + escapeHtml(i18n.translate(key, l)) +
        '</dt><dd>' + escapeHtml(String(value)) + '</dd></div>';
    }
    return '<dl class="metrics">' +
      cell('metrics.total', metrics.totalQuestions) +
      cell('metrics.answered', metrics.answeredWithSource) +
      cell('metrics.notFound', metrics.notFound) +
      cell('metrics.coverage', metrics.coverage + '%') +
      cell('metrics.documents', metrics.documents) +
      cell('metrics.sections', metrics.sections) +
      '</dl>';
  }

  function renderDashboard(container, data, lang) {
    if (typeof document === 'undefined' || !container) return null;
    var model = buildDashboardModel(data);
    var l = lang || 'es';

    var docsHTML = model.documents.length === 0
      ? '<p class="empty">' + (l === 'es' ? 'Sin documentos.' : 'No documents.') + '</p>'
      : model.documents.map(function (d) {
          return '<article class="card"><h4>' + escapeHtml(d.title) + '</h4><p>' +
            escapeHtml(d.sections) + ' ' + (l === 'es' ? 'secciones' : 'sections') +
            ' · ' + escapeHtml(d.source) + ' · ' + (l === 'es' ? 'actualizado' : 'updated') +
            ' ' + escapeHtml(d.updated) + '</p>' +
            '<button type="button" class="button button--secondary" data-doc-remove="' +
            escapeHtml(d.id) + '">' + escapeHtml(i18n.translate('dashboard.removeDoc', l)) +
            '</button></article>';
        }).join('');

    var topHTML = model.topQuestions.length === 0
      ? '<p class="empty">' + (l === 'es' ? 'Sin preguntas aún.' : 'No questions yet.') + '</p>'
      : '<ol>' + model.topQuestions.map(function (q) {
          return '<li>' + escapeHtml(q.question) + ' — <strong>' + q.count + '×</strong> ' +
            (q.found
              ? (l === 'es' ? '(con fuente)' : '(with source)')
              : (l === 'es' ? '(sin respuesta)' : '(no answer)')) + '</li>';
        }).join('') + '</ol>';

    var unansweredHTML = model.unanswered.length === 0
      ? '<p class="empty">' + (l === 'es' ? 'Ninguna pregunta sin respuesta.' : 'No unanswered questions.') + '</p>'
      : '<ul class="message-log">' + model.unanswered.map(function (r) {
          return '<li><strong>' + escapeHtml(r.question) + '</strong> · ' +
            escapeHtml(r.at || '') + '</li>';
        }).join('') + '</ul>';

    var logHTML = model.log.length === 0
      ? '<p class="empty">' + (l === 'es' ? 'Sin preguntas registradas.' : 'No questions logged.') + '</p>'
      : '<ul class="message-log">' + model.log.map(function (r) {
          return '<li>' + escapeHtml(r.question) + ' — ' +
            (r.found
              ? (l === 'es' ? 'respondida con fuente' : 'answered with source')
              : (l === 'es' ? 'sin respuesta' : 'no answer')) + '</li>';
        }).join('') + '</ul>';

    container.innerHTML =
      '<section aria-labelledby="metrics-title"><h3 id="metrics-title">' +
      (l === 'es' ? 'Métricas' : 'Metrics') + '</h3>' +
      renderMetrics(model.metrics, l) + '</section>' +
      '<section aria-labelledby="docs-title"><h3 id="docs-title">' +
      (l === 'es' ? 'Documentos de la base' : 'Base documents') + '</h3><div class="dashboard__grid">' +
      docsHTML + '</div></section>' +
      '<section aria-labelledby="top-title"><h3 id="top-title">' +
      (l === 'es' ? 'Preguntas más frecuentes' : 'Top questions') + '</h3>' + topHTML + '</section>' +
      '<section aria-labelledby="unanswered-title"><h3 id="unanswered-title">' +
      (l === 'es' ? 'Preguntas sin respuesta aún' : 'Questions with no answer yet') + '</h3>' +
      unansweredHTML + '</section>' +
      '<section aria-labelledby="log-title"><h3 id="log-title">' +
      (l === 'es' ? 'Registro de preguntas' : 'Question log') + '</h3>' + logHTML + '</section>';

    Array.prototype.forEach.call(container.querySelectorAll('[data-doc-remove]'), function (btn) {
      btn.addEventListener('click', function () {
        removeDocumentFromData(data, btn.getAttribute('data-doc-remove'));
        renderDashboard(container, data, lang);
      });
    });

    return model;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    escapeHtml: escapeHtml,
    formatCoverage: formatCoverage,
    documentSummary: documentSummary,
    buildDashboardModel: buildDashboardModel,
    loadData: loadData,
    saveData: saveData,
    resetData: resetData,
    addDocumentToData: addDocumentToData,
    removeDocumentFromData: removeDocumentFromData,
    renderMetrics: renderMetrics,
    renderDashboard: renderDashboard,
  };
}));
