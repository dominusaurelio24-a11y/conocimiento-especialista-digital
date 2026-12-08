/**
 * catalog.js — Clínica Dental Sonrisa Miami knowledge base (DOM-18, business 1)
 *
 * This is the ONLY file that changes when the template is used
 * for a different business. The retrieval engine, the Q&A widget,
 * the operator panel and the dashboard never import business-specific
 * data from anywhere else.
 * (Second business: public/js/catalog-academia.js — same shape.)
 *
 * All data here is FICTIONAL demo data for the fictional business
 * "Clínica Dental Sonrisa Miami" (see .kiro/steering/product.md).
 * Prices are demo prices ("from" price shown in the console), the
 * address and phone are fictional. Nothing here is real-business
 * data.
 *
 * The KNOWLEDGE BASE is the product: DOCUMENTS is the list of
 * source documents the specialist may quote. Every section has:
 *   id, heading (en/es), page (location inside the document),
 *   text (en/es, the exact source sentences the answer quotes),
 *   keywords (retrieval hints, en/es mixed).
 * The engine answers ONLY from these texts, with a citation
 * document → section → page. A question outside these documents
 * must get the honest "not in our knowledge base" answer.
 *
 * The round-2 commercial proposal (US$990 setup + US$197/month)
 * is an UNAPPROVED proposal — it appears nowhere in the catalogue
 * DATA of this file (this comment only names it to warn against it);
 * David decides. No price in this file is a real price: every price
 * is labelled demo.
 *
 * Used by: browser (script tag) and Node backend (require).
 * No ES module syntax — classic script for GitHub Pages compatibility.
 */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();          // Node / tests
  } else {
    root.ConocimientoCatalog = factory(); // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  // ── Business info ────────────────────────────────────────────
  // Fictional business (demo). Address and phone are fictional.
  var BUSINESS = {
    name:    'Clínica Dental Sonrisa Miami',
    nameEs:  'Clínica Dental Sonrisa Miami',
    address: '820 SW 8th Street, Miami, FL 33130',
    phone:   '(305) 555-0173',
    city:    'Miami, FL',
    type:    'dental_clinic',
  };

  // ── Hours ────────────────────────────────────────────────────
  // openDays: 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
  var HOURS = {
    openDays:  [1, 2, 3, 4, 5, 6],   // Mon–Sat
    closedDays:[0],                   // Sun
    openTime:  '08:00',
    closeTime: '18:00',
    label: {
      en: 'Monday – Saturday, 8:00 AM – 6:00 PM. Closed Sunday.',
      es: 'Lunes – Sábado, 8:00 AM – 6:00 PM. Cerrado domingo.',
    },
  };

  // ── Services (demo prices, labelled demo in the UI) ──────────
  var SERVICES = [
    {
      id:          'limpieza',
      icon:        '🦷',
      durationMin: 45,
      priceUSD:    89,
      name: { en: 'Dental Cleaning', es: 'Limpieza Dental' },
      description: {
        en: 'Professional cleaning and polish, from US$89 (demo price).',
        es: 'Limpieza profesional y pulido, desde US$89 (precio de demo).',
      },
    },
    {
      id:          'blanqueamiento',
      icon:        '✨',
      durationMin: 60,
      priceUSD:    149,
      name: { en: 'Teeth Whitening', es: 'Blanqueamiento Dental' },
      description: {
        en: 'In-office whitening session, from US$149 (demo price).',
        es: 'Sesión de blanqueamiento en la clínica, desde US$149 (precio de demo).',
      },
    },
    {
      id:          'ortodoncia',
      icon:        '😁',
      durationMin: 60,
      priceUSD:    120,
      name: { en: 'Orthodontics Consultation', es: 'Consulta de Ortodoncia' },
      description: {
        en: 'Orthodontics evaluation and plan, consultation from US$120 (demo price).',
        es: 'Evaluación y plan de ortodoncia, consulta desde US$120 (precio de demo).',
      },
    },
    {
      id:          'urgencias',
      icon:        '🚨',
      durationMin: 30,
      priceUSD:    75,
      name: { en: 'Dental Emergency', es: 'Urgencia Dental' },
      description: {
        en: 'Same-day emergency visit, from US$75 (demo price).',
        es: 'Visita de urgencia el mismo día, desde US$75 (precio de demo).',
      },
    },
  ];

  // ── Knowledge base ───────────────────────────────────────────
  // DOCUMENTS is the only source the specialist may quote. Each
  // document has provenance metadata (source, updated, author) and
  // sections with exact source text. Page numbers are the location
  // inside the fictional source document, used in citations.

  var DOCUMENTS = [
    {
      id: 'doc-horarios',
      title: { en: 'Hours and Location Guide', es: 'Guía de horarios y ubicación' },
      source: 'Internal guide — front desk (demo)',
      updated: '2026-11-20',
      author: 'Front desk team (demo)',
      sections: [
        {
          id: 'horarios',
          heading: { en: 'Opening hours', es: 'Horario de apertura' },
          page: 1,
          keywords: ['horario', 'hours', 'abierto', 'open', 'cierra', 'close', 'domingo', 'sunday', 'sabado', 'saturday'],
          text: {
            en: 'The clinic is open Monday to Saturday, from 8:00 AM to 6:00 PM. We are closed on Sundays and on public holidays.',
            es: 'La clínica abre de lunes a sábado, de 8:00 AM a 6:00 PM. Cerramos los domingos y los días festivos.',
          },
        },
        {
          id: 'ubicacion',
          heading: { en: 'Address and contact', es: 'Dirección y contacto' },
          page: 2,
          keywords: ['direccion', 'address', 'ubicacion', 'location', 'telefono', 'phone', 'llegar', 'parking', 'estacionamiento'],
          text: {
            en: 'We are at 820 SW 8th Street, Miami, FL 33130, in Little Havana. Call us at (305) 555-0173. Free parking is available behind the building.',
            es: 'Estamos en 820 SW 8th Street, Miami, FL 33130, en Little Havana. Llámanos al (305) 555-0173. Hay estacionamiento gratuito detrás del edificio.',
          },
        },
      ],
    },
    {
      id: 'doc-servicios',
      title: { en: 'Services and Demo Prices', es: 'Servicios y precios de demo' },
      source: 'Services sheet — front desk (demo)',
      updated: '2026-11-20',
      author: 'Front desk team (demo)',
      sections: [
        {
          id: 'limpieza-servicio',
          heading: { en: 'Dental cleaning', es: 'Limpieza dental' },
          page: 1,
          keywords: ['limpieza', 'cleaning', 'profilaxis', 'polish', 'pulido', 'sarro', 'tartar'],
          text: {
            en: 'A dental cleaning takes 45 minutes and includes a professional cleaning and polish. The demo price is from US$89. We recommend a cleaning every 6 months.',
            es: 'Una limpieza dental dura 45 minutos e incluye limpieza profesional y pulido. El precio de demo es desde US$89. Recomendamos una limpieza cada 6 meses.',
          },
        },
        {
          id: 'blanqueamiento-servicio',
          heading: { en: 'Teeth whitening', es: 'Blanqueamiento dental' },
          page: 2,
          keywords: ['blanqueamiento', 'whitening', 'blanquear', 'blanco', 'white', 'dientes', 'teeth'],
          text: {
            en: 'In-office whitening takes 60 minutes in a single session. The demo price is from US$149. Whitening is not recommended during pregnancy or for children under 16.',
            es: 'El blanqueamiento en la clínica dura 60 minutos en una sola sesión. El precio de demo es desde US$149. El blanqueamiento no se recomienda durante el embarazo ni para menores de 16 años.',
          },
        },
        {
          id: 'ortodoncia-servicio',
          heading: { en: 'Orthodontics', es: 'Ortodoncia' },
          page: 3,
          keywords: ['ortodoncia', 'orthodontics', 'brackets', 'braces', 'alineadores', 'aligners', 'frenillos'],
          text: {
            en: 'The orthodontics consultation takes 60 minutes and includes an evaluation and a treatment plan. The consultation demo price is from US$120. We offer braces and clear aligners for adults and teenagers.',
            es: 'La consulta de ortodoncia dura 60 minutos e incluye evaluación y plan de tratamiento. El precio de demo de la consulta es desde US$120. Ofrecemos brackets y alineadores transparentes para adultos y adolescentes.',
          },
        },
        {
          id: 'urgencias-servicio',
          heading: { en: 'Dental emergencies', es: 'Urgencias dentales' },
          page: 4,
          keywords: ['urgencia', 'emergency', 'dolor', 'pain', 'mismo dia', 'same day', 'diente roto', 'broken tooth'],
          text: {
            en: 'For a dental emergency, call us as early as possible and we will give you a same-day visit. The emergency visit demo price is from US$75. If a tooth is knocked out, keep it moist and come immediately.',
            es: 'Para una urgencia dental, llámanos lo antes posible y te daremos una visita el mismo día. El precio de demo de la visita de urgencia es desde US$75. Si se te cae un diente, mantenlo húmedo y ven de inmediato.',
          },
        },
      ],
    },
    {
      id: 'doc-seguros',
      title: { en: 'Insurance and Payments', es: 'Seguros y pagos' },
      source: 'Billing guide — administration (demo)',
      updated: '2026-11-18',
      author: 'Administration team (demo)',
      sections: [
        {
          id: 'seguros-aceptados',
          heading: { en: 'Accepted insurance', es: 'Seguros aceptados' },
          page: 1,
          keywords: ['seguro', 'insurance', 'aceptan', 'accept', 'cobertura', 'coverage', 'plan', 'aseguradora'],
          text: {
            en: 'We accept Delta Dental, Cigna, Aetna and Humana dental plans. Bring your insurance card to your first visit so we can verify your coverage before treatment.',
            es: 'Aceptamos los planes dentales de Delta Dental, Cigna, Aetna y Humana. Trae tu tarjeta del seguro a tu primera visita para verificar tu cobertura antes del tratamiento.',
          },
        },
        {
          id: 'pagos',
          heading: { en: 'Payment methods', es: 'Formas de pago' },
          page: 2,
          keywords: ['pago', 'payment', 'tarjeta', 'card', 'efectivo', 'cash', 'cuotas', 'installments', 'financiamiento', 'financing'],
          text: {
            en: 'We accept cash, debit and credit cards. For treatments over US$300 we offer payment in 3 monthly installments with no interest (demo terms). We do not take payment over the chat.',
            es: 'Aceptamos efectivo, tarjetas de débito y crédito. Para tratamientos de más de US$300 ofrecemos pago en 3 cuotas mensuales sin intereses (condiciones de demo). No cobramos por el chat.',
          },
        },
      ],
    },
    {
      id: 'doc-preparacion',
      title: { en: 'Preparing for Your Visit', es: 'Preparación para tu visita' },
      source: 'Patient guide — clinical team (demo)',
      updated: '2026-11-15',
      author: 'Clinical team (demo)',
      sections: [
        {
          id: 'primera-visita',
          heading: { en: 'First visit', es: 'Primera visita' },
          page: 1,
          keywords: ['primera visita', 'first visit', 'traer', 'bring', 'documento', 'identificacion', 'historia', 'history'],
          text: {
            en: 'For your first visit, arrive 15 minutes early and bring a photo ID, your insurance card and a list of your current medications. The first visit takes about 60 minutes and includes a full check-up and X-rays if needed.',
            es: 'Para tu primera visita, llega 15 minutos antes y trae una identificación con foto, tu tarjeta del seguro y una lista de tus medicamentos actuales. La primera visita dura unos 60 minutos e incluye revisión completa y radiografías si hacen falta.',
          },
        },
        {
          id: 'antes-limpieza',
          heading: { en: 'Before a cleaning', es: 'Antes de una limpieza' },
          page: 2,
          keywords: ['antes', 'before', 'limpieza', 'cleaning', 'cepillar', 'brush', 'ayuno', 'fasting', 'comer', 'eat'],
          text: {
            en: 'Before a cleaning, brush and floss normally and eat as usual. No fasting is needed. Tell us if you take blood thinners or antibiotics before the appointment.',
            es: 'Antes de una limpieza, cepíllate y usa hilo dental como siempre y come con normalidad. No hace falta ayuno. Avísanos si tomas anticoagulantes o antibióticos antes de la cita.',
          },
        },
        {
          id: 'despues-tratamiento',
          heading: { en: 'After a treatment', es: 'Después de un tratamiento' },
          page: 3,
          keywords: ['despues', 'after', 'tratamiento', 'treatment', 'anestesia', 'anesthesia', 'dolor', 'pain', 'comer', 'eat'],
          text: {
            en: 'After a treatment with anesthesia, wait until the numbness passes before eating, and avoid hot drinks for 2 hours. Mild pain for 24 to 48 hours is normal; call us if the pain gets worse after 2 days.',
            es: 'Después de un tratamiento con anestesia, espera a que pase el adormecimiento antes de comer y evita bebidas calientes durante 2 horas. Un dolor leve durante 24 a 48 horas es normal; llámanos si el dolor empeora después de 2 días.',
          },
        },
      ],
    },
    {
      id: 'doc-citas',
      title: { en: 'Appointments and Cancellations', es: 'Citas y cancelaciones' },
      source: 'Appointments policy — front desk (demo)',
      updated: '2026-11-20',
      author: 'Front desk team (demo)',
      sections: [
        {
          id: 'reservar-cita',
          heading: { en: 'How to book an appointment', es: 'Cómo reservar una cita' },
          page: 1,
          keywords: ['reservar', 'book', 'cita', 'appointment', 'agendar', 'schedule', 'online', 'linea', 'telefono', 'phone'],
          text: {
            en: 'You can book an appointment by phone at (305) 555-0173, Monday to Saturday from 8:00 AM to 6:00 PM, or in person at the clinic. Online booking is not available yet.',
            es: 'Puedes reservar una cita por teléfono al (305) 555-0173, de lunes a sábado de 8:00 AM a 6:00 PM, o en persona en la clínica. La reserva en línea aún no está disponible.',
          },
        },
        {
          id: 'cancelar-cita',
          heading: { en: 'Cancel or reschedule', es: 'Cancelar o reprogramar' },
          page: 2,
          keywords: ['cancelar', 'cancel', 'reprogramar', 'reschedule', 'cambiar', 'change', 'aviso', 'notice', 'horas', 'hours'],
          text: {
            en: 'You can cancel or reschedule free of charge up to 24 hours before your appointment. Call us at (305) 555-0173. Cancellations with less than 24 hours notice may carry a US$25 demo fee.',
            es: 'Puedes cancelar o reprogramar sin costo hasta 24 horas antes de tu cita. Llámanos al (305) 555-0173. Las cancelaciones con menos de 24 horas de aviso pueden tener un cargo de demo de US$25.',
          },
        },
        {
          id: 'ninos',
          heading: { en: 'Children', es: 'Niños' },
          page: 3,
          keywords: ['ninos', 'children', 'kids', 'nino', 'child', 'pediatria', 'pediatric', 'edad', 'age'],
          text: {
            en: 'We see children from 3 years old. A parent or guardian must come with the child to the first visit. Children under 16 cannot have whitening.',
            es: 'Atendemos niños desde los 3 años. Un padre o tutor debe acompañar al niño en la primera visita. Los menores de 16 años no pueden hacerse blanqueamiento.',
          },
        },
      ],
    },
    {
      id: 'doc-faq-salud',
      title: { en: 'Common Dental Questions', es: 'Preguntas frecuentes de salud dental' },
      source: 'Patient FAQ — clinical team (demo)',
      updated: '2026-11-15',
      author: 'Clinical team (demo)',
      sections: [
        {
          id: 'dolor-muella',
          heading: { en: 'Tooth pain', es: 'Dolor de muela' },
          page: 1,
          keywords: ['dolor', 'pain', 'muela', 'tooth', 'duele', 'hurts', 'sensibilidad', 'sensitivity', 'frio', 'cold'],
          text: {
            en: 'Tooth pain that lasts more than 2 days needs an in-person check-up: book an emergency visit. Rinse with warm salt water and avoid very cold or very hot food until your visit. This guide does not diagnose tooth pain; only an in-person exam can.',
            es: 'Un dolor de muela que dura más de 2 días necesita una revisión en persona: reserva una visita de urgencia. Enjuaga con agua tibia con sal y evita alimentos muy fríos o muy calientes hasta tu visita. Esta guía no diagnostica el dolor de muela; solo un examen en persona puede hacerlo.',
          },
        },
        {
          id: 'cada-cuanto-revision',
          heading: { en: 'How often to come', es: 'Cada cuánto venir' },
          page: 2,
          keywords: ['cada cuanto', 'how often', 'revision', 'checkup', 'chequeo', 'frecuencia', 'meses', 'months'],
          text: {
            en: 'We recommend a check-up and cleaning every 6 months. Patients with gum problems may need a visit every 3 to 4 months, as their dentist indicates.',
            es: 'Recomendamos una revisión y limpieza cada 6 meses. Los pacientes con problemas de encías pueden necesitar una visita cada 3 o 4 meses, según indique su dentista.',
          },
        },
      ],
    },
  ];

  // ── Frequently asked (demo questions, answered from the base) ─
  var FAQ = [
    { q: { en: 'What are your opening hours?', es: '¿Cuál es el horario?' }, docId: 'doc-horarios', sectionId: 'horarios' },
    { q: { en: 'How much does a cleaning cost?', es: '¿Cuánto cuesta una limpieza?' }, docId: 'doc-servicios', sectionId: 'limpieza-servicio' },
    { q: { en: 'Do you accept my insurance?', es: '¿Aceptan mi seguro?' }, docId: 'doc-seguros', sectionId: 'seguros-aceptados' },
    { q: { en: 'How do I book an appointment?', es: '¿Cómo reservo una cita?' }, docId: 'doc-citas', sectionId: 'reservar-cita' },
    { q: { en: 'What should I bring to my first visit?', es: '¿Qué debo llevar a mi primera visita?' }, docId: 'doc-preparacion', sectionId: 'primera-visita' },
    { q: { en: 'Do you treat children?', es: '¿Atienden niños?' }, docId: 'doc-citas', sectionId: 'ninos' },
  ];

  // ── Demo offers (the DOMINUS package, demo prices) ───────────
  // Same template prices as DOM-15 (US$249 setup / US$99 monthly):
  // DEMO prices of the template, not the unapproved round-2
  // proposal (US$990 + US$197/month), which is deliberately
  // absent from this bundle.
  var OFFERS = [
    {
      id: 'audit', priceUSD: 0,
      priceNote: { en: 'Free demo audit', es: 'Auditoría de demo gratuita' },
      name: { en: 'Free Audit', es: 'Auditoría Gratuita' },
      description: {
        en: 'We review the questions your team answers every day and show which ones a knowledge base could answer with sources.',
        es: 'Revisamos las preguntas que tu equipo responde cada día y mostramos cuáles podría responder una base de conocimiento con fuentes.',
      },
    },
    {
      id: 'setup', priceUSD: 249,
      priceNote: { en: 'One-time demo price', es: 'Precio de demo, pago único' },
      name: { en: 'Setup', es: 'Puesta en Marcha' },
      description: {
        en: 'We set up the knowledge specialist with your documents, hours and contact flow.',
        es: 'Configuramos el especialista de conocimiento con tus documentos, horarios y flujo de contacto.',
      },
    },
    {
      id: 'monthly', priceUSD: 99,
      priceNote: { en: 'Per month, demo price', es: 'Por mes, precio de demo' },
      name: { en: 'Monthly Follow-up', es: 'Seguimiento Mensual' },
      description: {
        en: 'The specialist keeps the base updated and reports which questions still have no answer.',
        es: 'El especialista mantiene la base actualizada e informa qué preguntas siguen sin respuesta.',
      },
    },
  ];

  // ── Lookups ──────────────────────────────────────────────────
  function getService(id) {
    for (var i = 0; i < SERVICES.length; i++) {
      if (SERVICES[i].id === id) return SERVICES[i];
    }
    return null;
  }

  function getOffer(id) {
    for (var i = 0; i < OFFERS.length; i++) {
      if (OFFERS[i].id === id) return OFFERS[i];
    }
    return null;
  }

  function getDocument(id) {
    for (var i = 0; i < DOCUMENTS.length; i++) {
      if (DOCUMENTS[i].id === id) return DOCUMENTS[i];
    }
    return null;
  }

  function getSection(docId, sectionId) {
    var doc = getDocument(docId);
    if (!doc) return null;
    for (var i = 0; i < doc.sections.length; i++) {
      if (doc.sections[i].id === sectionId) return doc.sections[i];
    }
    return null;
  }

  function listServices() { return SERVICES.slice(); }
  function listOffers() { return OFFERS.slice(); }
  function listDocuments() { return DOCUMENTS.slice(); }
  function listFaq() { return FAQ.slice(); }

  return {
    BUSINESS: BUSINESS,
    HOURS: HOURS,
    SERVICES: SERVICES,
    OFFERS: OFFERS,
    DOCUMENTS: DOCUMENTS,
    FAQ: FAQ,
    getService: getService,
    getOffer: getOffer,
    getDocument: getDocument,
    getSection: getSection,
    listServices: listServices,
    listOffers: listOffers,
    listDocuments: listDocuments,
    listFaq: listFaq,
  };
}));
