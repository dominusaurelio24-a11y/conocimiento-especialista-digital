# Tasks — Especialista de Conocimiento (DOM-18)

Build realizado directamente por el agente (Kiro sin créditos), siguiendo el patrón DOM-15/Aura. Estado: todas completas en el bundle.

- [x] 1. Copiar la estructura de DOM-15 como base (patrón Aura: spec .kiro, steering, frontend estático bilingüe, backend Node/Express + Gemini, tests con node --test)
- [x] 2. Motor de recuperación `public/js/conocimiento.js`: normalización + tokenización ES/EN, términos genéricos sin valor de evidencia, scoring (título ×3, clave ×3, título doc ×2, cuerpo ×1, frase exacta ×5, precio ×4), MIN_SCORE = 4, respuesta con citas exactas, «no está en la base» honesto, frase de precio desde la fuente, FAQ, store de documentos con validación y procedencia, registro de preguntas y métricas
- [x] 3. Catálogos como dato puro: `catalog.js` (Clínica Dental Sonrisa Miami, 6 documentos, 16 secciones) y `catalog-academia.js` (Academia Lingua Miami, 4 documentos, 10 secciones), mismo shape
- [x] 4. Datos semilla ficticios `demo-data.js`: 10 preguntas (8 respondidas con fuente, 2 sin respuesta honesta), cobertura 80%, respuestas calculadas con el motor real
- [x] 5. Frontend bilingüe EN/ES: `index.html` (widget Q&A + base de conocimiento + métricas) y `dashboard.html` (panel del operador), `chat.js`, `dashboard.js`, `i18n.js`, `css/main.css`
- [x] 6. Backend `server/server.js`: 10 endpoints (health, catalog, documentos GET/POST/DELETE, buscar, pregunta con Gemini/503, faq, preguntas, metricas) + `mcp-conocimiento.js` (list_documents, list_metrics, answer_question)
- [x] 7. Tests: 12 archivos, 181 tests, todos en verde (`node --test`; en Node 24 de este entorno `node --test tests/` falla tratando `tests/` como módulo, por eso se usa el descubrimiento automático)
- [x] 8. Specs y steering actualizados a DOM-18 (requirements/design/tasks, product/structure/tech)
- [x] 9. README.md, VIDEO-GUION.md, render.yaml, .env.example, LICENSE (MIT), .gitignore
- [ ] 10. Despliegue (lo hace el Supervisor): repo público + Pages en vivo + backend Render con Gemini real + QA en vivo + vídeo demo <3 min
