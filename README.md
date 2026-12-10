# Organizador Universitario con IA

Aplicación web conectada a **inteligencia artificial** (API de Gemini) que he montado para llevar al día las asignaturas de la carrera, las fechas de entregas/exámenes y convertir transcripciones largas de clase o fotos de la pizarra en resúmenes claros, puntos clave de examen, tests de repaso y eventos listos para el calendario.

🔗 **Demo en directo:** [https://uni-ue.vercel.app/](https://uni-ue.vercel.app/)

Está construida con **React**, **CSS** y una función serverless en **Vercel** conectada a la API de Gemini (`gemini-3.5-flash-lite`) para procesar apuntes, transcripciones e imágenes y responder consultas de estudio.

---

## ¿Qué hace exactamente?

### 0. Acceso por cuenta, modo invitado y privacidad (`LoginPantalla`)
- Inicio de sesión y registro de cuenta local en el navegador (con validación mediante hash SHA-256 en `localStorage`), además de acceso rápido como **invitado (demo)** para probar o enseñar la aplicación.
- Aislamiento de datos por sesión para que cada usuario o invitado trabaje con sus propios datos separados.
- Aviso en la cabecera del login sobre **protección de datos y uso de IA**: almacenamiento local en el navegador, procesamiento del contenido enviado al usar la IA, consumo de cuota en nivel gratuito (sujeto a límites de uso) y recomendación de no subir datos sensibles o de terceros sin permiso.

### 1. Asignaturas, calendario y entregas
- **Gestión libre de asignaturas:** añade, edita o borra asignaturas por cuatrimestre o bloque, o trabaja con `General`. Si renombras una asignatura, el cambio se actualiza automáticamente en entregas, resúmenes y filtros.
- Registro manual de entregas, prácticas, exámenes o hitos por asignatura.
- Cronograma ordenado por fecha para ir tachando lo que ya está hecho.
- **Calendario anual** interactivo para ver de un vistazo qué toca cada día y añadir o borrar eventos directamente.

### 2. Apuntes, transcripciones y análisis con IA
- Puedes pegar el texto de clase, subir archivos de transcripción (`.txt`, `.vtt`, `.md`, `.srt`) o adjuntar hasta **4 imágenes** de apuntes o pizarras (se comprimen automáticamente antes de enviarse).
- Conectada a la API de Gemini a través de `/api/procesar-clase`, al darle a **Analizar con IA** genera:
  - **Resumen completo** y fiel a lo que se ha explicado en clase.
  - **Puntos clave de examen en rojo:** lo que el profesor marca como importante o evaluable se resalta en rojo y se agrupa aparte en una *Nota rápida para el examen*.
  - **Conceptos clave** del tema.
  - **Test de repaso** interactivo (5-6 preguntas) con corrección y explicación al momento.
  - **Fechas detectadas** en la grabación con un botón para mandarlas directo al calendario.
- Opción de **Limpiar formulario** sin perder lo ya guardado, y botones para **Copiar resumen** o **Descargar `.md`**.
- Todo se guarda en `localStorage` por usuario y se organiza por asignatura, con filtros por tipo (IA o apuntes manuales) y orden cronológico.

### 3. Asistente de estudio con IA (`ChatEstudio`)
- Chat flotante conectado a IA para preguntar dudas sobre tus apuntes, resúmenes o qué entregas tienes más cerca.
- Puedes elegir una **asignatura** o un **resumen concreto** en el desplegable para centrar la pregunta.
- Al cerrar el chat, la conversación se borra automáticamente para empezar limpio la siguiente vez.

---

## Estabilidad y cambios recientes

- **Carga inmediata al iniciar sesión o entrar como invitado:** sincronización del estado al cambiar de sesión, reinicio del árbol principal con `key={usuarioActivo}` y un `ErrorBoundary` para evitar pantallas en blanco o tener que recargar tras el login.
- **Aviso de privacidad y cuotas en el acceso:** incorporado directamente en la cabecera de `LoginPantalla.jsx` para dejar claro cómo se guardan los datos y cómo funciona el consumo de cuota de la IA.

---

## Estructura principal

- `src/App.jsx` — Lógica principal, gestión de sesión y asignaturas, formularios, vista de resúmenes, marcas de examen, exportación y `ErrorBoundary`.
- `src/componentes/LoginPantalla.jsx` — Pantalla de acceso/registro, modo invitado y aviso de protección de datos y uso de IA.
- `src/componentes/CalendarioAnual.jsx` — Calendario anual con gestión de eventos.
- `src/componentes/ChatEstudio.jsx` — Asistente de estudio conectado a IA con filtros y reseteo al cerrar.
- `src/utilidades/almacenamiento.js` — Persistencia en `localStorage` por usuario y colores por asignatura.
- `api/procesar-clase.js` — Endpoint en Vercel que llama a la API de Gemini de forma segura usando la variable de entorno.

---

## Cómo probarlo en local

1. Clona el repositorio:
   ```bash
   git clone [https://github.com/GemaRJ/TU-REPOSITORIO.git](https://github.com/GemaRJ/TU-REPOSITORIO.git)
   cd TU-REPOSITORIO
