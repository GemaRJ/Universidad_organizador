const MODELO_GEMINI = "gemini-3.5-flash-lite";

function extraerJsonDeTexto(texto) {
  if (!texto || typeof texto !== "string") return null;

  // Intenta parsear directo o extraer un bloque {...}
  const limpio = texto
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();
  try {
    return JSON.parse(limpio);
  } catch {
    const inicio = limpio.indexOf("{");
    const fin = limpio.lastIndexOf("}");
    if (inicio !== -1 && fin !== -1 && fin > inicio) {
      try {
        return JSON.parse(limpio.slice(inicio, fin + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function normalizarResultado(data, { asignatura, tituloTema, textoOriginal }) {
  const preguntasRaw = Array.isArray(data?.testPreguntas)
    ? data.testPreguntas
    : Array.isArray(data?.preguntas)
      ? data.preguntas
      : [];

  const testPreguntas = preguntasRaw
    .map((item, idx) => {
      const opciones = Array.isArray(item?.opciones)
        ? item.opciones.map((op) => String(op).trim()).filter(Boolean)
        : [];
      const pregunta = String(item?.pregunta || "").trim();
      if (!pregunta) return null;

      return {
        id: item?.id || `preg-${idx + 1}`,
        pregunta,
        opciones: opciones.length >= 2 ? opciones : ["Verdadero", "Falso"],
        indiceCorrecta:
          typeof item?.indiceCorrecta === "number" &&
          item.indiceCorrecta >= 0 &&
          item.indiceCorrecta < (opciones.length || 2)
            ? item.indiceCorrecta
            : 0,
        explicacion: String(item?.explicacion || "").trim(),
      };
    })
    .filter(Boolean);

  const fechasRaw = Array.isArray(data?.fechasDetectadas)
    ? data.fechasDetectadas
    : [];
  const fechasDetectadas = fechasRaw
    .map((f, idx) => {
      const fechaStr = String(f?.fecha || "").slice(0, 10);
      const titulo = String(f?.titulo || "").trim();
      if (!titulo) return null;
      return {
        id: `fecha-${Date.now()}-${idx}`,
        fecha: /^\d{4}-\d{2}-\d{2}$/.test(fechaStr) ? fechaStr : "",
        tipo: ["Entrega", "Examen", "Práctica", "Nota"].includes(f?.tipo)
          ? f.tipo
          : "Entrega",
        titulo,
        nota: String(f?.nota || "").trim(),
      };
    })
    .filter(Boolean);

  const conceptosClave = Array.isArray(data?.conceptosClave)
    ? data.conceptosClave.map((c) => String(c).trim()).filter(Boolean)
    : [];

  return {
    titulo:
      String(data?.titulo || tituloTema || "").trim() ||
      `Apunte de ${asignatura || "General"}`,
    resumen:
      String(data?.resumen || "").trim() || textoOriginal.slice(0, 500).trim(),
    conceptosClave,
    testPreguntas,
    fechasDetectadas,
  };
}

export default async function handler(req, res) {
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

  const {
    asignatura = "General",
    tituloTema = "",
    fechaClase = "",
    texto = "",
  } = req.body || {};

  const textoLimpio = String(texto || "").trim();
  if (!textoLimpio) {
    return res.status(400).json({
      error:
        "Pega o carga la transcripción o apunte de la clase antes de analizar.",
    });
  }

  // Recorte defensivo por si pegan una transcripción larguísima
  const textoRecortado = textoLimpio.slice(0, 45000);

  const prompt = [
    "Eres un asistente académico para un estudiante de Grado en Ingeniería Informática.",
    "Analiza la transcripción o apunte de clase ignorando marcas de tiempo, nombres de hablantes y muletillas.",
    "Devuelve ÚNICAMENTE un objeto JSON válido (sin markdown ni texto extra) con esta estructura exacta:",
    JSON.stringify(
      {
        titulo: "Título breve y claro del tema tratado",
        resumen: "Resumen claro, estructurado y fiel a la clase (en español)",
        conceptosClave: [
          "Concepto 1: explicación breve",
          "Concepto 2: explicación breve",
        ],
        testPreguntas: [
          {
            pregunta: "Pregunta tipo test basada en la clase",
            opciones: ["Opción A", "Opción B", "Opción C", "Opción D"],
            indiceCorrecta: 0,
            explicacion: "Por qué es correcta en una frase",
          },
        ],
        fechasDetectadas: [
          {
            fecha: "YYYY-MM-DD si se menciona fecha concreta o vacía si no hay",
            tipo: "Entrega",
            titulo: "Nombre de la entrega, examen o práctica mencionada",
            nota: "Detalle breve si aplica",
          },
        ],
      },
      null,
      2,
    ),
    `Asignatura: ${asignatura}`,
    tituloTema ? `Título orientativo: ${tituloTema}` : "",
    fechaClase ? `Fecha de referencia de la clase: ${fechaClase}` : "",
    "Genera entre 3 y 5 preguntas de test útiles para repasar.",
    "Transcripción / Apunte:",
    textoRecortado,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO_GEMINI}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const respuestaGemini = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: "application/json",
        },
      }),
    });

    const datosGemini = await respuestaGemini.json();

    if (!respuestaGemini.ok) {
      return res.status(respuestaGemini.status).json({
        error:
          datosGemini?.error?.message || "Error al consultar la API de Gemini.",
      });
    }

    const textoRespuesta =
      datosGemini?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("") || "";

    const parseado = extraerJsonDeTexto(textoRespuesta);
    if (!parseado) {
      return res.status(502).json({
        error:
          "La IA devolvió una respuesta que no se pudo estructurar como JSON.",
      });
    }

    const resultado = normalizarResultado(parseado, {
      asignatura,
      tituloTema,
      textoOriginal: textoRecortado,
    });

    return res.status(200).json(resultado);
  } catch (err) {
    return res.status(500).json({
      error: err?.message || "Error interno al procesar la clase.",
    });
  }
}
