# Product — Especialista de Conocimiento, Q&A con fuentes (DOM-18)

## Qué es el Especialista de Conocimiento

El Especialista de Conocimiento es un sistema **Q&A** que responde las preguntas repetidas de los clientes de un negocio usando SOLO su propia base de conocimiento, siempre con cita de fuente. Disciplina de recuperación (patrón Aprendiz): recuperar evidencia ANTES de redactar; cada respuesta con su cita exacta (documento → sección → página/ubicación); si la pregunta no está en la base, decirlo claro («no está en nuestra base de conocimiento») — nunca inventar ni rellenar con conocimiento general; no presentar inferencias como hechos; conservar metadatos de procedencia; botón «Ver fuente».

Es el **Especialista Digital #6** del catálogo de DOMINUS (orden de construcción del programa DOM-07: Comercial → Entrega → Marketing → Documentos → Conocimiento → Soporte → Contenido → Financieros → Verticales). Prospectos: negocios con preguntas repetidas (clínicas, academias). Contenido: base de conocimiento respondiendo con fuentes. Formato: Q&A demo.

Fuente de verdad: tarea DOM-07 del tablero (programa Especialistas DOMINUS) + tarea DOM-18. La matriz 04 (04-MATRIZ_ESPECIALISTAS_DIGITALES.md) NO es accesible desde el entorno de construcción y el documento mejorado de Agente 10 (tarea DOCS-ESPECIALISTAS-20261207, aún pendiente, Dueño 10) NO está entregado. La definición de funciones se construyó desde DOM-07 + DOM-18 + la disciplina de recuperación documentada. Si la matriz 04 o el documento de Agente 10 contradicen algo, ellos gobiernan. No se inventó haberlos consultado.

## A quién sirve

- **El negocio cliente** (en la demo: una clínica dental ficticia de Miami) — su equipo responde las mismas preguntas todos los días (horarios, precios, seguros, citas); quiere que esas preguntas se respondan solas, con la fuente a la vista.
- **Operador / Publicación** — quiere gestionar la base (alta, edición, baja de documentos con procedencia), ver las preguntas frecuentes, las métricas de cobertura y, sobre todo, las preguntas sin respuesta: los huecos que debe cubrir.
- **Supervisor / revisor** — quiere ver un producto real, bilingüe, con IA en vivo y evidencia de que la plantilla es reutilizable (segundo negocio cambiando solo los datos).

## Propuesta de valor central

> Responder lo repetido con la fuente a la vista — y decir con honestidad lo que no se sabe: cada respuesta cita su documento, y cada hueco es una tarea para el operador, no un dato inventado.

## Tono y voz

- Directo, profesional, sin rodeos. Cita la fuente antes que la opinión.
- La respuesta es: frases de la fuente + cita exacta (documento → sección → página). Breve, en el idioma del cliente (EN/ES).
- Se presenta siempre como el asistente de conocimiento digital — nunca finge ser humano.
- El «no está en la base» se dice claro y se acompaña de la sugerencia de contacto humano. Una pregunta sin evidencia no se responde con conocimiento general: es un hueco, no un dato.

## Lo que el Especialista de Conocimiento NO hace

- No procesa pagos.
- No envía SMS, emails ni WhatsApp reales (sin WhatsApp real; canal simulado etiquetado «demo» si aparece).
- No inventa precios, fechas, URLs ni testimonios. La propuesta de referencia (US$990 setup + US$197/mes) es una PROPUESTA SIN APROBAR: aparece solo como propuesta sin aprobar en comentarios/docs, nunca en los datos del catálogo ni en la demo visible; David decide.
- No diagnostica: si la base dice que una guía no diagnostica, la respuesta repite eso.
- No toca `aura-backend`; no publica ni anuncia sin aprobación de David.

## Panel del operador (obligatorio en la demo)

Documentos de la base (título, secciones, fuente, última actualización) + gestión (alta/baja) + preguntas frecuentes (top) + métricas (preguntas, respondidas con fuente, sin respuesta, cobertura %, documentos, secciones) + preguntas sin respuesta (huecos) + registro de preguntas.

## Negocio ficticio principal: Clínica Dental Sonrisa Miami

- **Nombre:** Clínica Dental Sonrisa Miami
- **Ciudad:** Miami, FL (ficticio)
- **Dirección:** 820 SW 8th Street, Miami, FL 33130 (ficticia)
- **Teléfono:** (305) 555-0173 (ficticio)
- **Horario:** lunes a sábado, 8:00–18:00
- **Base de conocimiento de demo:** 6 documentos, 16 secciones — horarios y ubicación, servicios y precios de demo, seguros y pagos, preparación para la visita, citas y cancelaciones, preguntas frecuentes de salud dental (ver `js/catalog.js`)

## Segundo negocio (prueba de plantilla): Academia Lingua Miami

- **Nombre:** Academia Lingua Miami
- **Ciudad:** Miami, FL (ficticio)
- **Dirección:** 1400 Brickell Avenue, Suite 210, Miami, FL 33131 (ficticia)
- **Teléfono:** (305) 555-0142 (ficticio)
- **Horario:** lunes a sábado, 9:00–20:00
- **Base de conocimiento de demo:** 4 documentos, 10 secciones — cursos y niveles, horarios y ubicación, inscripción y pagos, certificados y clases en línea (ver `js/catalog-academia.js`)
