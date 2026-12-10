import { useEffect, useMemo, useState } from 'react';
import CalendarioAnual from './componentes/CalendarioAnual';
import ChatEstudio from './componentes/ChatEstudio';
import {
  cargarDatos,
  guardarDatos,
  obtenerColorAsignatura
} from './utilidades/almacenamiento';

export default function App() {
  const [estado, setEstado] = useState(() => cargarDatos());

  // Estado para registro manual de entregas / exámenes / hitos
  const [asignaturaEntrega, setAsignaturaEntrega] = useState(
    estado.asignaturas[0]?.nombre || 'General'
  );
  const [tipoEntrega, setTipoEntrega] = useState('Entrega');
  const [tituloEntrega, setTituloEntrega] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [notaEntrega, setNotaEntrega] = useState('');

  // Estado para registro / análisis de apuntes o transcripciones de clase
  const [asignaturaNota, setAsignaturaNota] = useState(
    estado.asignaturas[0]?.nombre || 'General'
  );
  const [tituloNota, setTituloNota] = useState('');
  const [fechaNota, setFechaNota] = useState('');
  const [contenidoNota, setContenidoNota] = useState('');

  // Estado del analizador con IA (/api/procesar-clase)
  const [analizandoIA, setAnalizandoIA] = useState(false);
  const [errorIA, setErrorIA] = useState('');
  const [analisisActivo, setAnalisisActivo] = useState(null);
  const [respuestasTest, setRespuestasTest] = useState({});
  const [fechasAnadidasIds, setFechasAnadidasIds] = useState({});
  const [resumenExpandidoId, setResumenExpandidoId] = useState(null);

  useEffect(() => {
    guardarDatos(estado);
  }, [estado]);

  function crearEntrega({ asignatura, tipo, titulo, fecha, nota }) {
    if (!String(titulo || '').trim() || !fecha) return;

    const nueva = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      asignatura: asignatura || 'General',
      tipo: tipo || 'Entrega',
      titulo: String(titulo).trim(),
      fecha: String(fecha).slice(0, 10),
      nota: String(nota || '').trim(),
      completada: false
    };

    setEstado((prev) => ({
      ...prev,
      entregas: [...prev.entregas, nueva]
    }));
  }

  function registrarEntregaManual(e) {
    e.preventDefault();
    if (!tituloEntrega.trim() || !fechaEntrega) return;

    crearEntrega({
      asignatura: asignaturaEntrega,
      tipo: tipoEntrega,
      titulo: tituloEntrega,
      fecha: fechaEntrega,
      nota: notaEntrega
    });

    setTituloEntrega('');
    setFechaEntrega('');
    setNotaEntrega('');
  }

  function registrarNotaManual(e) {
    e.preventDefault();
    if (!tituloNota.trim() || !contenidoNota.trim()) return;

    const nuevaNota = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      asignatura: asignaturaNota || 'General',
      titulo: tituloNota.trim(),
      fechaClase: fechaNota,
      resumen: contenidoNota.trim(),
      conceptosClave: [],
      testPreguntas: []
    };

    setEstado((prev) => ({
      ...prev,
      resumenes: [nuevaNota, ...prev.resumenes]
    }));

    setTituloNota('');
    setFechaNota('');
    setContenidoNota('');
  }

  async function manejarCargaArchivo(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    try {
      const textoArchivo = await archivo.text();
      setContenidoNota(textoArchivo);
      if (!tituloNota.trim()) {
        const nombreSinExtension = archivo.name.replace(/\.[^/.]+$/, '');
        setTituloNota(nombreSinExtension);
      }
      setErrorIA('');
    } catch {
      setErrorIA('No se pudo leer el archivo seleccionado.');
    } finally {
      e.target.value = '';
    }
  }

  async function analizarConIA() {
    setErrorIA('');
    if (!contenidoNota.trim()) {
      setErrorIA('Pega una transcripción o apunte, o carga un archivo de texto antes de analizar.');
      return;
    }

    setAnalizandoIA(true);
    try {
      const respuesta = await fetch('/api/procesar-clase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          asignatura: asignaturaNota || 'General',
          tituloTema: tituloNota.trim(),
          fechaClase: fechaNota,
          texto: contenidoNota.trim()
        })
      });

      const datos = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(datos?.error || 'Error al analizar la clase con IA.');
      }

      const nuevoResumen = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        asignatura: asignaturaNota || 'General',
        titulo: datos.titulo || tituloNota.trim() || `Clase de ${asignaturaNota || 'General'}`,
        fechaClase: fechaNota,
        resumen: datos.resumen || '',
        conceptosClave: Array.isArray(datos.conceptosClave) ? datos.conceptosClave : [],
        testPreguntas: Array.isArray(datos.testPreguntas) ? datos.testPreguntas : []
      };

      const resultadoCompleto = {
        ...nuevoResumen,
        fechasDetectadas: Array.isArray(datos.fechasDetectadas)
          ? datos.fechasDetectadas
          : []
      };

      setEstado((prev) => ({
        ...prev,
        resumenes: [nuevoResumen, ...prev.resumenes]
      }));

      setAnalisisActivo(resultadoCompleto);
      setResumenExpandidoId(nuevoResumen.id);
      setRespuestasTest({});
      setFechasAnadidasIds({});
    } catch (err) {
      setErrorIA(err?.message || 'No se pudo completar el análisis con IA.');
    } finally {
      setAnalizandoIA(false);
    }
  }

  function anadirFechaDetectada(fechaItem, asignaturaOrigen) {
    if (!fechaItem?.fecha || !fechaItem?.titulo) return;

    crearEntrega({
      asignatura: asignaturaOrigen || 'General',
      tipo: fechaItem.tipo || 'Entrega',
      titulo: fechaItem.titulo,
      fecha: fechaItem.fecha,
      nota: fechaItem.nota || 'Detectada desde transcripción con IA'
    });

    setFechasAnadidasIds((prev) => ({
      ...prev,
      [fechaItem.id]: true
    }));
  }

  function seleccionarOpcionTest(clavePregunta, indiceOpcion) {
    setRespuestasTest((prev) => ({
      ...prev,
      [clavePregunta]: indiceOpcion
    }));
  }

  function alternarCompletada(id) {
    setEstado((prev) => ({
      ...prev,
      entregas: prev.entregas.map((item) =>
        item.id === id ? { ...item, completada: !item.completada } : item
      )
    }));
  }

  function eliminarEntrega(id) {
    setEstado((prev) => ({
      ...prev,
      entregas: prev.entregas.filter((item) => item.id !== id)
    }));
  }

  const entregasOrdenadas = useMemo(() => {
    return [...estado.entregas].sort((a, b) =>
      (a.fecha || '').localeCompare(b.fecha || '')
    );
  }, [estado.entregas]);

  function renderizarTest(preguntas = [], prefijoId = 'test') {
    if (!Array.isArray(preguntas) || preguntas.length === 0) return null;

    return (
      <div style={{ marginTop: '14px' }}>
        <h4>Test de repaso ({preguntas.length} preguntas)</h4>
        {preguntas.map((preg, idx) => {
          const clave = `${prefijoId}-${preg.id || idx}`;
          const elegida = respuestasTest[clave];
          const haRespondido = typeof elegida === 'number';
          const esCorrecta = haRespondido && elegida === preg.indiceCorrecta;

          return (
            <div
              key={clave}
              style={{
                border: '1px solid #d8cfc2',
                borderRadius: '8px',
                padding: '12px',
                marginTop: '10px',
                backgroundColor: '#faf7f2'
              }}
            >
              <p style={{ margin: '0 0 8px' }}>
                <strong>
                  {idx + 1}. {preg.pregunta}
                </strong>
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {preg.opciones.map((opcion, idxOp) => {
                  const seleccionada = elegida === idxOp;
                  return (
                    <button
                      key={`${clave}-op-${idxOp}`}
                      type="button"
                      className="boton-secundario"
                      onClick={() => seleccionarOpcionTest(clave, idxOp)}
                      style={{
                        textAlign: 'left',
                        fontWeight: seleccionada ? '600' : '400'
                      }}
                    >
                      {opcion}
                    </button>
                  );
                })}
              </div>

              {haRespondido && (
                <p style={{ marginTop: '8px', marginBottom: 0 }}>
                  <strong>{esCorrecta ? '¡Correcta!' : 'Revisa esta pregunta.'}</strong>{' '}
                  {preg.explicacion}
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <main className="contenedor">
      <header className="bloque">
        <h1>Organizador Universitario</h1>
        <p>
          Registra entregas, exámenes y apuntes o transcripciones de clase. Analiza con IA para
          obtener resumen, conceptos clave, test de preguntas y fechas para el calendario.
        </p>
      </header>

      <section className="bloque">
        <h2>1. Registrar entrega, práctica o examen</h2>
        <form onSubmit={registrarEntregaManual} className="rejilla">
          <select
            value={asignaturaEntrega}
            onChange={(e) => setAsignaturaEntrega(e.target.value)}
          >
            {estado.asignaturas.map((a) => (
              <option key={a.nombre} value={a.nombre}>
                {a.nombre} ({a.cuatrimestre})
              </option>
            ))}
            <option value="General">General (sin asignatura)</option>
          </select>

          <select value={tipoEntrega} onChange={(e) => setTipoEntrega(e.target.value)}>
            <option value="Entrega">Entrega</option>
            <option value="Práctica">Práctica</option>
            <option value="Examen">Examen</option>
            <option value="Defensa / Hito">Defensa / Hito</option>
          </select>

          <input
            type="text"
            placeholder="Título (ej: PEC 1, Laboratorio 2...)"
            value={tituloEntrega}
            onChange={(e) => setTituloEntrega(e.target.value)}
            required
          />

          <input
            type="date"
            value={fechaEntrega}
            onChange={(e) => setFechaEntrega(e.target.value)}
            required
          />

          <input
            type="text"
            placeholder="Nota o requisito (opcional)"
            value={notaEntrega}
            onChange={(e) => setNotaEntrega(e.target.value)}
          />

          <button type="submit">Guardar en calendario</button>
        </form>
      </section>

      <section className="bloque">
        <h2>2. Asignaturas por cuatrimestre</h2>
        <div className="rejilla">
          {estado.asignaturas.map((asig) => {
            const pendientes = entregasOrdenadas.filter(
              (item) => item.asignatura === asig.nombre && !item.completada
            );
            const proxima = pendientes[0] || null;
            const colorAsig = obtenerColorAsignatura(asig.nombre);

            return (
              <article
                key={asig.nombre}
                className="ficha"
                style={{ borderLeftColor: colorAsig }}
              >
                <small style={{ color: colorAsig }}>{asig.cuatrimestre}</small>
                <h3>{asig.nombre}</h3>
                <p>
                  {proxima
                    ? `Próximo: ${proxima.titulo} (${proxima.fecha})`
                    : 'Sin fechas pendientes registradas'}
                </p>
                {pendientes.length > 0 && (
                  <small style={{ color: colorAsig }}>
                    {pendientes.length} pendiente(s)
                  </small>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="bloque">
        <h2>3. Cronograma de fechas registradas</h2>
        {entregasOrdenadas.length === 0 ? (
          <p>
            Todavía no has registrado fechas. Usa el formulario de arriba o haz clic en un día del
            calendario.
          </p>
        ) : (
          <ul>
            {entregasOrdenadas.map((item) => (
              <li key={item.id}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(item.completada)}
                    onChange={() => alternarCompletada(item.id)}
                  />
                  <span style={{ textDecoration: item.completada ? 'line-through' : 'none' }}>
                    <strong>{item.fecha}</strong> — [{item.tipo || 'Entrega'}] {item.asignatura}:{' '}
                    <strong>{item.titulo}</strong>
                    {item.nota ? ` (${item.nota})` : ''}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => eliminarEntrega(item.id)}
                  style={{ marginLeft: '10px', padding: '4px 10px', fontSize: '0.8rem' }}
                >
                  Borrar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bloque">
        <h2>4. Apuntes, transcripciones y análisis con IA</h2>
        <form onSubmit={registrarNotaManual} className="rejilla">
          <select value={asignaturaNota} onChange={(e) => setAsignaturaNota(e.target.value)}>
            {estado.asignaturas.map((a) => (
              <option key={a.nombre} value={a.nombre}>
                {a.nombre}
              </option>
            ))}
            <option value="General">General (sin asignatura)</option>
          </select>

          <input
            type="text"
            placeholder="Tema o título de la clase (opcional si analiza IA)"
            value={tituloNota}
            onChange={(e) => setTituloNota(e.target.value)}
            required={!analizandoIA}
          />

          <input
            type="date"
            value={fechaNota}
            onChange={(e) => setFechaNota(e.target.value)}
          />

          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <label className="boton-secundario" style={{ cursor: 'pointer' }}>
              Cargar transcripción (.txt / .vtt / .md)
              <input
                type="file"
                accept=".txt,.vtt,.md,.srt"
                onChange={manejarCargaArchivo}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <textarea
            rows={5}
            placeholder="Pega aquí la transcripción de Teams, el texto de la grabación o tus notas de clase..."
            value={contenidoNota}
            onChange={(e) => setContenidoNota(e.target.value)}
            required={!analizandoIA}
            style={{ gridColumn: '1 / -1' }}
          />

          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={analizarConIA}
              disabled={analizandoIA}
            >
              {analizandoIA ? 'Analizando con IA...' : 'Analizar con IA (resumen, test y fechas)'}
            </button>

            <button type="submit" className="boton-secundario" disabled={analizandoIA}>
              Guardar apunte manual
            </button>
          </div>
        </form>

        {errorIA && (
          <p style={{ color: '#9e3b2b', marginTop: '12px' }}>
            <strong>Aviso:</strong> {errorIA}
          </p>
        )}

        {analisisActivo && (
          <div
            style={{
              marginTop: '18px',
              padding: '16px',
              borderRadius: '10px',
              border: '1px solid #cfc4b4',
              backgroundColor: '#fcfaf6'
            }}
          >
            <small style={{ color: obtenerColorAsignatura(analisisActivo.asignatura) }}>
              {analisisActivo.asignatura}
              {analisisActivo.fechaClase ? ` · ${analisisActivo.fechaClase}` : ''}
            </small>
            <h3 style={{ marginTop: '4px' }}>{analisisActivo.titulo}</h3>
            <p>{analisisActivo.resumen}</p>

            {analisisActivo.conceptosClave?.length > 0 && (
              <div style={{ marginTop: '12px' }}>
                <h4>Conceptos clave</h4>
                <ul>
                  {analisisActivo.conceptosClave.map((concepto, i) => (
                    <li key={`conc-${i}`}>{concepto}</li>
                  ))}
                </ul>
              </div>
            )}

            {analisisActivo.fechasDetectadas?.length > 0 && (
              <div style={{ marginTop: '12px' }}>
                <h4>Fechas detectadas en la clase</h4>
                <ul>
                  {analisisActivo.fechasDetectadas.map((f) => {
                    const yaAnadida = Boolean(fechasAnadidasIds[f.id]);
                    return (
                      <li key={f.id} style={{ marginBottom: '8px' }}>
                        <strong>{f.fecha || 'Fecha por confirmar'}</strong> — [{f.tipo}]{' '}
                        <strong>{f.titulo}</strong>
                        {f.nota ? ` (${f.nota})` : ''}
                        {f.fecha && (
                          <button
                            type="button"
                            disabled={yaAnadida}
                            onClick={() =>
                              anadirFechaDetectada(f, analisisActivo.asignatura)
                            }
                            style={{
                              marginLeft: '10px',
                              padding: '4px 10px',
                              fontSize: '0.8rem'
                            }}
                          >
                            {yaAnadida ? 'Añadida al calendario' : 'Añadir al calendario'}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {renderizarTest(analisisActivo.testPreguntas, `activo-${analisisActivo.id}`)}
          </div>
        )}

        {estado.resumenes.length > 0 && (
          <div style={{ marginTop: '20px' }}>
            <h3>Resúmenes y temas guardados ({estado.resumenes.length})</h3>
            <ul style={{ marginTop: '10px' }}>
              {estado.resumenes.map((r) => {
                const expandido = resumenExpandidoId === r.id;
                const tieneTest = Array.isArray(r.testPreguntas) && r.testPreguntas.length > 0;
                const tieneConceptos =
                  Array.isArray(r.conceptosClave) && r.conceptosClave.length > 0;

                return (
                  <li key={r.id} style={{ marginBottom: '12px' }}>
                    <div>
                      <span
                        className="muestra-color-leyenda"
                        style={{
                          backgroundColor: obtenerColorAsignatura(r.asignatura),
                          display: 'inline-block',
                          marginRight: '6px',
                          verticalAlign: 'middle'
                        }}
                      />
                      <strong>{r.titulo}</strong> ({r.asignatura}
                      {r.fechaClase ? ` · ${r.fechaClase}` : ''}): {r.resumen}
                    </div>

                    {(tieneTest || tieneConceptos) && (
                      <button
                        type="button"
                        className="boton-secundario"
                        onClick={() =>
                          setResumenExpandidoId(expandido ? null : r.id)
                        }
                        style={{ marginTop: '6px', padding: '4px 10px', fontSize: '0.8rem' }}
                      >
                        {expandido
                          ? 'Ocultar conceptos y test'
                          : `Ver conceptos y test (${r.testPreguntas?.length || 0})`}
                      </button>
                    )}

                    {expandido && (
                      <div style={{ marginTop: '10px', paddingLeft: '12px' }}>
                        {tieneConceptos && (
                          <div>
                            <strong>Conceptos clave:</strong>
                            <ul>
                              {r.conceptosClave.map((c, idxC) => (
                                <li key={`${r.id}-c-${idxC}`}>{c}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {tieneTest && renderizarTest(r.testPreguntas, `guardado-${r.id}`)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <CalendarioAnual
        asignaturas={estado.asignaturas}
        entregas={estado.entregas}
        resumenes={estado.resumenes}
        onAgregarEntrega={(nueva) =>
          setEstado((prev) => ({ ...prev, entregas: [...prev.entregas, nueva] }))
        }
        onEliminarEntrega={eliminarEntrega}
      />

      <ChatEstudio
        asignaturas={estado.asignaturas}
        entregas={estado.entregas}
        resumenes={estado.resumenes}
      />
    </main>
  );
}