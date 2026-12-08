# Especialista de Conocimiento — Q&A con fuentes, demo viva con IA real (DOMINUS)

**El Especialista de Conocimiento** es el sistema Q&A de DOMINUS, trabajando para un negocio ficticio de Miami («Clínica Dental Sonrisa Miami»): responde las preguntas repetidas de los clientes usando solo la base de conocimiento del negocio — siempre con cita de fuente (documento → sección → página). Si una pregunta no está en la base, lo dice con honestidad y sugiere el contacto humano; nunca inventa. El operador gestiona la base (alta, edición, baja de documentos con procedencia) y ve las métricas de cobertura y las preguntas sin respuesta.

Es el Especialista Digital #6 del catálogo **DOMINUS** (programa DOM-07). La misma plantilla (catálogo + motor + widget) se convierte en el especialista de cualquier negocio cambiando solo el archivo de datos: el segundo negocio de demo es la «Academia Lingua Miami». Está construido sobre la plantilla de **Aura** (especialista #1) y reutiliza la técnica de DOM-15 (backend Node/Express + Gemini, tests, panel, bilingüe), no su posicionamiento.

> **Fuente de verdad:** tarea DOM-07 del tablero (programa Especialistas DOMINUS) + tarea DOM-18. La matriz 04 (04-MATRIZ_ESPECIALISTAS_DIGITALES.md) NO es accesible desde el entorno de construcción y el documento mejorado de Agente 10 (tarea DOCS-ESPECIALISTAS-20261207, aún pendiente) NO está entregado: la definición de funciones se construyó desde DOM-07 + DOM-18 + la disciplina de recuperación documentada. Si la matriz 04 o el documento de Agente 10 contradicen algo, ellos gobiernan.

---

## Demo

🌐 **URL pública:** _(pendiente de despliegue por el Supervisor — el repo aún no existe)_

📹 **Video demo:** _(pendiente de grabación tras el despliegue — ver VIDEO-GUION.md)_

---

## ¿Qué hace el Especialista de Conocimiento?

| Función | Descripción |
|---|---|
| Q&A con fuentes | Cada respuesta cita su documento → sección → página, con botón «Ver fuente» que muestra el texto fuente exacto |
| Recuperar antes de redactar | El motor recupera la evidencia primero (scoring por sección); Gemini solo reformula esa evidencia, nunca añade hechos |
| «No está en la base» honesto | Sin evidencia no hay respuesta inventada: mensaje claro + sugerencia de contacto humano |
| Ingesta / gestión de la base | Alta, edición y baja de documentos, con procedencia (fuente, fecha, autor) y validación |
| Búsqueda / recuperación | Índice desde los textos reales: títulos ×3, claves ×3, cuerpo ×1, frase exacta ×5, precio ×4; umbral MIN_SCORE = 4 |
| Panel del operador | Documentos, preguntas frecuentes (top), métricas (respondidas con fuente, sin respuesta, cobertura %, documentos, secciones) y huecos (preguntas sin respuesta) |
| Modo demo | Preguntas de ejemplo en EN/ES, incluidas dos que NO están en la base (implante, cepillos eléctricos) para mostrar el camino honesto |
| Segundo negocio | Academia Lingua Miami (academia de idiomas ficticia): mismo motor, solo cambian los datos |
| Bilingüe | Widget y panel completos EN/ES |
| IA en vivo | Gemini reformula la evidencia recuperada (la respuesta por reglas es el fallback) |
| Sin pagos ni WhatsApp real | Sin pagos reales, sin WhatsApp real |

---

## Cómo correrlo localmente

### Solo frontend (sin IA en vivo)

```bash
# No requiere instalación — abre directamente en el navegador
open public/index.html
```

### Con backend (IA en vivo via Gemini)

```bash
cd server
npm install
cp .env.example .env
# Agrega tu GEMINI_API_KEY de Google AI Studio en .env
node server.js
```

