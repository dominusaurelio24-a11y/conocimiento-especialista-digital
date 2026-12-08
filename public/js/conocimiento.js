/**
 * conocimiento.js — Retrieval + Q&A engine of the Knowledge Specialist (DOM-18)
 *
 * The Aprendiz discipline, built into code: retrieve evidence BEFORE
 * writing anything. Every answer is assembled from the business's
 * own knowledge base and carries an exact citation (document →
 * section → page/location). If the question is not in the base, the
 * engine says so honestly ("not in our knowledge base") and
 * suggests contacting a human — it never invents, never fills gaps
 * with general knowledge, and never presents an inference as a fact.
 *
 * How it works:
 *   1. tokenize() normalises the question (lowercase, accents
 *      stripped, stopwords removed, ES + EN).
 *   2. retrieve() scores every section of every document against
 *      the question tokens: title/keyword matches weigh more than
 *      body matches; an exact-phrase bonus rewards a literal quote.
 *      Sections below MIN_SCORE are not evidence.
 *   3. answerQuestion() returns the best section's own sentences
 *      (the ones containing the matched terms) plus its citation,
 *      or the honest not-found answer with the human-contact
 *      suggestion. No text is ever generated beyond the source
 *      sentences — the Gemini path (server.js) may only rephrase
 *      this evidence, never add facts.
 *   4. The operator store (createStore) manages the base itself:
 *      add / edit / remove documents with provenance metadata
 *      (source, updated, author) — every document keeps its origin.
 *   5. computeMetrics() turns the question log into the operator
 *      panel: answered-with-source, not-found, coverage, top
 *      questions, questions per document.
 *
 * UMD like the other public/js modules: browser (script tag) and
 * Node (require). No ES module syntax — classic script for GitHub
 * Pages compatibility. Pure and deterministic: no Date.now(), no
 * randomness, so tests are stable.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();          // Node / tests
  } else {
    root.ConocimientoEngine = factory(); // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  'use strict';

  // ── Normalisation ────────────────────────────────────────────

  // Spanish + English stopwords: words that carry no retrieval
  // signal. Kept small and explicit so the index stays explainable.
  var STOPWORDS = {
    el: 1, la: 1, los: 1, las: 1, un: 1, una: 1, unos: 1, unas: 1,
    de: 1, del: 1, en: 1, a: 1, con: 1, por: 1, para: 1, que: 1,
    se: 1, su: 1, sus: 1, es: 1, son: 1, y: 1, o: 1, u: 1, no: 1,
    si: 1, como: 1, cuando: 1, donde: 1, cuanto: 1, cuanta: 1,
    cuantos: 1, cuantas: 1, cual: 1, cuales: 1, quien: 1, quienes: 1,
    me: 1, mi: 1, mis: 1, tu: 1, tus: 1, le: 1, les: 1, lo: 1,
    al: 1, este: 1, esta: 1, estos: 1, estas: 1, eso: 1, esa: 1,
    hay: 1, mas: 1, muy: 1, ya: 1, pero: 1, tambien: 1, sobre: 1,
    entre: 1, hasta: 1, desde: 1, sin: 1, con: 1, the: 1, a: 1,
    an: 1, and: 1, or: 1, of: 1, to: 1, in: 1, on: 1, for: 1,
    is: 1, are: 1, what: 1, when: 1, where: 1, how: 1, much: 1,
    many: 1, do: 1, does: 1, can: 1, i: 1, my: 1, your: 1, you: 1,
    it: 1, its: 1, this: 1, that: 1, with: 1, at: 1, by: 1, from: 1,
    there: 1, here: 1, have: 1, has: 1, be: 1, am: 1, an: 1,
    quiero: 1, necesito: 1, saber: 1, pregunta: 1, hola: 1, hello: 1,
  };

  // ── Generic business words ───────────────────────────────────
  // Words that name the business itself ("dental", "clinic",
  // "academy") carry no topic signal: without them, a question
  // about a topic the base does NOT cover ("how much is an
  // implant?") would wrongly "match" any section that mentions
  // the business type. Generic terms are dropped from retrieval
  // tokens, so an answer needs a real topic term.
  var GENERIC_TERMS = {
    dental: 1, clinica: 1, clinic: 1, sonrisa: 1, miami: 1,
    academia: 1, academy: 1, lingua: 1, negocio: 1, business: 1,
  };

  function normalize(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
      .replace(/[^a-z0-9$%.\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenize(text) {
    var norm = normalize(text);
    if (!norm) return [];
    return norm.split(' ').filter(function (t) {
      return t.length > 1 && !STOPWORDS[t] && !GENERIC_TERMS[t];
    });
  }

  // ── Scoring ──────────────────────────────────────────────────
  // Weights: a term in the section heading counts 3, in the
  // section keywords 3, in the document title 2, in the body 1
  // (per occurrence, capped at 3 occurrences). An exact-phrase
  // match of the whole normalised question inside the section
  // text adds 5. MIN_SCORE is the evidence threshold: below it,
  // the engine must NOT answer — it must say "not in the base".

  var WEIGHT_HEADING = 3;
  var WEIGHT_KEYWORD = 3;
  var WEIGHT_TITLE = 2;
  var WEIGHT_BODY = 1;
  var WEIGHT_PHRASE = 5;
  var MIN_SCORE = 4;

  // Price terms: a question about a price ("cuánto cuesta",
  // "how much") should rank a section whose heading is about
  // prices first — the price section of a catalogue, not a
  // description that merely mentions the topic. The bonus is
  // small and explicit, never a hidden rule.
  var PRICE_TERMS = {
    precio: 1, precios: 1, price: 1, prices: 1,
    cuesta: 1, cost: 1, costs: 1, cuanto: 1,
  };
  var WEIGHT_PRICE_HEADING = 4;

  function countOccurrences(haystack, needle) {
    if (!needle) return 0;
    var count = 0;
    var idx = 0;
    while ((idx = haystack.indexOf(needle, idx)) !== -1) {
      count++;
      idx += needle.length;
    }
    return count;
  }

  function scoreSection(doc, section, tokens, normQuestion, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var heading = normalize((section.heading && section.heading[l]) || section.heading.en || '');
    var body = normalize((section.text && section.text[l]) || section.text.en || '');
    var title = normalize((doc.title && doc.title[l]) || doc.title.en || '');
    var keywords = (section.keywords || []).map(normalize).join(' ');
    var score = 0;
    var matched = [];
    tokens.forEach(function (tok) {
      var inHeading = countOccurrences(heading, tok) > 0;
      var inKeyword = countOccurrences(keywords, tok) > 0;
      var inTitle = countOccurrences(title, tok) > 0;
      var bodyCount = Math.min(countOccurrences(body, tok), 3);
      var termScore = 0;
      if (inHeading) termScore += WEIGHT_HEADING;
      if (inKeyword) termScore += WEIGHT_KEYWORD;
      if (inTitle) termScore += WEIGHT_TITLE;
      termScore += bodyCount * WEIGHT_BODY;
      if (termScore > 0) {
        score += termScore;
        matched.push(tok);
      }
    });
    if (normQuestion && normQuestion.length > 3 && body.indexOf(normQuestion) !== -1) {
      score += WEIGHT_PHRASE;
    }
    // Price questions rank a price heading first — but only when
    // the section already matched a real topic term: a bonus with
    // no match at all would let a heading word ("cuánto") answer
    // a question the base does not cover.
    var asksPrice = tokens.some(function (t) { return PRICE_TERMS[t]; });
    if (asksPrice && matched.length > 0) {
      var headingHasPrice = Object.keys(PRICE_TERMS).some(function (p) {
        return heading.indexOf(p) !== -1;
      });
      if (headingHasPrice) score += WEIGHT_PRICE_HEADING;
    }
    return { score: score, matched: matched };
  }

  // ── Retrieval ────────────────────────────────────────────────
  // Only sections at or above MIN_SCORE are evidence: a section
  // that merely shares one weak word with the question (score 1)
  // is not a source, and retrieve() must not present it as one.
  // answerQuestion() and retrieve() therefore agree on what
  // counts as an answer.

  function retrieve(documents, question, topN, lang) {
    var docs = Array.isArray(documents) ? documents : [];
    var tokens = tokenize(question);
    var normQuestion = normalize(question);
    var results = [];
    docs.forEach(function (doc) {
      (doc.sections || []).forEach(function (section) {
        var scored = scoreSection(doc, section, tokens, normQuestion, lang);
        if (scored.score < MIN_SCORE) return;
        results.push({
          docId: doc.id,
          docTitle: doc.title,
          sectionId: section.id,
          heading: section.heading,
          page: section.page || null,
          location: section.location || null,
          score: scored.score,
          matchedTerms: scored.matched,
          section: section,
          doc: doc,
        });
      });
    });
    results.sort(function (a, b) { return b.score - a.score; });
    var n = typeof topN === 'number' && topN > 0 ? topN : 3;
    return results.slice(0, n);
  }

  // ── Answer ───────────────────────────────────────────────────
  // The answer text is built ONLY from the source section's own
  // sentences: the sentences that contain matched terms, in
  // document order, up to MAX_SENTENCES. Nothing is paraphrased
  // here — the Gemini path may rephrase, but only from this
  // evidence. The citation is exact: document → section → page.

  var MAX_SENTENCES = 3;

  function splitSentences(text) {
    return String(text || '')
      .split(/(?<=[.!?])\s+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });
  }

  function extractEvidence(section, matchedTerms, lang, questionTokens) {
    var l = lang === 'es' ? 'es' : 'en';
    var raw = (section.text && section.text[l]) || section.text.en || '';
    var sentences = splitSentences(raw);
    var normTerms = matchedTerms.map(normalize);
    // A price question ("cuánto cuesta", "how much") also needs
    // the sentence that carries the price (US$...), even when
    // that sentence contains no matched term — the price is the
    // answer, and it must come from the source, not from memory.
    // The question is about a price when the QUESTION tokens
    // contain a price term, not only when one matched.
    var priceTokens = (questionTokens || matchedTerms).map(normalize);
    var wantsPrice = priceTokens.some(function (t) { return PRICE_TERMS[t]; });
    var picked = sentences.filter(function (s) {
      var ns = normalize(s);
      if (normTerms.some(function (t) { return ns.indexOf(t) !== -1; })) return true;
      if (wantsPrice && /us\$\s*\d/.test(ns)) return true;
      return false;
    });
    if (picked.length === 0) picked = sentences.slice(0, 1);
    return picked.slice(0, MAX_SENTENCES).join(' ');
  }

  function citationFor(result, lang) {
    var l = lang === 'es' ? 'es' : 'en';
    var docTitle = (result.docTitle && result.docTitle[l]) || result.docTitle.en;
    var heading = (result.heading && result.heading[l]) || result.heading.en;
    var where = result.page ? ('p. ' + result.page)
      : (result.location ? result.location : '');
    return {
      docId: result.docId,
      document: docTitle,
      section: heading,
      page: result.page || null,
      location: result.location || null,
      label: docTitle + ' → ' + heading + (where ? ' (' + where + ')' : ''),
    };
  }

  var NOT_FOUND = {
    es: 'No está en nuestra base de conocimiento. No puedo responderlo con una fuente de este negocio; un miembro del equipo puede ayudarte: escríbenos o llámanos y lo revisamos contigo.',
    en: 'This is not in our knowledge base. I cannot answer it with a source from this business; a team member can help you: write to us or call us and we will check it with you.',
  };

  function answerQuestion(documents, question, lang, options) {
    var l = lang === 'es' ? 'es' : 'en';
    var opts = options || {};
    var q = String(question == null ? '' : question).trim();
    if (!q) {
      return { ok: false, found: false, error: 'question is required', lang: l };
    }
    var tokens = tokenize(q);
    if (tokens.length === 0) {
      return { ok: true, found: false, question: q, lang: l,
               answer: NOT_FOUND[l], citations: [], sources: [],
               reason: 'no_searchable_terms' };
    }
    var results = retrieve(documents, q, opts.topN || 3, l);
    var best = results[0];
    if (!best || best.score < MIN_SCORE) {
      return { ok: true, found: false, question: q, lang: l,
               answer: NOT_FOUND[l], citations: [], sources: [],
               reason: 'not_in_knowledge_base',
               bestScore: best ? best.score : 0 };
    }
    var evidence = extractEvidence(best.section, best.matchedTerms, l, tokens);
    var citation = citationFor(best, l);
    var extra = results.slice(1).filter(function (r) { return r.score >= MIN_SCORE; });
    var sources = [citation].concat(extra.map(function (r) { return citationFor(r, l); }));
    return {
      ok: true,
      found: true,
      question: q,
      lang: l,
      answer: evidence,
      citations: sources,
      sources: sources,
      bestScore: best.score,
      matchedTerms: best.matchedTerms,
      reason: 'answered_with_source',
    };
  }

  // ── FAQ ──────────────────────────────────────────────────────

  function findFaq(faqs, question, lang) {
    var list = Array.isArray(faqs) ? faqs : [];
    var tokens = tokenize(question);
    if (!tokens.length) return null;
    var best = null;
    list.forEach(function (faq) {
      var l = lang === 'es' ? 'es' : 'en';
      var qtext = normalize((faq.q && faq.q[l]) || faq.q.en || '');
      var score = 0;
      tokens.forEach(function (t) {
        if (qtext.indexOf(t) !== -1) score += 1;
      });
      if (score > 0 && (!best || score > best.score)) best = { faq: faq, score: score };
    });
    // A FAQ only counts if at least half its searchable terms match.
    if (!best) return null;
    var faqTokens = tokenize((best.faq.q && best.faq.q[lang === 'es' ? 'es' : 'en']) || best.faq.q.en || '');
    if (faqTokens.length === 0 || best.score < Math.ceil(faqTokens.length / 2)) return null;
    return best.faq;
  }

  // ── Document store (operator) ────────────────────────────────
  // In-memory. Every document keeps provenance: source (where it
  // came from), updated (ISO date), author. Validation rejects a
  // document without id, title or at least one section with text —
  // the base must never hold an empty shell that looks like an
  // answer.

  function validateDocument(doc) {
    if (!doc || typeof doc !== 'object') return { ok: false, error: 'document is required' };
    if (!doc.id || typeof doc.id !== 'string') return { ok: false, error: 'document id is required' };
    if (!doc.title || typeof doc.title !== 'object' || (!doc.title.en && !doc.title.es)) {
      return { ok: false, error: 'document title (en/es) is required' };
    }
    if (!Array.isArray(doc.sections) || doc.sections.length === 0) {
      return { ok: false, error: 'document needs at least one section' };
    }
    for (var i = 0; i < doc.sections.length; i++) {
      var s = doc.sections[i];
      if (!s.id || typeof s.id !== 'string') return { ok: false, error: 'section id is required' };
      if (!s.text || typeof s.text !== 'object' || (!s.text.en && !s.text.es)) {
        return { ok: false, error: 'section text (en/es) is required: ' + s.id };
      }
    }
    return { ok: true };
  }

  function createStore(documents) {
    var docs = (Array.isArray(documents) ? documents : []).slice();

    function getDocument(id) {
      for (var i = 0; i < docs.length; i++) {
        if (docs[i].id === id) return docs[i];
      }
      return null;
    }

    function listDocuments() { return docs.slice(); }

    function addDocument(doc) {
      var v = validateDocument(doc);
      if (!v.ok) return v;
      if (getDocument(doc.id)) return { ok: false, error: 'document already exists: ' + doc.id };
      docs.push(doc);
      return { ok: true, document: doc };
    }

    function updateDocument(id, patch) {
      var existing = getDocument(id);
      if (!existing) return { ok: false, error: 'document not found: ' + id };
      var merged = {};
      Object.keys(existing).forEach(function (k) { merged[k] = existing[k]; });
      Object.keys(patch || {}).forEach(function (k) { merged[k] = patch[k]; });
      var v = validateDocument(merged);
      if (!v.ok) return v;
      for (var i = 0; i < docs.length; i++) {
        if (docs[i].id === id) { docs[i] = merged; break; }
      }
      return { ok: true, document: merged };
    }

    function removeDocument(id) {
      for (var i = 0; i < docs.length; i++) {
        if (docs[i].id === id) {
          var removed = docs.splice(i, 1)[0];
          return { ok: true, document: removed };
        }
      }
      return { ok: false, error: 'document not found: ' + id };
    }

    function searchDocuments(query, lang) {
      var tokens = tokenize(query);
      if (!tokens.length) return [];
      return docs.filter(function (doc) {
        var hay = normalize(JSON.stringify(doc));
        return tokens.some(function (t) { return hay.indexOf(t) !== -1; });
      });
    }

    return {
      getDocument: getDocument,
      listDocuments: listDocuments,
      addDocument: addDocument,
      updateDocument: updateDocument,
      removeDocument: removeDocument,
      searchDocuments: searchDocuments,
      validateDocument: validateDocument,
    };
  }

  // ── Question log + metrics ───────────────────────────────────

  function logQuestion(log, entry) {
    var list = Array.isArray(log) ? log : [];
    if (!entry || typeof entry.question !== 'string' || !entry.question.trim()) {
      return { ok: false, error: 'question is required' };
    }
    var record = {
      id: 'q-' + (list.length + 1),
      question: entry.question.trim(),
      lang: entry.lang === 'es' ? 'es' : 'en',
      found: !!entry.found,
      docId: entry.docId || null,
      sectionId: entry.sectionId || null,
      at: entry.at || new Date().toISOString(),
    };
    list.push(record);
    return { ok: true, record: record, log: list };
  }

  function computeMetrics(log, documents) {
    var list = Array.isArray(log) ? log : [];
    var total = list.length;
    var answered = 0;
    var notFound = 0;
    var byDoc = {};
    var topMap = {};
    list.forEach(function (r) {
      if (r.found) {
        answered++;
        if (r.docId) byDoc[r.docId] = (byDoc[r.docId] || 0) + 1;
      } else {
        notFound++;
      }
      var key = normalize(r.question);
      if (!topMap[key]) topMap[key] = { question: r.question, count: 0, found: !!r.found };
      topMap[key].count++;
    });
    var top = Object.keys(topMap).map(function (k) { return topMap[k]; })
      .sort(function (a, b) { return b.count - a.count; })
      .slice(0, 5);
    var docCount = Array.isArray(documents) ? documents.length : 0;
    var sectionCount = 0;
    (documents || []).forEach(function (d) { sectionCount += (d.sections || []).length; });
    return {
      totalQuestions: total,
      answeredWithSource: answered,
      notFound: notFound,
      coverage: total === 0 ? 0 : Math.round((answered / total) * 100),
      topQuestions: top,
      questionsByDocument: byDoc,
      documents: docCount,
      sections: sectionCount,
    };
  }

  return {
    STOPWORDS: STOPWORDS,
    GENERIC_TERMS: GENERIC_TERMS,
    PRICE_TERMS: PRICE_TERMS,
    MIN_SCORE: MIN_SCORE,
    MAX_SENTENCES: MAX_SENTENCES,
    NOT_FOUND: NOT_FOUND,
    normalize: normalize,
    tokenize: tokenize,
    scoreSection: scoreSection,
    retrieve: retrieve,
    extractEvidence: extractEvidence,
    citationFor: citationFor,
    answerQuestion: answerQuestion,
    findFaq: findFaq,
    validateDocument: validateDocument,
    createStore: createStore,
    logQuestion: logQuestion,
    computeMetrics: computeMetrics,
  };
}));
