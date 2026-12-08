# VIDEO-GUION — Especialista de Conocimiento (demo, <3 min)

**Formato:** grabación de pantalla del widget público (GitHub Pages) + voz en off en español. Duración total objetivo: **2:35**. Todos los negocios y datos que aparecen son ficticios y están etiquetados como demo. La grabación se hace tras el despliegue (repo + Pages + Render con Gemini real); si el backend está caído, el guion indica la ruta por reglas.

## Escena 1 — Qué es el Especialista de Conocimiento (0:00–0:20, 20 s)

- **Pantalla:** `index.html`, hero + widget Q&A.
- **Voz:** «Este es el Especialista de Conocimiento de DOMINUS. No es un chat que improvisa respuestas: responde solo desde la base de conocimiento del negocio, y cada respuesta trae su fuente exacta. Si una pregunta no está en la base, lo dice con honestidad.»
- **Nota en pantalla:** «Demo — negocios ficticios».

## Escena 2 — Pregunta con fuente (0:20–0:50, 30 s)

- **Pantalla:** escribir «¿Cuál es el horario de la clínica?» y pulsar Preguntar.
- **Voz:** «Primero, una pregunta repetida: el horario. La respuesta viene de la guía de horarios y ubicación, sección horario de apertura, página 1. No es texto generado de la nada: es la frase de la fuente, con su cita.»
- **Acción:** pulsar «Ver fuente» y mostrar el texto fuente exacto.

## Escena 3 — Pregunta de precio (0:50–1:15, 25 s)

- **Pantalla:** escribir «How much does a cleaning cost?» (en inglés) y pulsar Ask.
- **Voz:** «También en inglés: cuánto cuesta una limpieza. La respuesta cita el documento de servicios y precios, página 1, con el precio de demo, US$89. El precio viene de la fuente, no de la memoria del modelo.»
- **Acción:** señalar la cita y el precio en la respuesta.

## Escena 4 — «No está en la base», honesto (1:15–1:40, 25 s)

- **Pantalla:** escribir «¿Cuánto cuesta un implante dental?» y pulsar Preguntar.
- **Voz:** «Ahora una pregunta que NO está en la base: un implante. El especialista no inventa un precio: dice claro que no está en nuestra base de conocimiento y sugiere llamar al equipo. Un hueco es una tarea, no un dato inventado.»
- **Acción:** mostrar el mensaje honesto y la sugerencia de contacto humano.

## Escena 5 — Panel del operador (1:40–2:10, 30 s)

- **Pantalla:** `dashboard.html`: documentos, métricas y preguntas sin respuesta.
- **Voz:** «Y esto es lo que ve el operador: los documentos de la base con su procedencia, las métricas — 10 preguntas, 8 respondidas con fuente, cobertura del 80% — y las preguntas sin respuesta. Esas dos, el implante y los cepillos, son huecos: el operador añade un documento y la próxima vez sí hay respuesta.»
- **Acción:** señalar la cobertura y la lista de preguntas sin respuesta; mostrar cómo se elimina un documento (opcional).

## Escena 6 — Segundo negocio (2:10–2:35, 25 s)

- **Pantalla:** volver a `index.html`, pulsar el botón «Academia Lingua Miami», preguntar «¿Cuánto cuesta el curso de inglés?».
- **Voz:** «Y el mismo especialista atiende otro negocio sin cambiar el código: la academia de idiomas. Solo cambian los datos del catálogo. La respuesta vuelve a venir con su fuente: cursos y precios, página 3.»
- **Cierre en pantalla:** «Especialista de Conocimiento — DOMINUS (demo)».

## Notas de producción

- Grabar en escritorio (1280×720 mínimo) y revisar también en móvil (el widget es responsive).
- Ruta IA real primero: las respuestas deben venir reformuladas por Gemini desde la evidencia (vía `/api/pregunta`). Si el backend está caído, grabar las escenas con el motor por reglas y decirlo en la voz («sin backend, motor por reglas»).
- No mostrar nunca la clave Gemini, ni precios reales, ni la propuesta sin aprobar (US$990 + US$197/mes). Los precios visibles son precios de demo del catálogo.
- Verificar antes de grabar: `node --test` en verde y el widget cargando sin errores en la consola del navegador.
