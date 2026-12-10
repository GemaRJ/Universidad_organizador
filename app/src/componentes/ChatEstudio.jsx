import { useState } from 'react';

const MENSAJE_INICIAL = {
  id: 1,
  autor: 'ia',
  texto:
    'Hola. Pregúntame por tus entregas reales, próximas fechas, una asignatura concreta, tus apuntes o cómo priorizar tu semana.'
};

export default function ChatEstudio({
  asignaturas = [],
  entregas = [],
  resumenes = []
}) {
  const [abierto, setAbierto] = useState(false);
  const [entrada, setEntrada] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensajes, setMensajes] = useState([MENSAJE_INICIAL]);

  function abrirOAlternarChat() {
    if (abierto) {
      cerrarYBorrarChat();
    } else {
      setAbierto(true);
    }
  }

  function cerrarYBorrarChat() {
    setAbierto(false);
    setEntrada('');
    setEnviando(false);
    setMensajes([{ ...MENSAJE_INICIAL, id: Date.now() }]);
  }

  function responderConDatosReales(pregunta) {
    const q = pregunta.toLowerCase();

    const asignaturaMencionada = asignaturas.find((a) =>
      q.includes(a.nombre.toLowerCase())
    );

    if (asignaturaMencionada) {
      const nombreAsig = asignaturaMencionada.nombre;
      const entregasAsig = entregas
        .filter((e) => e.asignatura === nombreAsig && !e.completada)
        .sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));

      const resumenesAsig = resumenes.filter((r) => r.asignatura === nombreAsig);

      const partes = [];
      if (entregasAsig.length > 0) {
        const lista = entregasAsig
          .map((e) => `${e.titulo} (${e.fecha}${e.tipo ? ` - ${e.tipo}` : ''})`)
          .join(', ');
        partes.push(`Entregas pendientes de ${nombreAsig}: ${lista}.`);
      } else {
        partes.push(`No tienes entregas pendientes registradas en ${nombreAsig}.`);
      }

      if (resumenesAsig.length > 0) {
        const titulos = resumenesAsig
          .slice(0, 4)
          .map((r) => `${r.titulo}${r.fechaClase ? ` (${r.fechaClase})` : ''}`)
          .join(', ');
        partes.push(
          `Tienes ${resumenesAsig.length} nota/resumen guardado en esta asignatura: ${titulos}.`
        );
      }

      return partes.join(' ');
    }

    if (
      q.includes('cuatrimestre') ||
      q.includes('1.º') ||
      q.includes('2.º') ||
      q.includes('primero') ||
      q.includes('segundo')
    ) {
      const primero = asignaturas
        .filter((a) => String(a.cuatrimestre).startsWith('1'))
        .map((a) => a.nombre)
        .join(', ');
      const segundo = asignaturas
        .filter((a) => String(a.cuatrimestre).startsWith('2'))
        .map((a) => a.nombre)
        .join(', ');
      return `1.º Cuatrimestre: ${primero}. 2.º Cuatrimestre: ${segundo}.`;
    }

    if (
      q.includes('apunte') ||
      q.includes('resumen') ||
      q.includes('clase') ||
      q.includes('nota')
    ) {
      if (resumenes.length === 0) {
        return 'Todavía no has registrado ningún apunte o resumen de clase.';
      }
      const ultimos = resumenes
        .slice(0, 4)
        .map((r) => `${r.titulo} (${r.asignatura}, ${r.fechaClase || 'sin fecha'})`)
        .join(' | ');
      return `Tienes ${resumenes.length} registro(s) de clase/notas: ${ultimos}.`;
    }

    const pendientes = entregas
      .filter((e) => !e.completada)
      .sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));

    if (pendientes.length === 0) {
      return 'Ahora mismo no tienes entregas pendientes registradas. Puedes añadirlas en el bloque de registro manual o en el calendario.';
    }

    const proximas = pendientes
      .slice(0, 4)
      .map((e) => `${e.fecha}: ${e.titulo} [${e.asignatura}]`)
      .join(' · ');

    return `Tienes ${pendientes.length} entrega(s) pendiente(s). Las más próximas registradas son: ${proximas}.`;
  }

  async function consultarAgenteIA(pregunta) {
    const q = pregunta.toLowerCase();
    const asignaturaMencionada = asignaturas.find((a) =>
      q.includes(a.nombre.toLowerCase())
    );

    const resumenesRelevantes = asignaturaMencionada
      ? resumenes.filter((r) => r.asignatura === asignaturaMencionada.nombre)
      : resumenes;

    const contextoCompleto = [
      `Asignaturas: ${
        asignaturas.map((a) => `${a.nombre} (${a.cuatrimestre})`).join('; ') || 'Ninguna'
      }`,
      `Entregas pendientes: ${
        entregas
          .filter((e) => !e.completada)
          .slice(0, 15)
          .map(
            (e) =>
              `${e.fecha || 'sin fecha'} | ${e.asignatura} | ${e.tipo || 'Entrega'}: ${e.titulo}`
          )
          .join(' ; ') || 'Ninguna'
      }`,
      `Resúmenes y apuntes guardados (completos): ${
        resumenesRelevantes
          .slice(0, 8)
          .map((r) => {
            const conceptos = Array.isArray(r.conceptosClave) && r.conceptosClave.length > 0
              ? ` | Conceptos: ${r.conceptosClave.join(' ; ')}`
              : '';
            return `[${r.asignatura}${r.fechaClase ? ` · ${r.fechaClase}` : ''}] ${r.titulo}: ${
              r.resumen || ''
            }${conceptos}`;
          })
          .join('\n---\n') || 'Ninguno'
      }`
    ].join('\n\n');

    const respuesta = await fetch('/api/procesar-clase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        asignatura: asignaturaMencionada?.nombre || 'General',
        tituloTema: 'Consulta de asistente de estudio',
        texto: [
          'Responde como asistente de estudio claro, útil y bien estructurado en español basándote en los resúmenes, apuntes, asignaturas y entregas del usuario.',
          'Si el usuario pregunta por el contenido de un resumen o clase, responde con precisión usando los detalles del resumen guardado y explica con claridad. Si pide priorizar o preguntar por su agenda, usa las fechas y asignaturas reales sin inventar datos.',
          'Contexto actual:',
          contextoCompleto,
          'Pregunta del usuario:',
          pregunta
        ].join('\n\n')
      })
    });

    const datos = await respuesta.json();
    if (!respuesta.ok || !datos?.resumen) {
      throw new Error(datos?.error || 'No se pudo obtener respuesta de la IA.');
    }

    return datos.resumen;
  }

  async function enviarMensaje(e) {
    e.preventDefault();
    const texto = entrada.trim();
    if (!texto || enviando) return;

    const mensajeUsuario = { id: Date.now(), autor: 'usuario', texto };
    setMensajes((prev) => [...prev, mensajeUsuario]);
    setEntrada('');
    setEnviando(true);

    const respuestaLocal = responderConDatosReales(texto);

    try {
      const respuestaIA = await consultarAgenteIA(texto);
      setMensajes((prev) => [
        ...prev,
        { id: Date.now() + 1, autor: 'ia', texto: respuestaIA }
      ]);
    } catch {
      setMensajes((prev) => [
        ...prev,
        { id: Date.now() + 1, autor: 'ia', texto: respuestaLocal }
      ]);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="chat-boton-flotante"
        onClick={abrirOAlternarChat}
      >
        {abierto ? 'Cerrar chat' : 'Asistente'}
      </button>

      {abierto && (
        <aside className="chat-ventana" aria-label="Asistente con tus datos reales">
          <div className="chat-cabecera">
            <strong>Asistente de Estudio</strong>
            <button
              type="button"
              className="chat-cerrar"
              onClick={cerrarYBorrarChat}
              title="Cerrar y borrar conversación"
            >
              ✕
            </button>
          </div>

          <div className="chat-mensajes">
            {mensajes.map((m) => (
              <div
                key={m.id}
                className={`burbuja ${
                  m.autor === 'usuario' ? 'burbuja-usuario' : 'burbuja-ia'
                }`}
                style={{ whiteSpace: 'pre-line' }}
              >
                {m.texto}
              </div>
            ))}
            {enviando && (
              <div className="burbuja burbuja-ia">Consultando tu agenda y apuntes...</div>
            )}
          </div>

          <form onSubmit={enviarMensaje} className="chat-formulario">
            <input
              type="text"
              placeholder="Ej: ¿Qué tengo de Redes? o duda sobre un resumen..."
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              disabled={enviando}
            />
            <button type="submit" disabled={enviando}>
              {enviando ? '...' : 'Enviar'}
            </button>
          </form>
        </aside>
      )}
    </>
  );
}