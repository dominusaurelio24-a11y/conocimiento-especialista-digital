# Requirements — Especialista de Conocimiento (DOM-18)

Fuente de verdad: tarea DOM-07 del tablero (programa Especialistas DOMINUS, estándar de demo) + tarea DOM-18. La matriz 04 (04-MATRIZ_ESPECIALISTAS_DIGITALES.md) NO es accesible desde el entorno de construcción y el documento mejorado de Agente 10 (tarea DOCS-ESPECIALISTAS-20261207, aún pendiente) NO está entregado: la definición de funciones se construyó desde DOM-07 + DOM-18 + la disciplina de recuperación documentada. Si la matriz 04 o el documento de Agente 10 contradicen algo, ellos gobiernan.

## 1. Q&A con fuentes: recuperar evidencia ANTES de redactar

**1.1** El sistema responde las preguntas repetidas de los clientes de un negocio usando SOLO su propia base de conocimiento.
**1.2** Disciplina de recuperación (patrón Aprendiz): primero se recupera la evidencia (documento → sección → página); después se redacta la respuesta desde esa evidencia. Nunca al revés.
**1.3** Cada respuesta lleva su cita exacta: documento → sección → página/ubicación, visible en la UI, con botón «Ver fuente» que muestra el texto fuente exacto.

## 2. Honestidad: «no está en la base»

**2.1** Si la pregunta no está en la base, el sistema dice claro «no está en nuestra base de conocimiento» y sugiere el contacto humano. Nunca inventa ni rellena con conocimiento general.
**2.2** No se presentan inferencias como hechos. Si la base dice que una guía no diagnostica, la respuesta repite eso; no diagnostica.
**2.3** Las palabras genéricas del negocio («dental», «clínica», «academia») no cuentan como evidencia: una pregunta sobre un tema ausente no debe «coincidir» con una sección solo por mencionar el tipo de negocio.

## 3. Recuperación

**3.1** Índice construido desde los textos reales de la base: tokens normalizados (minúsculas, sin acentos, sin stopwords ES/EN).
**3.2** Puntuación por sección: el título de la sección y las palabras clave pesan más que el cuerpo; bonus por frase exacta; bonus de precio cuando la pregunta es de precio y el título de la sección es de precios.
**3.3** Umbral de evidencia (MIN_SCORE = 4): por debajo, no hay respuesta, solo el «no está en la base» honesto. La recuperación y la respuesta acuerdan qué cuenta como evidencia.

## 4. Ingesta y gestión de la base (operador)

**4.1** Alta, edición y baja de documentos, con metadatos de procedencia conservados: fuente, fecha de actualización y autor.
**4.2** Validación: un documento necesita id, título bilingüe y al menos una sección con texto; sin eso no entra en la base. La base nunca guarda una cáscara vacía que parezca una respuesta.
**4.3** Un documento añadido responde de inmediato; uno eliminado deja de responder de inmediato.

## 5. Panel del operador

**5.1** Documentos de la base (título, secciones, fuente, última actualización).
**5.2** Preguntas frecuentes (top de preguntas, por número de veces).
**5.3** Métricas: preguntas totales, respondidas con fuente, sin respuesta, cobertura (%), documentos y secciones.
**5.4** Preguntas sin respuesta: la lista de huecos que el operador debe cubrir añadiendo documentos.

## 6. Modo demo

**6.1** Preguntas de ejemplo (FAQ) en la demo, en EN y ES.
**6.2** La demo incluye preguntas que NO están en la base para mostrar el camino honesto (implantes, cepillos eléctricos a la venta).
**6.3** Segundo negocio como dato puro: el mismo motor atiende una academia de idiomas ficticia cambiando solo el archivo del catálogo.

## 7. Bilingüe y demo

**7.1** Interfaz bilingüe EN/ES completa.
**7.2** Catálogo como dato puro: el mismo sistema trabaja para un segundo negocio ficticio cambiando solo los datos (clínica dental → academia de idiomas).
**7.3** Todos los negocios y datos de la demo son ficticios y etiquetados como demo.

## 8. Backend con IA real

**8.1** Node/Express + Gemini vía `GEMINI_API_KEY` en env; 503 en `/api/pregunta` sin clave (como Aura/DOM-15).
**8.2** Gemini solo reformula la evidencia recuperada, sin cambiar ningún hecho ni número; si no hay evidencia, no se llama a Gemini: la respuesta honesta no necesita IA.
**8.3** Sin clave Gemini en el repo (ni valor real ni falso); `.env.example` solo con el nombre de la variable.
**8.4** El motor por reglas/recuperación es el respaldo si el backend cae o no hay clave: la demo nunca se rompe.

## 9. Tests y vídeo

**9.1** Tests automatizados con `node --test`, objetivo ≥100, todos en verde (este build: 181).
**9.2** Vídeo demo <3 min con guion (ver VIDEO-GUION.md): problema → pregunta → respuesta con fuente → «no está en la base» honesto → panel/métricas → segundo negocio.

## 10. Reglas duras

**10.1** No inventar precios, fechas, URLs ni testimonios. La propuesta US$990 setup + US$197/mes es PROPUESTA SIN APROBAR: aparece solo como propuesta sin aprobar en comentarios/docs, nunca en los datos del catálogo ni en la demo visible; David decide. Un test verifica que no aparece en los datos del catálogo.
**10.2** Sin pagos reales, sin WhatsApp real (canal simulado etiquetado «demo» si aparece), sin contactar clientes reales.
**10.3** No tocar `aura-backend`; no publicar ni anunciar sin aprobación de David.
