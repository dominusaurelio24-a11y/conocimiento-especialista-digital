/**
 * catalog-academia.js — Academia Lingua Miami knowledge base (DOM-18, business 2)
 *
 * The SAME shape as public/js/catalog.js (Clínica Dental Sonrisa
 * Miami): the same engine, the same Q&A widget, the same operator
 * panel — only this file changes. It proves the catalogue is pure
 * data: the Knowledge Specialist serves a second, unrelated
 * business (a language academy) without any code change.
 *
 * All data here is FICTIONAL demo data for the fictional business
 * "Academia Lingua Miami". Prices are demo prices, the address and
 * phone are fictional. Nothing here is real-business data.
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
    root.ConocimientoCatalogAcademia = factory(); // Browser
  }
}(typeof self !== 'undefined' ? self : this, function () {

  // ── Business info ────────────────────────────────────────────
  // Fictional business (demo). Address and phone are fictional.
  var BUSINESS = {
    name:    'Academia Lingua Miami',
    nameEs:  'Academia Lingua Miami',
    address: '1400 Brickell Avenue, Suite 210, Miami, FL 33131',
    phone:   '(305) 555-0142',
    city:    'Miami, FL',
    type:    'language_academy',
  };

  // ── Hours ────────────────────────────────────────────────────
  // openDays: 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
  var HOURS = {
    openDays:  [1, 2, 3, 4, 5, 6],   // Mon–Sat
    closedDays:[0],                   // Sun
    openTime:  '09:00',
    closeTime: '20:00',
    label: {
      en: 'Monday – Saturday, 9:00 AM – 8:00 PM. Closed Sunday.',
      es: 'Lunes – Sábado, 9:00 AM – 8:00 PM. Cerrado domingo.',
    },
  };

  // ── Services (demo prices, labelled demo in the UI) ──────────
  var SERVICES = [
    {
      id:          'ingles-general',
      icon:        '🇺🇸',
      durationMin: 90,
      priceUSD:    159,
      name: { en: 'General English Course', es: 'Curso de Inglés General' },
      description: {
        en: 'Group English course, 3 sessions a week, from US$159 per month (demo price).',
        es: 'Curso de inglés en grupo, 3 sesiones por semana, desde US$159 al mes (precio de demo).',
      },
    },
    {
      id:          'espanol-extranjeros',
      icon:        '🇪🇸',
      durationMin: 90,
      priceUSD:    139,
      name: { en: 'Spanish for Foreigners', es: 'Español para Extranjeros' },
      description: {
        en: 'Group Spanish course, 2 sessions a week, from US$139 per month (demo price).',
        es: 'Curso de español en grupo, 2 sesiones por semana, desde US$139 al mes (precio de demo).',
      },
    },
    {
      id:          'clases-particulares',
      icon:        '👩‍🏫',
      durationMin: 60,
      priceUSD:    45,
      name: { en: 'Private Lessons', es: 'Clases Particulares' },
      description: {
        en: 'One-to-one lessons, from US$45 per hour (demo price).',
        es: 'Clases individuales, desde US$45 por hora (precio de demo).',
      },
    },
  ];

  // ── Knowledge base ───────────────────────────────────────────
  var DOCUMENTS = [
    {
      id: 'doc-cursos',
      title: { en: 'Courses and Levels', es: 'Cursos y niveles' },
      source: 'Course catalogue — academic office (demo)',
      updated: '2026-11-22',
      author: 'Academic office (demo)',
      sections: [
        {
          id: 'niveles',
          heading: { en: 'Levels', es: 'Niveles' },
          page: 1,
          keywords: ['nivel', 'level', 'principiante', 'beginner', 'intermedio', 'intermediate', 'avanzado', 'advanced', 'a1', 'b2', 'c1'],
          text: {
            en: 'We teach 6 levels, from A1 beginner to C2 advanced, following the Common European Framework. New students take a free placement test before enrolling.',
            es: 'Enseñamos 6 niveles, desde A1 principiante hasta C2 avanzado, según el Marco Común Europeo. Los estudiantes nuevos hacen una prueba de nivel gratuita antes de inscribirse.',
          },
        },
        {
          id: 'cursos-disponibles',
          heading: { en: 'Available courses', es: 'Cursos disponibles' },
          page: 2,
          keywords: ['curso', 'course', 'ingles', 'english', 'espanol', 'spanish', 'frances', 'french', 'grupo', 'group', 'particular', 'private'],
          text: {
            en: 'We offer group English and Spanish courses, and private lessons in English, Spanish and French. Group courses run 3 sessions a week for English and 2 sessions a week for Spanish. Private lessons are one-to-one and last 60 minutes.',
            es: 'Ofrecemos cursos en grupo de inglés y español, y clases particulares de inglés, español y francés. Los cursos en grupo son 3 sesiones por semana para inglés y 2 sesiones por semana para español. Las clases particulares son individuales y duran 60 minutos.',
          },
        },
        {
          id: 'precios-cursos',
          heading: { en: 'Course prices (demo)', es: 'Precios de los cursos (demo)' },
          page: 3,
          keywords: ['precio', 'price', 'costo', 'cost', 'cuanto cuesta', 'mensualidad', 'month', 'descuento', 'discount', 'ingles', 'espanol', 'english', 'spanish'],
          text: {
            en: 'Group English costs from US$159 per month and group Spanish from US$139 per month (demo prices). Private lessons cost from US$45 per hour (demo price). A 10% demo discount applies when two family members enroll together.',
            es: 'El inglés en grupo cuesta desde US$159 al mes y el español en grupo desde US$139 al mes (precios de demo). Las clases particulares cuestan desde US$45 por hora (precio de demo). Hay un descuento de demo del 10% cuando se inscriben dos familiares juntos.',
          },
        },
      ],
    },
    {
      id: 'doc-horarios-academia',
      title: { en: 'Schedules and Location', es: 'Horarios y ubicación' },
      source: 'Student guide — reception (demo)',
      updated: '2026-11-22',
      author: 'Reception team (demo)',
      sections: [
        {
          id: 'horarios-academia',
          heading: { en: 'Opening hours', es: 'Horario de apertura' },
          page: 1,
          keywords: ['horario', 'hours', 'abierto', 'open', 'cierra', 'close', 'domingo', 'sunday', 'clases', 'classes'],
          text: {
            en: 'The academy is open Monday to Saturday, from 9:00 AM to 8:00 PM. We are closed on Sundays and on public holidays. Morning groups start at 9:00 AM and evening groups at 6:30 PM.',
            es: 'La academia abre de lunes a sábado, de 9:00 AM a 8:00 PM. Cerramos los domingos y los días festivos. Los grupos de la mañana empiezan a las 9:00 AM y los de la tarde a las 6:30 PM.',
          },
        },
        {
          id: 'ubicacion-academia',
          heading: { en: 'Address and contact', es: 'Dirección y contacto' },
          page: 2,
          keywords: ['direccion', 'address', 'ubicacion', 'location', 'telefono', 'phone', 'brickell', 'llegar'],
          text: {
            en: 'We are at 1400 Brickell Avenue, Suite 210, Miami, FL 33131. Call us at (305) 555-0142. The Metrorail Brickell station is two blocks away.',
            es: 'Estamos en 1400 Brickell Avenue, Suite 210, Miami, FL 33131. Llámanos al (305) 555-0142. La estación de Metrorail de Brickell está a dos cuadras.',
          },
        },
      ],
    },
    {
      id: 'doc-inscripcion',
      title: { en: 'Enrollment and Payments', es: 'Inscripción y pagos' },
      source: 'Enrollment policy — administration (demo)',
      updated: '2026-11-19',
      author: 'Administration team (demo)',
      sections: [
        {
          id: 'inscripcion',
          heading: { en: 'How to enroll', es: 'Cómo inscribirse' },
          page: 1,
          keywords: ['inscribir', 'enroll', 'inscripcion', 'enrollment', 'matricula', 'registration', 'requisitos', 'requirements'],
          text: {
            en: 'To enroll, take the free placement test and bring a photo ID. Students under 18 need a parent or guardian to sign the enrollment. There is a one-time demo enrollment fee of US$30.',
            es: 'Para inscribirse, haz la prueba de nivel gratuita y trae una identificación con foto. Los menores de 18 años necesitan que un padre o tutor firme la inscripción. Hay una cuota de inscripción única de demo de US$30.',
          },
        },
        {
          id: 'pagos-academia',
          heading: { en: 'Payment methods', es: 'Formas de pago' },
          page: 2,
          keywords: ['pago', 'payment', 'tarjeta', 'card', 'efectivo', 'cash', 'mensual', 'monthly', 'reembolso', 'refund'],
          text: {
            en: 'We accept cash, debit and credit cards. Courses are paid monthly in advance. If you cancel before the second week of the month, we refund the remaining weeks (demo terms).',
            es: 'Aceptamos efectivo, tarjetas de débito y crédito. Los cursos se pagan por mes por adelantado. Si cancelas antes de la segunda semana del mes, reembolsamos las semanas restantes (condiciones de demo).',
          },
        },
        {
          id: 'cancelar-curso',
          heading: { en: 'Cancel or change groups', es: 'Cancelar o cambiar de grupo' },
          page: 3,
          keywords: ['cancelar', 'cancel', 'cambiar', 'change', 'grupo', 'group', 'baja', 'ausencia', 'absence'],
          text: {
            en: 'You can change groups free of charge once per month, if there is a free seat at your level. To cancel, tell us at least 7 days before the next month starts.',
            es: 'Puedes cambiar de grupo sin costo una vez al mes, si hay un lugar libre en tu nivel. Para cancelar, avísanos al menos 7 días antes de que empiece el próximo mes.',
          },
        },
      ],
    },
    {
      id: 'doc-certificados',
      title: { en: 'Certificates and Online Classes', es: 'Certificados y clases en línea' },
      source: 'Academic guide — academic office (demo)',
      updated: '2026-11-21',
      author: 'Academic office (demo)',
      sections: [
        {
          id: 'certificados',
          heading: { en: 'Certificates', es: 'Certificados' },
          page: 1,
          keywords: ['certificado', 'certificate', 'diploma', 'examen', 'exam', 'toefl', 'dele', 'titulo'],
          text: {
            en: 'At the end of each level you receive a certificate of completion. We also prepare students for the TOEFL and DELE exams in separate preparation groups.',
            es: 'Al final de cada nivel recibes un certificado de finalización. También preparamos para los exámenes TOEFL y DELE en grupos de preparación aparte.',
          },
        },
        {
          id: 'clases-linea',
          heading: { en: 'Online classes', es: 'Clases en línea' },
          page: 2,
          keywords: ['linea', 'online', 'virtual', 'zoom', 'remoto', 'remote', 'internet'],
          text: {
            en: 'All group courses are also available online by video call, at the same hours and the same demo prices. Private lessons can be in person or online, as you prefer.',
            es: 'Todos los cursos en grupo también están disponibles en línea por videollamada, en los mismos horarios y con los mismos precios de demo. Las clases particulares pueden ser presenciales o en línea, como prefieras.',
          },
        },
      ],
    },
  ];

  // ── Frequently asked (demo questions, answered from the base) ─
  var FAQ = [
    { q: { en: 'What levels do you teach?', es: '¿Qué niveles enseñan?' }, docId: 'doc-cursos', sectionId: 'niveles' },
    { q: { en: 'How much is the English course?', es: '¿Cuánto cuesta el curso de inglés?' }, docId: 'doc-cursos', sectionId: 'precios-cursos' },
    { q: { en: 'Do you have online classes?', es: '¿Tienen clases en línea?' }, docId: 'doc-certificados', sectionId: 'clases-linea' },
    { q: { en: 'How do I enroll?', es: '¿Cómo me inscribo?' }, docId: 'doc-inscripcion', sectionId: 'inscripcion' },
    { q: { en: 'Where are you located?', es: '¿Dónde están ubicados?' }, docId: 'doc-horarios-academia', sectionId: 'ubicacion-academia' },
  ];

  // ── Demo offers (same template prices as the clinic) ──────────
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
