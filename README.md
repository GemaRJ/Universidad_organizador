# Organizador Universitario con IA

Aplicación web conectada a **inteligencia artificial** (API de Gemini) que he montado para llevar al día las asignaturas de la carrera, las fechas de entregas/exámenes y convertir transcripciones largas de clase o fotos de la pizarra en resúmenes claros, puntos clave de examen, tests de repaso y eventos listos para el calendario.

🔗 **Demo en directo:** [https://uni-ue.vercel.app/](https://uni-ue.vercel.app/)

Está construida con **React**, **CSS** y una función serverless en **Vercel** conectada a la API de Gemini (`gemini-3.5-flash-lite`).

---

## ¿Qué hace exactamente?

### 1. Calendario y entregas
- Registro manual de entregas, prácticas, exámenes o hitos por asignatura y cuatrimestre.
- Cronograma ordenado por fecha para ir tachando lo que ya está hecho.
- **Calendario anual** interactivo para ver de un vistazo qué toca cada día y añadir o borrar eventos directamente.

### 2. Apuntes, transcripciones y análisis con IA
- Puedes pegar el texto de clase, subir archivos de transcripción (`.txt`, `.vtt`, `.md`, `.srt`) o adjuntar hasta **4 imágenes** de apuntes o pizarras (se comprimen automáticamente antes de enviarse).
- Al darle a **Analizar con IA**, genera:
  - **Resumen completo** y fiel a lo que se ha explicado en clase.
  - **Puntos clave de examen en rojo:** lo que el profesor marca como importante o evaluable se resalta en rojo y se agrupa aparte en una *Nota rápida para el examen*.
  - **Conceptos clave** del tema.
  - **Test de repaso** interactivo (5-6 preguntas) con corrección y explicación al momento.
  - **Fechas detectadas** en la grabación con un botón para mandarlas directo al calendario.
- Opción de **Limpiar formulario** sin perder lo ya guardado, y botones para **Copiar resumen** o **Descargar `.md`**.
- Todo se guarda en `localStorage` organizado por asignatura, con filtros por tipo (IA o apuntes manuales) y orden cronológico.

### 3. Asistente de estudio (`ChatEstudio`)
- Chat flotante para preguntar dudas sobre tus apuntes, resúmenes o qué entregas tienes más cerca.
- Puedes elegir una **asignatura** o un **resumen concreto** en el desplegable para centrar la pregunta.
- Al cerrar el chat, la conversación se borra automáticamente para empezar limpio la siguiente vez.

---

## Estructura principal

- `src/App.jsx` — Lógica principal, formularios, vista de resúmenes, marcas de examen y exportación.
- `src/componentes/CalendarioAnual.jsx` — Calendario anual con gestión de eventos.
- `src/componentes/ChatEstudio.jsx` — Asistente de estudio con filtros y reseteo al cerrar.
- `src/utilidades/almacenamiento.js` — Persistencia en `localStorage` y colores por asignatura.
- `api/procesar-clase.js` — Endpoint en Vercel que llama a Gemini de forma segura usando la variable de entorno.

---

## Cómo probarlo en local

1. Clona el repositorio:
   ```bash
   git clone [https://github.com/GemaRJ/TU-REPOSITORIO.git](https://github.com/GemaRJ/TU-REPOSITORIO.git)
   cd TU-REPOSITORIO
