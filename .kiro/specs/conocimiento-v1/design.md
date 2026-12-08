# Design — Especialista de Conocimiento (DOM-18)

## Arquitectura

```
┌──────────────────────────────┐   ┌──────────────────────────────┐
│  GitHub Pages (estático)     │   │  Render (Node/Express)       │
│  public/index.html           │   │  server/server.js            │
│  public/dashboard.html       │   │  GEMINI_API_KEY (env)        │
│  public/js/conocimiento.js ──┼──▶│  /api/pregunta (Gemini       │
│  public/js/catalog*.js       │   │  reformula la evidencia)     │
│  public/js/demo-data.js      │   └──────────────────────────────┘
│  public/js/chat.js           │
│  public/js/dashboard.js      │
│  public/js/i18n.js           │
└──────────────────────────────┘
```

El motor (`conocimiento.js`) es lógica pura sin DOM y se comparte entre navegador, backend y tests (patrón UMD, como DOM-15). El catálogo es dato puro: cambiar de negocio = cambiar `catalog.js` por `catalog-academia.js`.

## Componentes

### conocimiento.js — motor (sin DOM)
- `normalize()` / `tokenize()`: minúsculas, sin acentos, sin stopwords ES/EN; `GENERIC_TERMS` (dental, clínica, academia…) no cuentan como evidencia.
- `scoreSection()`: título de sección ×3, palabra clave ×3, título del documento ×2, cuerpo ×1 por ocurrencia (máx. 3); bonus de frase exacta ×5; bonus de precio ×4 cuando la pregunta es de precio y el título es de precios (y la sección ya coincidió en un término real).
- `MIN_SCORE = 4`: umbral de evidencia; `retrieve()` solo devuelve secciones ≥ MIN_SCORE, así que recuperación y respuesta acuerdan qué es evidencia.
- `answerQuestion()`: si no hay evidencia, respuesta honesta «no está en nuestra base» + sugerencia de contacto humano; si la hay, cita las frases fuente que contienen los términos coincidentes (máx. 3 frases) + cita exacta (documento → sección → página). Si la pregunta es de precio, incluye además la frase con el precio (US$…).
- `extractEvidence()`: frases fuente, nunca parafraseo en el motor por reglas.
- `findFaq()`: la FAQ más cercana cuando al menos la mitad de sus términos coinciden.
- `validateDocument()` / `createStore()`: alta, edición y baja de documentos con procedencia (fuente, actualizado, autor); la validación rechaza documentos sin id, título o secciones con texto.
- `logQuestion()` / `computeMetrics()`: registro de preguntas; métricas (respondidas con fuente, sin respuesta, cobertura %, top de preguntas, preguntas por documento).

### catalog.js / catalog-academia.js — dato puro
Mismo shape: `BUSINESS`, `HOURS`, `SERVICES` (con `priceUSD` de demo), `OFFERS` (auditoría gratuita, setup y mensual de demo), `DOCUMENTS` (con procedencia y secciones con `page`, `keywords` y texto EN/ES), `FAQ`. Negocio 1: Clínica Dental Sonrisa Miami — 6 documentos, 16 secciones (horarios, servicios y precios, seguros, preparación, citas, salud dental). Negocio 2: Academia Lingua Miami — 4 documentos, 10 secciones (cursos y niveles, horarios, inscripción, certificados y clases en línea).

### demo-data.js — semilla ficticia
10 preguntas construidas con el motor real (no respuestas hardcodeadas): 8 respondidas con fuente, 2 sin respuesta honesta (implante dental, cepillos eléctricos). Cobertura 80%.

### chat.js / dashboard.js — vistas
`chat.js` es el widget Q&A: caja de pregunta, preguntas de ejemplo, respuestas con citas y «Ver fuente», cambio de negocio (clínica ↔ academia), fallback al motor por reglas si el backend no está o cae. `dashboard.js` es el panel del operador: documentos con procedencia, métricas, top de preguntas, preguntas sin respuesta y registro. Render puro (strings) + cableado DOM; persistencia de demo en localStorage.

### server.js — backend
Express + Gemini. `POST /api/pregunta` con `rules=true` devuelve la respuesta por reglas (200); sin `rules`, Gemini reformula SOLO la evidencia recuperada (503 sin clave, 502 si falla Gemini); sin evidencia no se llama a Gemini y la respuesta honesta sale directa (200). Resto de endpoints 100% por reglas: `/api/buscar` (recuperación con puntuación y citas), `/api/documentos` (GET/POST/DELETE), `/api/faq`, `/api/preguntas`, `/api/metricas`. Estado en memoria sembrado con `demo-data.js`.

### mcp-conocimiento.js — MCP stdio
Herramientas de solo lectura: `list_documents`, `list_metrics`, `answer_question` (motor por reglas).

## Decisiones

- **Sin framework, sin build step** (estándar DOMINUS/Aura).
- **Recuperar antes de redactar**: el backend nunca pide a Gemini que responda sin evidencia; la evidencia manda y Gemini solo reformula.
- **El umbral es el contrato**: `retrieve()` y `answerQuestion()` comparten MIN_SCORE; una sección por debajo no es fuente en ningún sitio.
- **Los términos genéricos no son evidencia**: sin esta regla, «¿cuánto cuesta un implante?» habría «respondido» con la limpieza solo porque ambas mencionan lo dental.
- **La frase con el precio es parte de la respuesta**: una pregunta de precio sin la frase del precio no responde; el motor la incluye desde la fuente, nunca de memoria.
- **La propuesta US$990 + US$197/mes no existe en los datos**: los precios de demo del catálogo (US$249 setup / US$99 mensual, patrón DOM-15) son precios de demo de la plantilla, no esa propuesta; un test lo verifica en los dos catálogos.
