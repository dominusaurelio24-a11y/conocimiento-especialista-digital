# Tech — Decisiones de arquitectura (DOM-18)

## Stack

| Capa | Tecnología | Razón |
|---|---|---|
| Frontend | HTML + CSS + JS vanilla | Sin framework, sin build step — corre en GitHub Pages con cero instalación |
| Backend | Node.js + Express | Solo para proteger la API key de Gemini; sin ORM, sin base de datos |
| IA en vivo | Gemini free tier (Google AI Studio) | Gratuito, no requiere tarjeta, disponible desde Colombia |
| Datos | In-memory + localStorage | Demo; no requiere base de datos |
| Deploy frontend | GitHub Pages | Gratis, URL pública inmediata |
| Deploy backend | Render free tier | Gratis, suficiente para el demo |

## Reglas que no cambian

1. **Sin framework de JS** (no React, no Vue, no Svelte). El revisor debe poder abrir `index.html` y ver el widget Q&A funcionar.
2. **Sin build step**. No hay webpack, vite ni compiladores. Los archivos `.js` y `.css` se sirven directamente.
3. **La API key de Gemini nunca toca el browser ni el repositorio.** Vive en `process.env.GEMINI_API_KEY` en el backend (Render). En desarrollo local, en un archivo `.env` que está en `.gitignore`. La recupera el Supervisor en AI Studio al desplegar; nunca se escribe su valor en el tablero, el chat ni el repo.
4. **Recuperar antes de redactar.** El path principal usa Gemini solo para reformular la evidencia ya recuperada por el motor. Sin evidencia no se llama a Gemini: la respuesta honesta («no está en la base») no necesita IA. El motor por reglas es el fallback si el backend está caído (la respuesta por reglas siempre está disponible).
5. **Un solo catálogo de datos.** `catalog.js` es el único archivo que cambia para servir un segundo negocio. El motor, el widget y el panel no cambian.
6. **Nunca push desde la VM compartida.** Bundle → scp al Asus → verificar hooks → push desde el Asus. El despliegue lo hace el Supervisor.
7. **Kiro sin créditos: el build lo hace el agente directamente, no Kiro.** El patrón `.kiro` (specs, steering, hooks, MCP) se mantiene como estándar de demo de DOMINUS, probado por Aura.
8. **DOM-18 no es un chat de visitante genérico.** Es Q&A con fuentes visibles: cada respuesta muestra su cita y su botón «Ver fuente».
9. **Nunca inventar datos.** Toda respuesta se cita desde un documento de la base; toda métrica se calcula con el motor desde el registro de preguntas; lo que falta es un hueco («no está en la base»), no un dato.

## Estructura de archivos relevante para tech

```
public/
  index.html          ← widget Q&A (sin scripts de build)
  dashboard.html      ← panel del operador
  css/
    main.css          ← variables CSS para el sistema visual (conocimiento, limpio)
  js/
    catalog.js        ← datos del negocio 1 (el único archivo que cambia por negocio)
    catalog-academia.js ← datos del negocio 2 (mismo shape)
    conocimiento.js   ← motor de recuperación y Q&A (puro, sin DOM)
    demo-data.js      ← datos semilla ficticios
    chat.js           ← widget Q&A (render + cableado DOM)
    dashboard.js      ← panel del operador (render + cableado DOM)
    i18n.js           ← diccionario EN/ES + toggle
server/
  server.js           ← Express: /api/health, /api/catalog, /api/documentos, /api/buscar, /api/pregunta, /api/faq, /api/preguntas, /api/metricas
  mcp-conocimiento.js ← MCP server stdio (list_documents, list_metrics, answer_question)
  package.json
  .env.example        ← GEMINI_API_KEY=your_key_here
tests/                ← 12 archivos, node --test
```

## Convenciones de código

- Vanilla JS: funciones nombradas, sin clases innecesarias, sin `this` si se puede evitar.
- CSS: variables en `:root`, BEM para nombres de clases.
- Sin comentarios obvios. Comentar solo decisiones no evidentes.
- Accesibilidad básica: contraste WCAG AA, `alt` en imágenes, `aria-label` en botones de icono.
- Tests: `node:test` + `node:assert/strict`, sin framework externo. Se corren con `node --test` (descubrimiento automático; en Node 24 de este entorno, `node --test tests/` falla tratando `tests/` como módulo, por eso el hook y el README usan `node --test`).
