import { useMemo, useState } from 'react';

const MENSAJE_INICIAL = {
  id: 1,
  autor: 'ia',
  texto:
    'Hola. Elige una asignatura o un resumen concreto (opcional) y escríbeme tu duda sobre tus entregas, fechas o apuntes.'
};

export default function ChatEstudio({
  asignaturas = [],
  entregas = [],
  resumenes = []
}) {
  const [abierto, setAbierto] = useState(false);
  const [entrada, setEntrada] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [asignaturaFiltro, setAsignaturaFiltro] = useState('Todas');
  const [resumenIdSeleccionado, setResumenIdSeleccionado] = useState('todos');
  const [mensajes, setMensajes] = useState([MENSAJE_INICIAL]);

  const resumenesDisponibles = useMemo(() => {
    if (asignaturaFiltro === 'Todas') return resumenes;
    return resumenes.filter((r) => r.asignatura === asignaturaFiltro);
  }, [resumenes, asignaturaFiltro]);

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
    setAsignaturaFiltro('Todas');
    setResumenIdSeleccionado('todos');
    setMensajes([{ ...MENSAJE_INICIAL, id: Date.now() }]);
  }

  function manejarCambioAsignatura(e) {
    setAsignaturaFiltro(e.target.value);
    setResumenIdSeleccionado('todos');
  }

  function responderConDatosReales(pregunta) {
    const q = pregunta.toLowerCase();

    if (resumenIdSeleccionado !== 'todos') {
      const resElegido = resumenes.find((r) => r.id === resumenIdSeleccionado);
      if (resElegido) {
        return `Resumen seleccionado (${resElegido.asignatura}): ${resElegido.titulo}. ${String(
          resElegido.resumen || ''
        ).slice(0, 300)}...`;
      }
    }

    const asignaturaMencionada =
      asignaturaFiltro !== 'Todas'
        ? asignaturas.find((a) => a.nombre === asignaturaFiltro)
        : asignaturas.find((a) => q.includes(a.nombre.toLowerCase()));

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

    const asignaturaObjetivo =
      asignaturaFiltro !== 'Todas'
        ? asignaturaFiltro
        : asignaturas.find((a) => q.includes(a.nombre.toLowerCase()))?.nombre || null;

    let resumenesContexto = [];
    if (resumenIdSeleccionado !== 'todos') {
      const elegido = resumenes.find((r) => r.id === resumenIdSeleccionado);
      if (elegido) resumenesContexto = [elegido];
    } else if (asignaturaObjetivo) {
      resumenesContexto = resumenes
        .filter((r) => r.asignatura === asignaturaObjetivo)
        .slice(0, 6);
    } else {
      resumenesContexto = resumenes.slice(0, 6);
    }

    const entregasContexto = entregas
      .filter((e) => !e.completada)
      .filter((e) => !asignaturaObjetivo || e.asignatura === asignaturaObjetivo)
      .slice(0, 15);

    const contextoCompleto = [
      `Asignaturas: ${
        asignaturas.map((a) => `${a.nombre} (${a.cuatrimestre})`).join('; ') || 'Ninguna'
      }`,
      `Filtro activo: ${
        asignaturaObjetivo ? `Asignatura ${asignaturaObjetivo}` : 'Todas las asignaturas'
      }`,
      `Entregas pendientes: ${
        entregasContexto
          .map(
            (e) =>
              `${e.fecha || 'sin fecha'} | ${e.asignatura} | ${e.tipo || 'Entrega'}: ${e.titulo}`
          )
          .join(' ; ') || 'Ninguna'
      }`,
      `Resúmenes y apuntes seleccionados (completos): ${
        resumenesContexto
          .map((r) => {
            const conceptos =
              Array.isArray(r.conceptosClave) && r.conceptosClave.length > 0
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
        asignatura: asignaturaObjetivo || 'General',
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

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              padding: '8px 10px',
              borderBottom: '1px solid #e2d8c8',
              backgroundColor: '#faf7f2'
            }}
          >
            <select
              value={asignaturaFiltro}
              onChange={manejarCambioAsignatura}
              aria-label="Elegir asignatura para el asistente"
              style={{ fontSize: '0.8rem', padding: '4px 6px' }}
              disabled={enviando}
            >
              <option value="Todas">Todas las asignaturas</option>
              {asignaturas.map((a) => (
                <option key={a.nombre} value={a.nombre}>
                  {a.nombre}
                </option>
              ))}
              <option value="General">General</option>
            </select>

            <select
              value={resumenIdSeleccionado}
              onChange={(e) => setResumenIdSeleccionado(e.target.value)}
              aria-label="Elegir resumen guardado como contexto"
              style={{ fontSize: '0.8rem', padding: '4px 6px' }}
              disabled={enviando || resumenesDisponibles.length === 0}
            >
              <option value="todos">
                {resumenesDisponibles.length > 0
                  ? 'Todos los resúmenes (contexto general)'
                  : 'Sin resúmenes en esta asignatura'}
              </option>
              {resumenesDisponibles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.titulo}
                  {r.fechaClase ? ` (${r.fechaClase})` : ''}
                </option>
              ))}
            </select>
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
              placeholder="Escribe tu duda sobre la clase o entregas..."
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