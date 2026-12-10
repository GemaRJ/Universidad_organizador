import { useMemo, useState } from 'react';
import { obtenerColorAsignatura } from '../utilidades/almacenamiento';

const NOMBRES_MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

function formatearClaveFecha(anio, mesIndice, dia) {
  const mm = String(mesIndice + 1).padStart(2, '0');
  const dd = String(dia).padStart(2, '0');
  return `${anio}-${mm}-${dd}`;
}

export default function CalendarioAnual({
  asignaturas = [],
  entregas = [],
  resumenes = [],
  onAgregarEntrega,
  onEliminarEntrega
}) {
  // 24 meses: 0..11 = 2026, 12..23 = 2027
  const mesesDisponibles = useMemo(() => {
    const lista = [];
    for (const anio of [2026, 2027]) {
      for (let m = 0; m < 12; m++) {
        lista.push({
          indice: lista.length,
          anio,
          mesIndice: m,
          nombreMes: NOMBRES_MESES[m],
          etiqueta: `${NOMBRES_MESES[m]} ${anio}`
        });
      }
    }
    return lista;
  }, []);

  const indiceHoy = useMemo(() => {
    const hoy = new Date();
    if (hoy.getFullYear() === 2026) return hoy.getMonth();
    if (hoy.getFullYear() === 2027) return 12 + hoy.getMonth();
    return 11;
  }, []);

  const [indiceMesActual, setIndiceMesActual] = useState(indiceHoy);
  const [fechaEditando, setFechaEditando] = useState('');
  const [tituloNotaDia, setTituloNotaDia] = useState('');
  const [asignaturaNotaDia, setAsignaturaNotaDia] = useState(
    asignaturas[0]?.nombre || 'Análisis Matemático'
  );
  const [tipoNotaDia, setTipoNotaDia] = useState('Nota');
  const [detalleNotaDia, setDetalleNotaDia] = useState('');

  const mesActivo = mesesDisponibles[indiceMesActual] || mesesDisponibles[0];

  const elementosPorFecha = useMemo(() => {
    const mapa = new Map();

    const agregar = (fecha, item) => {
      if (!fecha) return;
      const fechaLimpia = String(fecha).slice(0, 10);
      if (!mapa.has(fechaLimpia)) mapa.set(fechaLimpia, []);
      mapa.get(fechaLimpia).push(item);
    };

    entregas.forEach((ent) => {
      agregar(ent.fecha, {
        idReal: ent.id,
        origen: 'entrega',
        titulo: ent.titulo,
        asignatura: ent.asignatura || 'General',
        tipo: ent.tipo || 'Entrega',
        detalle: ent.nota || '',
        color: obtenerColorAsignatura(ent.asignatura || 'General')
      });
    });

    resumenes.forEach((res) => {
      if (res.fechaClase) {
        agregar(res.fechaClase, {
          idReal: res.id,
          origen: 'resumen',
          titulo: res.titulo,
          asignatura: res.asignatura || 'General',
          tipo: 'Apunte',
          detalle: res.resumen || '',
          color: obtenerColorAsignatura(res.asignatura || 'General')
        });
      }
    });

    return mapa;
  }, [entregas, resumenes]);

  const semanasDelMes = useMemo(() => {
    const { anio, mesIndice } = mesActivo;
    const primerDiaSemana = (new Date(anio, mesIndice, 1).getDay() + 6) % 7; // 0 = Lunes
    const totalDias = new Date(anio, mesIndice + 1, 0).getDate();

    const celdas = [];
    for (let i = 0; i < primerDiaSemana; i++) {
      celdas.push({ vacia: true, clave: `vacio-prev-${i}` });
    }

    for (let dia = 1; dia <= totalDias; dia++) {
      const clave = formatearClaveFecha(anio, mesIndice, dia);
      celdas.push({
        vacia: false,
        dia,
        clave,
        items: elementosPorFecha.get(clave) || []
      });
    }

    while (celdas.length % 7 !== 0) {
      celdas.push({ vacia: true, clave: `vacio-post-${celdas.length}` });
    }

    const semanas = [];
    for (let i = 0; i < celdas.length; i += 7) {
      semanas.push(celdas.slice(i, i + 7));
    }
    return semanas;
  }, [mesActivo, elementosPorFecha]);

  function abrirEditorDia(claveFecha) {
    setFechaEditando(claveFecha);
    setTituloNotaDia('');
    setDetalleNotaDia('');
    setTipoNotaDia('Nota');
  }

  function guardarNotaEnDia(e) {
    e.preventDefault();
    if (!fechaEditando || !tituloNotaDia.trim()) return;

    if (typeof onAgregarEntrega === 'function') {
      onAgregarEntrega({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        asignatura: asignaturaNotaDia || 'General',
        tipo: tipoNotaDia,
        titulo: tituloNotaDia.trim(),
        fecha: fechaEditando,
        nota: detalleNotaDia.trim(),
        completada: false
      });
    }

    setTituloNotaDia('');
    setDetalleNotaDia('');
  }

  const notasDeLaFechaEditada = fechaEditando
    ? elementosPorFecha.get(fechaEditando) || []
    : [];

  return (
    <section className="bloque">
      <div className="calendario-mes-cabecera">
        <div>
          <h2>Calendario mensual editable: {mesActivo.etiqueta}</h2>
          <p>
            Cambia de mes con las flechas o elige cualquiera en el desplegable. Haz clic en
            cualquier día para añadir o ver notas.
          </p>
        </div>

        <div className="calendario-navegacion">
          <button
            type="button"
            className="boton-secundario"
            disabled={indiceMesActual <= 0}
            onClick={() => setIndiceMesActual((i) => Math.max(0, i - 1))}
          >
            ← Mes anterior
          </button>

          <select
            aria-label="Seleccionar mes"
            value={indiceMesActual}
            onChange={(e) => setIndiceMesActual(Number(e.target.value))}
          >
            {mesesDisponibles.map((m) => (
              <option key={m.etiqueta} value={m.indice}>
                {m.etiqueta}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="boton-secundario"
            disabled={indiceMesActual >= mesesDisponibles.length - 1}
            onClick={() =>
              setIndiceMesActual((i) => Math.min(mesesDisponibles.length - 1, i + 1))
            }
          >
            Mes siguiente →
          </button>
        </div>
      </div>

      <div className="leyenda-asignaturas" aria-label="Leyenda de colores por asignatura">
        {asignaturas.map((asig) => (
          <span key={asig.nombre} className="item-leyenda">
            <span
              className="muestra-color-leyenda"
              style={{ backgroundColor: obtenerColorAsignatura(asig.nombre) }}
            />
            <span>{asig.nombre}</span>
          </span>
        ))}
        <span className="item-leyenda">
          <span
            className="muestra-color-leyenda"
            style={{ backgroundColor: obtenerColorAsignatura('General') }}
          />
          <span>General (sin asignatura)</span>
        </span>
      </div>

      <div className="cuadricula-mes-completa">
        <div className="fila-dias-semana-mes">
          {DIAS_SEMANA.map((nombreDia) => (
            <div key={nombreDia} className="cabecera-dia-mes">
              {nombreDia}
            </div>
          ))}
        </div>

        {semanasDelMes.map((semana, idxSemana) => (
          <div key={idxSemana} className="fila-semana-mes">
            {semana.map((celda) => {
              if (celda.vacia) {
                return <div key={celda.clave} className="celda-mes-vacia" />;
              }

              const tieneNotas = celda.items.length > 0;
              const estaSeleccionada = fechaEditando === celda.clave;

              return (
                <button
                  key={celda.clave}
                  type="button"
                  onClick={() => abrirEditorDia(celda.clave)}
                  className={[
                    'celda-mes-dia',
                    tieneNotas ? 'celda-mes-con-notas' : '',
                    estaSeleccionada ? 'celda-mes-seleccionada' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className="cabecera-numero-dia">
                    <span className="numero-dia-grande">{celda.dia}</span>
                    {tieneNotas && (
                      <span className="contador-notas-dia">{celda.items.length}</span>
                    )}
                  </div>

                  <div className="lista-notas-celda-mes">
                    {celda.items.map((nota, idxNota) => (
                      <span
                        key={`${nota.idReal}-${idxNota}`}
                        className="etiqueta-nota-mes"
                        style={{ backgroundColor: nota.color }}
                        title={`${nota.asignatura}: ${nota.titulo}`}
                      >
                        {nota.titulo}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {fechaEditando && (
        <div className="editor-dia-panel">
          <div className="editor-dia-cabecera">
            <h3>Notas y entregas del día {fechaEditando}</h3>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => setFechaEditando('')}
            >
              Cerrar
            </button>
          </div>

          <form onSubmit={guardarNotaEnDia} className="rejilla">
            <select
              value={asignaturaNotaDia}
              onChange={(e) => setAsignaturaNotaDia(e.target.value)}
            >
              <option value="General">General (sin asignatura)</option>
              {asignaturas.map((a) => (
                <option key={a.nombre} value={a.nombre}>
                  {a.nombre}
                </option>
              ))}
            </select>

            <select value={tipoNotaDia} onChange={(e) => setTipoNotaDia(e.target.value)}>
              <option value="Nota">Nota</option>
              <option value="Entrega">Entrega</option>
              <option value="Examen">Examen</option>
              <option value="Práctica">Práctica</option>
            </select>

            <input
              type="text"
              placeholder="Ej: Entregar tarea de Redes"
              value={tituloNotaDia}
              onChange={(e) => setTituloNotaDia(e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Detalle adicional (opcional)"
              value={detalleNotaDia}
              onChange={(e) => setDetalleNotaDia(e.target.value)}
            />

            <button type="submit">Guardar en el día {fechaEditando}</button>
          </form>

          <div className="notas-registradas-dia">
            <h4>Registrado en {fechaEditando} ({notasDeLaFechaEditada.length})</h4>
            {notasDeLaFechaEditada.length === 0 ? (
              <p>Aún no hay nada registrado en este día.</p>
            ) : (
              <ul>
                {notasDeLaFechaEditada.map((item, i) => (
                  <li key={`${item.idReal}-${i}`}>
                    <span
                      className="muestra-color-leyenda"
                      style={{
                        backgroundColor: item.color,
                        display: 'inline-block',
                        marginRight: '6px',
                        verticalAlign: 'middle'
                      }}
                    />
                    <strong>[{item.tipo}]</strong> <strong>{item.titulo}</strong> —{' '}
                    <span>{item.asignatura}</span>
                    {item.detalle && <p style={{ marginTop: '4px' }}>{item.detalle}</p>}
                    {item.origen === 'entrega' && typeof onEliminarEntrega === 'function' && (
                      <button
                        type="button"
                        onClick={() => onEliminarEntrega(item.idReal)}
                        style={{ marginTop: '6px', padding: '4px 10px', fontSize: '0.8rem' }}
                      >
                        Eliminar
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}