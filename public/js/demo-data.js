/**
 * demo-data.js — Seed demo data for the Knowledge Specialist (DOM-18)
 *
 * Builds the Q&A starting state: a question log of 10 fictional
 * questions asked to the clinic's knowledge base today — 8 answered
 * with a source, 2 honestly not found (an implant price, and
 * electric toothbrushes for sale — neither is in the base). Every
 * answer is computed with the real engine
 * (conocimiento.js) from the catalogue's own documents — never
 * hard-coded — so the seed cannot drift from the rules.
 *
 * All businesses, people, phones and numbers are FICTIONAL demo
 * data for the fictional client business (Clínica Dental Sonrisa
 * Miami). No real customer ever asked these questions.
 *
 * UMD like the other public/js modules: in the browser it reads
 * the globals ConocimientoCatalog / ConocimientoEngine; in Node
 * it requires them. seedDemoData(catalog, engine, now) takes an
 * explicit `now` so tests are deterministic.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(
      require('./catalog.js'),
      require('./conocimiento.js')
    );
  } else {
    root.ConocimientoDemoData = factory(
      root.ConocimientoCatalog,
      root.ConocimientoEngine
    );
  }
}(typeof self !== 'undefined' ? self : this, function (catalog, engine) {

  'use strict';

  // ── Seed questions (demo) ────────────────────────────────────
  // [question, lang, at] — the answers and citations are computed
  // by the engine at seed time. Two are deliberately "not found":
  // implants (not in the base) and electric toothbrushes for sale
  // (not in the base) — they prove the honest path in the demo
  // panel. The tooth-pain question IS answered: the base says the
  // guide does not diagnose and an in-person visit is needed.

  var SEED_QUESTIONS = [
    ['¿Cuál es el horario de la clínica?', 'es', '2026-12-07T09:05:00Z'],
    ['How much does a cleaning cost?', 'en', '2026-12-07T09:20:00Z'],
    ['¿Aceptan seguro Delta Dental?', 'es', '2026-12-07T10:02:00Z'],
    ['¿Cómo reservo una cita?', 'es', '2026-12-07T10:40:00Z'],
    ['What should I bring to my first visit?', 'en', '2026-12-07T11:15:00Z'],
    ['¿Atienden niños?', 'es', '2026-12-07T12:00:00Z'],
    ['¿Cuánto cuesta un implante dental?', 'es', '2026-12-07T13:30:00Z'],
    ['¿Venden cepillos eléctricos en la clínica?', 'es', '2026-12-07T14:10:00Z'],
    ['Do you have parking?', 'en', '2026-12-07T15:00:00Z'],
    ['¿Me pueden diagnosticar por el chat si me duele la muela?', 'es', '2026-12-07T16:25:00Z'],
  ];

  function seedDemoData(now) {
    var base = now ? new Date(now.getTime()) : new Date();
    var documents = catalog.listDocuments();
    var log = [];
    SEED_QUESTIONS.forEach(function (seed) {
      var answer = engine.answerQuestion(documents, seed[0], seed[1]);
      var entry = {
        question: seed[0],
        lang: seed[1],
        found: answer.found,
        docId: answer.found ? answer.citations[0].docId : null,
        sectionId: null,
        at: seed[2],
      };
      if (answer.found) {
        // The citation label carries the section; recover the
        // section id from the retrieval result, not from the text.
        var retrieved = engine.retrieve(documents, seed[0], 1, seed[1]);
        if (retrieved.length) entry.sectionId = retrieved[0].sectionId;
      }
      var logged = engine.logQuestion(log, entry);
      if (!logged.ok) throw new Error('seed question invalid: ' + logged.error);
    });
    return {
      seededAt: base.toISOString(),
      business: catalog.BUSINESS,
      documents: documents,
      faq: catalog.listFaq(),
      log: log,
      metrics: engine.computeMetrics(log, documents),
    };
  }

  function answeredQuestions(data) {
    return (data.log || []).filter(function (r) { return r.found; });
  }

  function unansweredQuestions(data) {
    return (data.log || []).filter(function (r) { return !r.found; });
  }

  return {
    SEED_QUESTIONS: SEED_QUESTIONS,
    seedDemoData: seedDemoData,
    answeredQuestions: answeredQuestions,
    unansweredQuestions: unansweredQuestions,
  };
}));
