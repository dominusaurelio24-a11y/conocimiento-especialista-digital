# Structure — Layout del repositorio (DOM-18)

Referencia canónica del layout de archivos. Toda sesión debe respetar esta estructura y no crear archivos fuera de ella sin actualizar este documento.

```
conocimiento-especialista-digital/
│
├── .kiro/
│   ├── specs/
│   │   └── conocimiento-v1/
│   │       ├── requirements.md        ← criterios de aceptación por requisito
│   │       ├── design.md              ← arquitectura, componentes, decisiones
│   │       └── tasks.md               ← tareas por sesión con estado [x]/[ ]
│   ├── steering/
│   │   ├── product.md                 ← qué es el Especialista de Conocimiento, a quién sirve, tono
│   │   ├── tech.md                    ← stack, reglas que no cambian, convenciones
│   │   └── structure.md               ← este archivo
│   ├── hooks/
│   │   └── run-tests.json             ← hook: corre tests al guardar js/tests
│   └── settings/
│       └── mcp.json                   ← MCP server conocimiento-catalogue
│
├── public/
│   ├── index.html                     ← widget Q&A + base de conocimiento + métricas
│   ├── dashboard.html                 ← panel del operador
│   ├── css/
│   │   └── main.css                   ← variables, reset, tipografía, layout, Q&A
│   ├── js/
│   │   ├── catalog.js                 ← datos del negocio 1 (el único archivo que cambia por negocio)
│   │   ├── catalog-academia.js        ← datos del negocio 2 (mismo shape)
│   │   ├── conocimiento.js            ← motor de recuperación y Q&A: scoring, citas, «no está en la base», store de documentos, métricas (sin DOM)
│   │   ├── demo-data.js               ← datos semilla ficticios (sin DOM)
│   │   ├── chat.js                    ← widget Q&A (render + cableado)
│   │   ├── dashboard.js               ← panel del operador (render + cableado)
│   │   └── i18n.js                    ← toggle EN/ES + diccionario
│   └── i18n/
│       ├── en.json                    ← strings EN
│       └── es.json                    ← strings ES
│
├── server/
│   ├── server.js                      ← Express: /api/health, /api/catalog, /api/documentos, /api/buscar, /api/pregunta, /api/faq, /api/preguntas, /api/metricas
│   ├── mcp-conocimiento.js            ← MCP server stdio
│   ├── package.json
│   └── .env.example                   ← GEMINI_API_KEY=your_key_here
│
├── tests/
│   ├── catalogos.test.js              ← catálogo como dato puro (2 negocios) + propuesta sin aprobar ausente
│   ├── recuperacion.test.js           ← normalización, scoring, recuperación, términos genéricos
│   ├── respuesta.test.js              ← respuestas con citas, «no está en la base» honesto
│   ├── documentos.test.js             ← store de documentos: validación, alta, edición, baja
│   ├── metricas.test.js               ← registro de preguntas y métricas de cobertura
│   ├── faq.test.js                    ← FAQ de demo
│   ├── i18n.test.js                   ← diccionario EN/ES
│   ├── demo-data.test.js              ← datos semilla
│   ├── chat.test.js                   ← render del widget Q&A
│   ├── dashboard.test.js              ← panel del operador
│   ├── server.test.js                 ← endpoints HTTP, 503 sin clave Gemini
│   └── mcp.test.js                    ← MCP server (JSON-RPC)
│
├── VIDEO-GUION.md                     ← guion del vídeo demo (<3 min)
├── .gitignore                         ← node_modules, .env — NUNCA .kiro
├── LICENSE                            ← MIT
└── README.md                          ← qué es, cómo correr, URL demo, cómo se usó la plantilla
```

## Reglas de estructura

- `.kiro/` **nunca** va en `.gitignore`. Es parte del estándar de demo de DOMINUS.
- `server/.env` **siempre** va en `.gitignore`. La key de Gemini no toca el repo.
- `public/js/catalog.js` es el único archivo de datos del negocio. El motor lo importa; el backend también lo usa (mismo módulo). Para el segundo negocio se usa `catalog-academia.js` en su lugar — sin tocar nada más.
- Todos los archivos JS del frontend son scripts clásicos (no ES modules), cargados con `<script src="...">` en orden en el HTML. Sin `import`/`export` en el browser.
- `public/js/conocimiento.js` es lógica pura (sin DOM): el navegador, el backend y los tests la importan igual.
