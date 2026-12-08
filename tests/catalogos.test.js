/**
 * tests/catalogos.test.js — The two demo catalogues (DOM-18)
 *
 * The catalogue is pure data: the same engine serves the dental
 * clinic and the language academy, changing only this file.
 * The unapproved round-2 proposal (US$990 setup + US$197/month)
 * must appear NOWHERE in the catalogue data — a test enforces it.
 *
 * Run: node --test tests/catalogos.test.js
 */

'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var catalog = require('../public/js/catalog.js');
var academia = require('../public/js/catalog-academia.js');

// ── Clinic ─────────────────────────────────────────────────────

test('clinic business is the fictional Clínica Dental Sonrisa Miami', function () {
  assert.strictEqual(catalog.BUSINESS.name, 'Clínica Dental Sonrisa Miami');
  assert.strictEqual(catalog.BUSINESS.type, 'dental_clinic');
  assert.strictEqual(catalog.BUSINESS.phone, '(305) 555-0173');
});

test('clinic hours are Monday–Saturday 8:00–18:00, closed Sunday', function () {
  assert.deepStrictEqual(catalog.HOURS.openDays, [1, 2, 3, 4, 5, 6]);
  assert.deepStrictEqual(catalog.HOURS.closedDays, [0]);
  assert.strictEqual(catalog.HOURS.openTime, '08:00');
  assert.strictEqual(catalog.HOURS.closeTime, '18:00');
});

test('clinic has 4 services with demo prices', function () {
  var services = catalog.listServices();
  assert.strictEqual(services.length, 4);
  services.forEach(function (s) {
    assert.ok(s.id && s.name.en && s.name.es, 'service needs id + bilingual name: ' + s.id);
    assert.ok(typeof s.priceUSD === 'number' && s.priceUSD > 0, 'service needs a demo price: ' + s.id);
    assert.ok(s.description.en.indexOf('demo price') !== -1, 'service price must be labelled demo: ' + s.id);
  });
  assert.strictEqual(catalog.getService('limpieza').priceUSD, 89);
  assert.strictEqual(catalog.getService('blanqueamiento').priceUSD, 149);
  assert.strictEqual(catalog.getService('nope'), null);
});

test('clinic has 6 knowledge documents with provenance metadata', function () {
  var docs = catalog.listDocuments();
  assert.strictEqual(docs.length, 6);
  docs.forEach(function (d) {
    assert.ok(d.id && d.title.en && d.title.es, 'document needs id + bilingual title: ' + d.id);
    assert.ok(d.source, 'document needs provenance source: ' + d.id);
    assert.ok(d.updated, 'document needs an updated date: ' + d.id);
    assert.ok(Array.isArray(d.sections) && d.sections.length > 0, 'document needs sections: ' + d.id);
    d.sections.forEach(function (s) {
      assert.ok(s.id && s.heading.en && s.heading.es, 'section needs id + bilingual heading');
      assert.ok(s.text.en && s.text.es, 'section needs bilingual text: ' + s.id);
      assert.ok(typeof s.page === 'number', 'section needs a page for citations: ' + s.id);
      assert.ok(Array.isArray(s.keywords) && s.keywords.length > 0, 'section needs keywords: ' + s.id);
    });
  });
});

test('clinic base has 16 sections in total', function () {
  var total = catalog.listDocuments().reduce(function (n, d) { return n + d.sections.length; }, 0);
  assert.strictEqual(total, 16);
});

test('clinic document/section lookups work', function () {
  assert.strictEqual(catalog.getDocument('doc-horarios').title.es, 'Guía de horarios y ubicación');
  assert.strictEqual(catalog.getDocument('doc-nope'), null);
  assert.strictEqual(catalog.getSection('doc-servicios', 'limpieza-servicio').page, 1);
  assert.strictEqual(catalog.getSection('doc-servicios', 'nope'), null);
  assert.strictEqual(catalog.getSection('doc-nope', 'horarios'), null);
});

test('clinic FAQ has 6 questions, each pointing at a real section', function () {
  var faq = catalog.listFaq();
  assert.strictEqual(faq.length, 6);
  faq.forEach(function (f) {
    assert.ok(f.q.en && f.q.es, 'FAQ needs a bilingual question');
    var section = catalog.getSection(f.docId, f.sectionId);
    assert.ok(section, 'FAQ points at a missing section: ' + f.docId + '/' + f.sectionId);
  });
});

