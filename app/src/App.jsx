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
    estado.asignaturas[0]?.nombre || ''
  );
  const [tipoEntrega, setTipoEntrega] = useState('Entrega');
  const [tituloEntrega, setTituloEntrega] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [notaEntrega, setNotaEntrega] = useState('');

  // Estado para registro manual de apuntes / resumen de clase
  const [asignaturaNota, setAsignaturaNota] = useState(
    estado.asignaturas[0]?.nombre || ''
  );
  const [tituloNota, setTituloNota] = useState('');
  const [fechaNota, setFechaNota] = useState('');
  const [contenidoNota, setContenidoNota] = useState('');

  useEffect(() => {
    guardarDatos(estado);
  }, [estado]);

  function registrarEntregaManual(e) {
    e.preventDefault();
    if (!tituloEntrega.trim() || !fechaEntrega) return;

    const nueva = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      asignatura: asignaturaEntrega,
      tipo: tipoEntrega,
      titulo: tituloEntrega.trim(),
      fecha: fechaEntrega,
      nota: notaEntrega.trim(),
      completada: false
    };

    setEstado((prev) => ({
      ...prev,
      entregas: [...prev.entregas, nueva]
    }));

    setTituloEntrega('');
    setFechaEntrega('');
    setNotaEntrega('');
  }

  function registrarNotaManual(e) {
    e.preventDefault();
    if (!tituloNota.trim() || !contenidoNota.trim()) return;

    const nuevaNota = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      asignatura: asignaturaNota,
      titulo: tituloNota.trim(),
      fechaClase: fechaNota,
      resumen: contenidoNota.trim()
    };

    setEstado((prev) => ({
      ...prev,
      resumenes: [nuevaNota, ...prev.resumenes]
    }));

    setTituloNota('');
    setFechaNota('');
    setContenidoNota('');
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

  return (
    <main className="contenedor">
      <header className="bloque">
        <h1>Organizador Universitario</h1>
        <p>
          Registra manualmente tus entregas, exámenes y apuntes reales. Todo queda guardado y
          disponible para el calendario y el asistente.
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
        <h2>4. Registrar apuntes o resumen de clase</h2>
        <form onSubmit={registrarNotaManual} className="rejilla">
          <select value={asignaturaNota} onChange={(e) => setAsignaturaNota(e.target.value)}>
            {estado.asignaturas.map((a) => (
              <option key={a.nombre} value={a.nombre}>
                {a.nombre}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Tema o título de la clase"
            value={tituloNota}
            onChange={(e) => setTituloNota(e.target.value)}
            required
          />

          <input
            type="date"
            value={fechaNota}
            onChange={(e) => setFechaNota(e.target.value)}
          />

          <textarea
            rows={3}
            placeholder="Escribe tus ideas clave o resumen real de clase..."
            value={contenidoNota}
            onChange={(e) => setContenidoNota(e.target.value)}
            required
            style={{ gridColumn: '1 / -1' }}
          />

          <button type="submit">Guardar apunte</button>
        </form>

        {estado.resumenes.length > 0 && (
          <ul style={{ marginTop: '16px' }}>
            {estado.resumenes.map((r) => (
              <li key={r.id}>
                <strong>{r.titulo}</strong> ({r.asignatura}
                {r.fechaClase ? ` · ${r.fechaClase}` : ''}): {r.resumen}
              </li>
            ))}
          </ul>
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