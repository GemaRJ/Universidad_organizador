const MODELO_GEMINI = "gemini-3.5-flash-lite";

function limpiarTextoTranscripcion(texto = "") {
  return String(texto || "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function prepararTextoParaAnalisis(texto = "", maxCaracteres = 45000) {
  const limpio = limpiarTextoTranscripcion(texto);
  if (limpio.length <= maxCaracteres) {
    return { textoUtil: limpio, truncado: false, totalChars: limpio.length };
  }

  // Toma inicio y final para conservar presentación/conceptos y cierre/fechas si es muy largo
  const mitad = Math.floor(maxCaracteres / 2);
  const inicio = limpio.slice(0, mitad);
  const final = limpio.slice(-mitad);
  return {
    textoUtil: `${inicio}\n\n[...FRAGMENTO INTERMEDIO OMITIDO POR LONGITUD...]\n\n${final}`,
    truncado: true,
    totalChars: limpio.length,
  };
}

function extraerJsonSeguro(texto = "") {
  const sinBloques = String(texto || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(sinBloques);
  } catch {
    const inicio = sinBloques.indexOf("{");
    const fin = sinBloques.lastIndexOf("}");
    if (inicio !== -1 && fin !== -1 && fin > inicio) {
      return JSON.parse(sinBloques.slice(inicio, fin + 1));
    }
    throw new Error("La IA no devolvió un JSON válido.");
  }
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido. Usa POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error:
        "Falta configurar GEMINI_API_KEY en las variables de entorno de Vercel.",
    });
  }

  try {
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body || "{}")
        : req.body || {};
    const asignatura = String(body.asignatura || "General").trim();
    const tituloTema = String(body.tituloTema || "").trim();
    const fechaClase = String(body.fechaClase || "").trim();
    const texto = String(body.texto || "").trim();
    const imagenes = Array.isArray(body.imagenes) ? body.imagenes : [];

    if (!texto && imagenes.length === 0) {
      return res.status(400).json({
        error:
          "Escribe un apunte o transcripción, o adjunta al menos una imagen.",
      });
    }

    const { textoUtil, truncado, totalChars } = prepararTextoParaAnalisis(
      texto || "Analiza las imágenes adjuntas de la clase o apunte.",
    );

    const prompt = [
      "Eres un asistente académico en español. Analiza en profundidad toda la transcripción, apunte o imágenes de clase proporcionadas.",
      "No resumas por encima ni omitas bloques temáticos importantes: recoge de forma ordenada y completa todos los puntos, ejemplos, definiciones, reglas, procedimientos y avisos mencionados en la sesión.",
      "Responde ÚNICAMENTE con un objeto JSON válido (sin markdown ni texto fuera del JSON) con esta estructura exacta:",
      "{",
      '  "titulo": "Título claro y completo del tema o sesión",',
      '  "resumen": "Resumen detallado y bien estructurado en español, organizado por apartados o bloques con saltos de línea (\\n\\n) para cubrir todo el contenido relevante de la clase sin dejar fuera temas tratados",',
      '  "conceptosClave": ["Concepto 1: explicación clara y completa", "Concepto 2: explicación clara y completa"],',
      '  "fechasDetectadas": [',
      '    { "id": "f1", "fecha": "YYYY-MM-DD o vacío si no hay fecha exacta", "tipo": "Entrega|Práctica|Examen|Defensa / Hito", "titulo": "Nombre del hito", "nota": "Detalle breve" }',
      "  ],",
      '  "testPreguntas": [',
      "    {",
      '      "id": "p1",',
      '      "pregunta": "Pregunta tipo test clara sobre el contenido de la clase",',
      '      "opciones": ["Opción A", "Opción B", "Opción C", "Opción D"],',
      '      "indiceCorrecta": 0,',
      '      "explicacion": "Explicación clara de por qué es correcta"',
      "    }",
      "  ]",
      "}",
      "Incluye entre 4 y 6 preguntas de test variadas que cubran distintos tramos de la sesión, y extrae todos los conceptos clave necesarios sin recortar.",
      `Asignatura: ${asignatura}`,
      tituloTema ? `Título orientativo: ${tituloTema}` : "",
      fechaClase ? `Fecha de clase: ${fechaClase}` : "",
      truncado
        ? `Nota: Transcripción muy extensa (${totalChars} caracteres); se analiza muestra representativa.`
        : "",
      "Contenido completo de la clase:",
      textoUtil,
    ]
      .filter(Boolean)
      .join("\n\n");

    const partesContenido = [{ text: prompt }];
    for (const img of imagenes.slice(0, 4)) {
      if (img?.mimeType && img?.data) {
        partesContenido.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.data,
          },
        });
      }
    }

    const url =
      "[https://generativelanguage.googleapis.com/v1beta/models/](https://generativelanguage.googleapis.com/v1beta/models/)" +
      MODELO_GEMINI +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    const respuestaGemini = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: partesContenido }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
        },
      }),
    });

    const textoRespuesta = await respuestaGemini.text();
    let datosGemini = null;
    try {
      datosGemini = textoRespuesta ? JSON.parse(textoRespuesta) : null;
    } catch {
      datosGemini = null;
    }

    if (!respuestaGemini.ok) {
      const mensajeApi =
        datosGemini?.error?.message ||
        textoRespuesta ||
        `Error de Gemini (${respuestaGemini.status})`;
      return res.status(respuestaGemini.status).json({ error: mensajeApi });
    }

    const textoGenerado =
      datosGemini?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("\n")
        .trim() || "";

    if (!textoGenerado) {
      return res.status(502).json({
        error: "Gemini devolvió una respuesta vacía. Inténtalo de nuevo.",
      });
    }

    const estructurado = extraerJsonSeguro(textoGenerado);

    return res.status(200).json({
      titulo: estructurado.titulo || tituloTema || `Clase de ${asignatura}`,
      resumen: estructurado.resumen || "",
      conceptosClave: Array.isArray(estructurado.conceptosClave)
        ? estructurado.conceptosClave
        : [],
      fechasDetectadas: Array.isArray(estructurado.fechasDetectadas)
        ? estructurado.fechasDetectadas.map((f, idx) => ({
            id: f?.id || `fecha-${Date.now()}-${idx}`,
            fecha: f?.fecha || "",
            tipo: f?.tipo || "Entrega",
            titulo: f?.titulo || "Hito detectado",
            nota: f?.nota || "",
          }))
        : [],
      testPreguntas: Array.isArray(estructurado.testPreguntas)
        ? estructurado.testPreguntas.map((p, idx) => ({
            id: p?.id || `preg-${Date.now()}-${idx}`,
            pregunta: p?.pregunta || "",
            opciones: Array.isArray(p?.opciones) ? p.opciones : [],
            indiceCorrecta:
              typeof p?.indiceCorrecta === "number" ? p.indiceCorrecta : 0,
            explicacion: p?.explicacion || "",
          }))
        : [],
    });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || "Error interno al procesar la clase.",
    });
  }
}