test('clinic offers are the template demo prices (249 setup / 99 monthly)', function () {
  var offers = catalog.listOffers();
  assert.strictEqual(offers.length, 3);
  assert.strictEqual(catalog.getOffer('setup').priceUSD, 249);
  assert.strictEqual(catalog.getOffer('monthly').priceUSD, 99);
  assert.strictEqual(catalog.getOffer('audit').priceUSD, 0);
});

// ── The unapproved proposal must not be in the data ────────────

test('the unapproved proposal (US$990 + US$197/month) is NOT in the clinic catalogue data', function () {
  var data = JSON.stringify({
    business: catalog.BUSINESS,
    hours: catalog.HOURS,
    services: catalog.SERVICES,
    offers: catalog.OFFERS,
    documents: catalog.DOCUMENTS,
    faq: catalog.FAQ,
  });
  assert.ok(data.indexOf('990') === -1, 'catalogue data contains 990');
  assert.ok(data.indexOf('197') === -1, 'catalogue data contains 197');
  assert.ok(data.indexOf('1,990') === -1, 'catalogue data contains 1,990');
});

// ── Academia (second business, same shape) ─────────────────────

test('academia business is the fictional Academia Lingua Miami', function () {
  assert.strictEqual(academia.BUSINESS.name, 'Academia Lingua Miami');
  assert.strictEqual(academia.BUSINESS.type, 'language_academy');
  assert.strictEqual(academia.BUSINESS.phone, '(305) 555-0142');
});

test('academia hours are Monday–Saturday 9:00–20:00, closed Sunday', function () {
  assert.deepStrictEqual(academia.HOURS.openDays, [1, 2, 3, 4, 5, 6]);
  assert.strictEqual(academia.HOURS.openTime, '09:00');
  assert.strictEqual(academia.HOURS.closeTime, '20:00');
});

test('academia has 3 services and 4 knowledge documents (10 sections)', function () {
  assert.strictEqual(academia.listServices().length, 3);
  assert.strictEqual(academia.listDocuments().length, 4);
  var total = academia.listDocuments().reduce(function (n, d) { return n + d.sections.length; }, 0);
  assert.strictEqual(total, 10);
  academia.listDocuments().forEach(function (d) {
    assert.ok(d.source && d.updated, 'academia document needs provenance: ' + d.id);
    d.sections.forEach(function (s) {
      assert.ok(s.text.en && s.text.es && typeof s.page === 'number', 'academia section incomplete: ' + s.id);
    });
  });
});

test('academia FAQ has 5 questions, each pointing at a real section', function () {
  var faq = academia.listFaq();
  assert.strictEqual(faq.length, 5);
  faq.forEach(function (f) {
    assert.ok(academia.getSection(f.docId, f.sectionId), 'academia FAQ points at a missing section');
  });
});

test('the unapproved proposal is NOT in the academia catalogue data', function () {
  var data = JSON.stringify({
    business: academia.BUSINESS,
    hours: academia.HOURS,
    services: academia.SERVICES,
    offers: academia.OFFERS,
    documents: academia.DOCUMENTS,
    faq: academia.FAQ,
  });
  assert.ok(data.indexOf('990') === -1, 'academia data contains 990');
  assert.ok(data.indexOf('197') === -1, 'academia data contains 197');
});

test('the two catalogues are different businesses with the same shape', function () {
  assert.notStrictEqual(catalog.BUSINESS.name, academia.BUSINESS.name);
  assert.notStrictEqual(catalog.BUSINESS.phone, academia.BUSINESS.phone);
  ['BUSINESS', 'HOURS', 'SERVICES', 'OFFERS', 'DOCUMENTS', 'FAQ',
   'getService', 'getOffer', 'getDocument', 'getSection',
   'listServices', 'listOffers', 'listDocuments', 'listFaq'].forEach(function (key) {
    assert.ok(key in catalog, 'clinic catalogue missing ' + key);
    assert.ok(key in academia, 'academia catalogue missing ' + key);
  });
});

test('no catalogue data invents a real business: all phones are 555 fictional numbers', function () {
  [catalog, academia].forEach(function (cat) {
    assert.ok(cat.BUSINESS.phone.indexOf('555') !== -1, 'phone must be a fictional 555 number');
  });
});