Luego abre `public/index.html` en el navegador. El frontend usa el backend cuando está disponible y el motor por reglas cuando no.

### Tests

```bash
node --test
```

Nota: en Node v24.22.1, `node --test tests/` no funciona (trata `tests/` como módulo); el equivalente que funciona es `node --test` (descubrimiento automático) o `node --test tests/*.test.js`.

### Variables de entorno

| Variable | Descripción |
|---|---|
| `GEMINI_API_KEY` | Clave gratuita de [Google AI Studio](https://aistudio.google.com) |
| `GEMINI_MODEL` | Modelo Gemini (default: `gemini-flash-lite-latest`) |
| `PORT` | Puerto del servidor (default: 3000) |

---

## Estructura del proyecto

```
conocimiento-especialista-digital/
├── .kiro/
│   ├── specs/conocimiento-v1/           # requirements, design, tasks
│   ├── steering/                        # product.md, tech.md, structure.md
│   ├── hooks/                           # run-tests.json
│   └── settings/mcp.json               # MCP server conocimiento-catalogue
├── public/
│   ├── index.html                       # Widget Q&A + base de conocimiento + métricas
│   ├── dashboard.html                   # Panel del operador
│   ├── css/                             # Estilos (conocimiento, limpio)
│   ├── js/                              # catalog, catalog-academia, conocimiento, demo-data, chat, dashboard, i18n
│   └── i18n/                            # Diccionarios EN/ES
├── server/
│   ├── server.js                        # Express + Gemini (10 endpoints)
│   └── mcp-conocimiento.js              # MCP server (stdio)
├── tests/                               # 12 archivos, node --test
│   ├── catalogos.test.js
│   ├── recuperacion.test.js
│   ├── respuesta.test.js
│   ├── documentos.test.js
│   ├── metricas.test.js
│   ├── faq.test.js
│   ├── i18n.test.js
│   ├── demo-data.test.js
│   ├── chat.test.js
│   ├── dashboard.test.js
│   ├── server.test.js
│   └── mcp.test.js
├── VIDEO-GUION.md                       # Guion del vídeo demo (<3 min)
├── LICENSE
└── README.md
```

---

## QA manual (local, 7 dic 2026)

Verificado en vivo en el servidor local antes de empaquetar:

- `GET /api/health` → `{"status":"ok","gemini":false}` (sin clave, por diseño).
- `GET /index.html` → 200; `GET /dashboard.html` → 200.
- `POST /api/pregunta` con `rules=true` → 200, respuesta con cita (horario, `doc-horarios` p. 1).
- `POST /api/pregunta` sin `rules` → 503 sin clave Gemini (verificado).
- `POST /api/pregunta` con pregunta fuera de la base (implante) → 200, respuesta honesta «No está en nuestra base de conocimiento», sin llamar a Gemini.
- `GET /api/metricas` → 10 preguntas, 8 con fuente, 2 sin respuesta, cobertura 80%.
- Con backend caído: el widget usa el motor por reglas local (mismo resultado, `via: rules`).
- Revisión visual móvil/escritorio: **pendiente del despliegue del Supervisor** (Pages en vivo).

---

## Precio

**No hay precio en este bundle.** La propuesta de referencia (US$990 setup + US$197/mes) es una PROPUESTA SIN APROBAR: aparece solo como propuesta sin aprobar en comentarios/docs, nunca en los datos del catálogo ni en la demo visible; David decide. Un test verifica que no aparece en los datos de los dos catálogos. Los precios que aparecen (US$249 setup / US$99 mensual en el catálogo) son precios de demo de la plantilla, no precios reales ni esa propuesta.

## Despliegue

- **Nunca push desde la VM compartida:** bundle → scp al Asus → verificar hooks → push desde el Asus. El despliegue lo hace el Supervisor.
- **Clave Gemini:** se recupera en AI Studio al desplegar y se pone directo en el env de Render. Nunca se escribe su valor en el repo, el tablero ni el chat.
