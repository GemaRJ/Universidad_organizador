import { Component, useEffect, useMemo, useState } from 'react';
import CalendarioAnual from './componentes/CalendarioAnual';
import ChatEstudio from './componentes/ChatEstudio';
import LoginPantalla from './componentes/LoginPantalla';
import {
  cargarDatos,
  guardarDatos,
  obtenerColorAsignatura
} from './utilidades/almacenamiento';

const CLAVE_SESION = 'organizador_sesion_activa';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="contenedor">
          <section className="bloque">
            <h2>Error al cargar la vista</h2>
            <p style={{ color: '#9e3b2b' }}>
              {this.state.error?.message || 'Error inesperado al renderizar.'}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
            >
              Reintentar
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

function extraerPuntosExamen(texto = '') {
  const cadena = String(texto || '');
  const matches = [...cadena.matchAll(/\[EXAMEN\]([\s\S]*?)\[\/EXAMEN\]/gi)];
  return matches
    .map((m) => String(m[1] || '').trim())
    .filter(Boolean);
}

function renderizarTextoConMarcasExamen(texto = '') {
  const cadena = String(texto || '');
  const partes = cadena.split(/(\[EXAMEN\][\s\S]*?\[\/EXAMEN\])/gi);

  return partes.map((parte, idx) => {
    const match = parte.match(/^\[EXAMEN\]([\s\S]*?)\[\/EXAMEN\]$/i);
    if (match) {
      return (
        <span
          key={`ex-${idx}`}
          style={{
            color: '#b91c1c',
            fontWeight: '600'
          }}
        >
          {match[1]}
        </span>
      );
    }
    return <span key={`txt-${idx}`}>{parte}</span>;
  });
}

function renderizarNotaRapidaExamen(resumenTexto = '') {
  const puntos = extraerPuntosExamen(resumenTexto);
  if (puntos.length === 0) return null;

  return (
    <div
      style={{
        marginTop: '10px',
        padding: '10px 12px',
        borderRadius: '8px',
        border: '1px solid #fecaca',
        borderLeft: '4px solid #b91c1c',
        backgroundColor: '#fef2f2',
        fontSize: '0.84rem',
        color: '#7f1d1d'
      }}
    >
      <strong style={{ display: 'block', marginBottom: '4px', color: '#991b1b' }}>
        Nota rápida para el examen
      </strong>
      <ul
        style={{
          margin: 0,
          paddingLeft: '18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}
      >
        {puntos.map((punto, i) => (
          <li key={`nota-ex-${i}`}>
            Profesor dice que es importante de cara al examen: {punto}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function App() {
  const [usuarioActivo, setUsuarioActivo] = useState(() => {
    try {
      return sessionStorage.getItem(CLAVE_SESION) || '';
    } catch {
      return '';
    }
  });

  const [estado, setEstado] = useState(() =>
    usuarioActivo ? cargarDatos(usuarioActivo) : cargarDatos('invitado')
  );

  // Estado para crear, editar y borrar asignaturas libremente
  const [nombreNuevaAsignatura, setNombreNuevaAsignatura] = useState('');
  const [cuatrimestreNuevaAsignatura, setCuatrimestreNuevaAsignatura] =
    useState('1.º Cuatrimestre');
  const [asignaturaEditandoOriginal, setAsignaturaEditandoOriginal] = useState('');
  const [nombreEditadoAsignatura, setNombreEditadoAsignatura] = useState('');
  const [cuatrimestreEditadoAsignatura, setCuatrimestreEditadoAsignatura] =
    useState('1.º Cuatrimestre');
  const [avisoAsignatura, setAvisoAsignatura] = useState('');

  // Estado para registro manual de entregas / exámenes / hitos
  const [asignaturaEntrega, setAsignaturaEntrega] = useState(
    estado.asignaturas[0]?.nombre || 'General'
  );
  const [tipoEntrega, setTipoEntrega] = useState('Entrega');
  const [tituloEntrega, setTituloEntrega] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [notaEntrega, setNotaEntrega] = useState('');

  // Estado para registro / análisis de apuntes, transcripciones o imágenes
  const [asignaturaNota, setAsignaturaNota] = useState(
    estado.asignaturas[0]?.nombre || 'General'
  );
  const [tituloNota, setTituloNota] = useState('');
  const [fechaNota, setFechaNota] = useState('');
  const [contenidoNota, setContenidoNota] = useState('');
  const [imagenesNota, setImagenesNota] = useState([]);

  // Estado del analizador con IA (/api/procesar-clase)
  const [analizandoIA, setAnalizandoIA] = useState(false);
  const [errorIA, setErrorIA] = useState('');
  const [analisisActivo, setAnalisisActivo] = useState(null);
  const [respuestasTest, setRespuestasTest] = useState({});
  const [fechasAnadidasIds, setFechasAnadidasIds] = useState({});
  const [resumenExpandidoId, setResumenExpandidoId] = useState(null);
  const [filtroAsignaturaResumen, setFiltroAsignaturaResumen] = useState('Todas');
  const [filtroTipoResumen, setFiltroTipoResumen] = useState('todos');
  const [ordenCronologico, setOrdenCronologico] = useState('desc');
  const [copiadoId, setCopiadoId] = useState(null);

  useEffect(() => {
    if (!usuarioActivo) return;
    guardarDatos(usuarioActivo, estado);
  }, [usuarioActivo, estado]);

  function manejarLogin(nombreUsuario) {
    const limpio = String(nombreUsuario || 'invitado').trim() || 'invitado';
    try {
      sessionStorage.setItem(CLAVE_SESION, limpio);
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
    const datosUsuario = cargarDatos(limpio);
    setEstado(datosUsuario);
    setAsignaturaEntrega(datosUsuario.asignaturas?.[0]?.nombre || 'General');
    setAsignaturaNota(datosUsuario.asignaturas?.[0]?.nombre || 'General');
    setFiltroAsignaturaResumen('Todas');
    setAsignaturaEditandoOriginal('');
    setAvisoAsignatura('');
    setAnalisisActivo(null);
    setResumenExpandidoId(null);
    setRespuestasTest({});
    setFechasAnadidasIds({});
    setErrorIA('');
    setUsuarioActivo(limpio);

    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  }

  function cerrarSesion() {
    try {
      sessionStorage.removeItem(CLAVE_SESION);
    } catch {
      // Ignorar
    }
    setUsuarioActivo('');
    setAsignaturaEditandoOriginal('');
    setAvisoAsignatura('');
    setAnalisisActivo(null);
    setResumenExpandidoId(null);
    setErrorIA('');
  }

  function agregarAsignatura(e) {
    e.preventDefault();
    setAvisoAsignatura('');
    const nombreLimpio = nombreNuevaAsignatura.trim();
    if (!nombreLimpio) return;

    const yaExiste = estado.asignaturas.some(
      (a) => a.nombre.toLowerCase() === nombreLimpio.toLowerCase()
    );
    if (yaExiste) {
      setAvisoAsignatura('Ya tienes una asignatura con ese nombre.');
      return;
    }

    const nueva = {
      nombre: nombreLimpio,
      cuatrimestre: cuatrimestreNuevaAsignatura || 'General'
    };

    setEstado((prev) => ({
      ...prev,
      asignaturas: [...prev.asignaturas, nueva]
    }));
    setAsignaturaEntrega(nombreLimpio);
    setAsignaturaNota(nombreLimpio);
    setNombreNuevaAsignatura('');
  }

  function empezarEdicionAsignatura(asig) {
    setAvisoAsignatura('');
    setAsignaturaEditandoOriginal(asig.nombre);
    setNombreEditadoAsignatura(asig.nombre);
    setCuatrimestreEditadoAsignatura(asig.cuatrimestre || '1.º Cuatrimestre');
  }

  function cancelarEdicionAsignatura() {
    setAsignaturaEditandoOriginal('');
    setNombreEditadoAsignatura('');
    setCuatrimestreEditadoAsignatura('1.º Cuatrimestre');
    setAvisoAsignatura('');
  }

  function guardarEdicionAsignatura(e) {
    e.preventDefault();
    setAvisoAsignatura('');
    const nuevoNombre = nombreEditadoAsignatura.trim();
    if (!nuevoNombre || !asignaturaEditandoOriginal) return;

    const duplicada = estado.asignaturas.some(
      (a) =>
        a.nombre.toLowerCase() === nuevoNombre.toLowerCase() &&
        a.nombre.toLowerCase() !== asignaturaEditandoOriginal.toLowerCase()
    );
    if (duplicada) {
      setAvisoAsignatura('Ya existe otra asignatura con ese nombre.');
      return;
    }

    const anterior = asignaturaEditandoOriginal;

    setEstado((prev) => ({
      ...prev,
      asignaturas: prev.asignaturas.map((a) =>
        a.nombre === anterior
          ? { nombre: nuevoNombre, cuatrimestre: cuatrimestreEditadoAsignatura }
          : a
      ),
      entregas: prev.entregas.map((item) =>
        item.asignatura === anterior ? { ...item, asignatura: nuevoNombre } : item
      ),
      resumenes: prev.resumenes.map((res) =>
        res.asignatura === anterior ? { ...res, asignatura: nuevoNombre } : res
      )
    }));

    if (asignaturaEntrega === anterior) setAsignaturaEntrega(nuevoNombre);
    if (asignaturaNota === anterior) setAsignaturaNota(nuevoNombre);
    if (filtroAsignaturaResumen === anterior) setFiltroAsignaturaResumen(nuevoNombre);

    cancelarEdicionAsignatura();
  }

  function eliminarAsignatura(nombreAsig) {
    setEstado((prev) => {
      const restantes = prev.asignaturas.filter((a) => a.nombre !== nombreAsig);
      const fallback = restantes[0]?.nombre || 'General';
      if (asignaturaEntrega === nombreAsig) setAsignaturaEntrega(fallback);
      if (asignaturaNota === nombreAsig) setAsignaturaNota(fallback);
      if (filtroAsignaturaResumen === nombreAsig) setFiltroAsignaturaResumen('Todas');
      return {
        ...prev,
        asignaturas: restantes
      };
    });
    if (asignaturaEditandoOriginal === nombreAsig) {
      cancelarEdicionAsignatura();
    }
  }

  function normalizarFechaISO(valor = '') {
    const limpio = String(valor || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(limpio)) return limpio;
    const matchISO = limpio.match(/(\d{4}-\d{2}-\d{2})/);
    if (matchISO) return matchISO[1];
    return limpio.slice(0, 10);
  }

  function crearEntrega({ asignatura, tipo, titulo, fecha, nota }) {
    const fechaLimpia = normalizarFechaISO(fecha);
    if (!String(titulo || '').trim() || !fechaLimpia) return;

    const nueva = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      asignatura: asignatura || 'General',
      tipo: tipo || 'Entrega',
      titulo: String(titulo).trim(),
      fecha: fechaLimpia,
      nota: String(nota || '').trim(),
      completada: false
    };

    setEstado((prev) => ({
      ...prev,
      entregas: [...prev.entregas, nueva]
    }));
  }

  function limpiarFormularioNota() {
    setTituloNota('');
    setFechaNota('');
    setContenidoNota('');
    setImagenesNota([]);
    setErrorIA('');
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
    const tieneContenido = contenidoNota.trim() || imagenesNota.length > 0;
    if (!tituloNota.trim() || !tieneContenido) return;

    const textoGuardado =
      contenidoNota.trim() ||
      `Apunte con ${imagenesNota.length} imagen(es) adjunta(s): ${imagenesNota
        .map((i) => i.nombre)
        .join(', ')}`;

    const nuevaNota = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      asignatura: asignaturaNota || 'General',
      titulo: tituloNota.trim(),
      fechaClase: fechaNota,
      resumen: textoGuardado,
      conceptosClave: [],
      testPreguntas: [],
      origen: 'manual',
      creadoEn: Date.now()
    };

    setEstado((prev) => ({
      ...prev,
      resumenes: [nuevaNota, ...prev.resumenes]
    }));

    limpiarFormularioNota();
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

  function comprimirImagenEnCanvas(file, maxAncho = 1280, calidad = 0.8) {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxAncho) {
            height = Math.round((height * maxAncho) / width);
            width = maxAncho;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const mimeSalida = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const dataUrl = canvas.toDataURL(mimeSalida, calidad);
          const base64 = dataUrl.split(',')[1] || '';
          resolve({
            nombre: file.name,
            mimeType: mimeSalida,
            data: base64,
            preview: dataUrl
          });
        };
        img.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
        img.src = lector.result;
      };
      lector.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
      lector.readAsDataURL(file);
    });
  }

  async function manejarCargaImagenes(e) {
    const archivos = Array.from(e.target.files || []);
    if (archivos.length === 0) return;

    try {
      const procesadas = await Promise.all(
        archivos.slice(0, 4).map((f) => comprimirImagenEnCanvas(f))
      );
      setImagenesNota((prev) => [...prev, ...procesadas].slice(0, 4));
      setErrorIA('');
    } catch (err) {
      setErrorIA(err?.message || 'Error al procesar las imágenes.');
    } finally {
      e.target.value = '';
    }
  }

  function quitarImagen(indice) {
    setImagenesNota((prev) => prev.filter((_, idx) => idx !== indice));
  }

  async function analizarConIA() {
    setErrorIA('');
    if (!contenidoNota.trim() && imagenesNota.length === 0) {
      setErrorIA(
        'Pega una transcripción o apunte, carga un archivo de texto o sube al menos una imagen antes de analizar.'
      );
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
          texto: contenidoNota.trim(),
          imagenes: imagenesNota.map(({ mimeType, data }) => ({ mimeType, data }))
        })
      });

      const textoCrudo = await respuesta.text();
      let datos = null;

      if (textoCrudo && textoCrudo.trim()) {
        try {
          datos = JSON.parse(textoCrudo);
        } catch {
          throw new Error(
            `El servidor devolvió una respuesta no válida (HTTP ${respuesta.status}).`
          );
        }
      } else {
        throw new Error(
          `El servidor devolvió una respuesta vacía (HTTP ${respuesta.status}). Prueba de nuevo en unos segundos.`
        );
      }

      if (!respuesta.ok) {
        throw new Error(
          datos?.error || `Error al analizar la clase con IA (HTTP ${respuesta.status}).`
        );
      }

      const nuevoResumen = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        asignatura: asignaturaNota || 'General',
        titulo:
          datos.titulo || tituloNota.trim() || `Clase de ${asignaturaNota || 'General'}`,
        fechaClase: fechaNota,
        resumen: datos.resumen || '',
        conceptosClave: Array.isArray(datos.conceptosClave) ? datos.conceptosClave : [],
        testPreguntas: Array.isArray(datos.testPreguntas) ? datos.testPreguntas : [],
        origen: 'ia',
        creadoEn: Date.now()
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
      setResumenExpandidoId(null);
      setRespuestasTest({});
      setFechasAnadidasIds({});
    } catch (err) {
      setErrorIA(err?.message || 'No se pudo completar el análisis con IA.');
    } finally {
      setAnalizandoIA(false);
    }
  }

  function eliminarResumen(id) {
    setEstado((prev) => ({
      ...prev,
      resumenes: prev.resumenes.filter((item) => item.id !== id)
    }));
    if (resumenExpandidoId === id) {
      setResumenExpandidoId(null);
    }
    if (analisisActivo?.id === id) {
      setAnalisisActivo(null);
    }
  }

  function formatearResumenTexto(item) {
    if (!item) return '';
    const puntosExamen = extraerPuntosExamen(item.resumen);
    const resumenLimpio = String(item.resumen || '')
      .replace(/\[EXAMEN\]/gi, '**[EXAMEN] ')
      .replace(/\[\/EXAMEN\]/gi, ' [/EXAMEN]**');

    const lineas = [
      `# ${item.titulo || 'Resumen de clase'}`,
      `Asignatura: ${item.asignatura || 'General'}${
        item.fechaClase ? ` | Fecha: ${item.fechaClase}` : ''
      }`,
      '',
      resumenLimpio
    ];

    if (puntosExamen.length > 0) {
      lineas.push('', '## Nota rápida para el examen');
      for (const p of puntosExamen) {
        lineas.push(`- Profesor dice que es importante de cara al examen: ${p}`);
      }
    }

    if (Array.isArray(item.conceptosClave) && item.conceptosClave.length > 0) {
      lineas.push('', '## Conceptos clave');
      for (const c of item.conceptosClave) {
        lineas.push(`- ${c}`);
      }
    }

    if (Array.isArray(item.testPreguntas) && item.testPreguntas.length > 0) {
      lineas.push('', '## Test de repaso');
      item.testPreguntas.forEach((p, idx) => {
        lineas.push(`${idx + 1}. ${p.pregunta}`);
        (p.opciones || []).forEach((op, iOp) => {
          const letra = String.fromCharCode(65 + iOp);
          lineas.push(`   ${letra}) ${op}`);
        });
        if (p.explicacion) {
          lineas.push(`   Explicación: ${p.explicacion}`);
        }
      });
    }

    return lineas.join('\n');
  }

  async function copiarResumen(item) {
    const texto = formatearResumenTexto(item);
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoId(item.id);
      setTimeout(() => setCopiadoId(null), 2000);
    } catch {
      setErrorIA('No se pudo copiar al portapapeles en este navegador.');
    }
  }

  function descargarResumenMarkdown(item) {
    const texto = formatearResumenTexto(item);
    if (!texto) return;
    const blob = new Blob([texto], { type: 'text/markdown;charset=utf-8' });
    const urlDescarga = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    const baseNombre = (item.titulo || 'resumen-clase')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '_')
      .replace(/^_+|_+$/g, '');
    enlace.href = urlDescarga;
    enlace.download = `${baseNombre || 'resumen-clase'}.md`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(urlDescarga);
  }

  function anadirFechaDetectada(fechaItem, asignaturaOrigen) {
    const fechaFormateada = normalizarFechaISO(fechaItem?.fecha);
    if (!fechaFormateada || !fechaItem?.titulo) return;

    crearEntrega({
      asignatura: asignaturaOrigen || 'General',
      tipo: fechaItem.tipo || 'Entrega',
      titulo: fechaItem.titulo,
      fecha: fechaFormateada,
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

  const resumenesFiltradosYOrdenados = useMemo(() => {
    const filtrados = estado.resumenes.filter((r) => {
      const coincideTipo =
        filtroTipoResumen === 'todos' ||
        (filtroTipoResumen === 'ia' && r.origen === 'ia') ||
        (filtroTipoResumen === 'manual' && r.origen !== 'ia');
      return coincideTipo;
    });

    return [...filtrados].sort((a, b) => {
      const fechaA = a.fechaClase || '';
      const fechaB = b.fechaClase || '';

      if (fechaA && fechaB && fechaA !== fechaB) {
        return ordenCronologico === 'asc'
          ? fechaA.localeCompare(fechaB)
          : fechaB.localeCompare(fechaA);
      }
      if (fechaA && !fechaB) return -1;
      if (!fechaA && fechaB) return 1;

      const creadoA = a.creadoEn || 0;
      const creadoB = b.creadoEn || 0;
      return ordenCronologico === 'asc' ? creadoA - creadoB : creadoB - creadoA;
    });
  }, [estado.resumenes, filtroTipoResumen, ordenCronologico]);

  const resumenesPorAsignatura = useMemo(() => {
    const nombresOrdenados = [
      ...estado.asignaturas.map((a) => a.nombre),
      'General'
    ];

    const grupos = {};
    for (const r of resumenesFiltradosYOrdenados) {
      const asig = r.asignatura || 'General';
      if (!grupos[asig]) grupos[asig] = [];
      grupos[asig].push(r);
    }

    for (const asig of Object.keys(grupos)) {
      if (!nombresOrdenados.includes(asig)) {
        nombresOrdenados.push(asig);
      }
    }

    return nombresOrdenados
      .filter((nombre) => (grupos[nombre]?.length || 0) > 0)
      .filter(
        (nombre) =>
          filtroAsignaturaResumen === 'Todas' || filtroAsignaturaResumen === nombre
      )
      .map((nombre) => {
        const items = grupos[nombre];
        const totalIA = items.filter((x) => x.origen === 'ia').length;
        const totalApuntes = items.length - totalIA;
        return {
          asignatura: nombre,
          items,
          totalIA,
          totalApuntes
        };
      });
  }, [
    estado.asignaturas,
    resumenesFiltradosYOrdenados,
    filtroAsignaturaResumen
  ]);

  function renderizarTest(preguntas = [], prefijoId = 'test') {
    if (!Array.isArray(preguntas) || preguntas.length === 0) return null;

    return (
      <div style={{ marginTop: '12px' }}>
        <h4 style={{ fontSize: '0.92rem', marginBottom: '6px' }}>
          Test de repaso ({preguntas.length} preguntas)
        </h4>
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
                padding: '10px',
                marginTop: '8px',
                backgroundColor: '#faf7f2',
                fontSize: '0.86rem'
              }}
            >
              <p style={{ margin: '0 0 6px' }}>
                <strong>
                  {idx + 1}. {preg.pregunta}
                </strong>
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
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
                        fontWeight: seleccionada ? '600' : '400',
                        fontSize: '0.84rem',
                        padding: '6px 10px'
                      }}
                    >
                      {opcion}
                    </button>
                  );
                })}
              </div>

              {haRespondido && (
                <p style={{ marginTop: '6px', marginBottom: 0 }}>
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

  if (!usuarioActivo) {
    return <LoginPantalla onLoginExitoso={manejarLogin} />;
  }

  return (
    <ErrorBoundary key={usuarioActivo}>
      <main key={usuarioActivo} className="contenedor">
        <header className="bloque cabecera-sesion">
          <div>
            <h1>Organizador Universitario con IA</h1>
            <p>
              Registra entregas, exámenes y apuntes o transcripciones de clase. Analiza con IA para
              obtener resumen, conceptos clave, test de preguntas y fechas para el calendario.
            </p>
          </div>
          <div className="sesion-info">
            <small>
              Sesión: <strong>{usuarioActivo}</strong>
            </small>
            <button
              type="button"
              className="boton-secundario"
              onClick={cerrarSesion}
            >
              Cerrar sesión
            </button>
          </div>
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

          <form onSubmit={agregarAsignatura} className="rejilla" style={{ marginBottom: '14px' }}>
            <input
              type="text"
              placeholder="Nueva asignatura (ej: Cálculo, Derecho, COBOL...)"
              value={nombreNuevaAsignatura}
              onChange={(e) => setNombreNuevaAsignatura(e.target.value)}
              required
            />

            <select
              value={cuatrimestreNuevaAsignatura}
              onChange={(e) => setCuatrimestreNuevaAsignatura(e.target.value)}
            >
              <option value="1.º Cuatrimestre">1.º Cuatrimestre</option>
              <option value="2.º Cuatrimestre">2.º Cuatrimestre</option>
              <option value="Anual / Bloque">Anual / Bloque</option>
              <option value="General">General</option>
            </select>

            <button type="submit">Añadir asignatura</button>
          </form>

          {avisoAsignatura && (
            <p style={{ color: '#9e3b2b', fontSize: '0.84rem', marginTop: 0, marginBottom: '12px' }}>
              <strong>Aviso:</strong> {avisoAsignatura}
            </p>
          )}

          {estado.asignaturas.length === 0 ? (
            <p style={{ fontSize: '0.88rem', color: '#5a5248' }}>
              No tienes asignaturas creadas ahora mismo. Añade las que necesites arriba o usa
              &ldquo;General&rdquo; en entregas y apuntes.
            </p>
          ) : (
            <div className="rejilla">
              {estado.asignaturas.map((asig) => {
                const pendientes = entregasOrdenadas.filter(
                  (item) => item.asignatura === asig.nombre && !item.completada
                );
                const proxima = pendientes[0] || null;
                const colorAsig = obtenerColorAsignatura(asig.nombre);
                const editandoEsta = asignaturaEditandoOriginal === asig.nombre;

                return (
                  <article
                    key={asig.nombre}
                    className="ficha"
                    style={{ borderLeftColor: colorAsig }}
                  >
                    {editandoEsta ? (
                      <form
                        onSubmit={guardarEdicionAsignatura}
                        style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
                      >
                        <input
                          type="text"
                          value={nombreEditadoAsignatura}
                          onChange={(e) => setNombreEditadoAsignatura(e.target.value)}
                          required
                        />
                        <select
                          value={cuatrimestreEditadoAsignatura}
                          onChange={(e) => setCuatrimestreEditadoAsignatura(e.target.value)}
                        >
                          <option value="1.º Cuatrimestre">1.º Cuatrimestre</option>
                          <option value="2.º Cuatrimestre">2.º Cuatrimestre</option>
                          <option value="Anual / Bloque">Anual / Bloque</option>
                          <option value="General">General</option>
                        </select>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button type="submit" style={{ padding: '4px 10px', fontSize: '0.78rem' }}>
                            Guardar
                          </button>
                          <button
                            type="button"
                            className="boton-secundario"
                            onClick={cancelarEdicionAsignatura}
                            style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <small style={{ color: colorAsig }}>{asig.cuatrimestre}</small>
                        <h3 style={{ margin: '4px 0' }}>{asig.nombre}</h3>
                        <p style={{ margin: '0 0 6px' }}>
                          {proxima
                            ? `Próximo: ${proxima.titulo} (${proxima.fecha})`
                            : 'Sin fechas pendientes registradas'}
                        </p>
                        {pendientes.length > 0 && (
                          <small style={{ color: colorAsig, display: 'block', marginBottom: '8px' }}>
                            {pendientes.length} pendiente(s)
                          </small>
                        )}
                        <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                          <button
                            type="button"
                            className="boton-secundario"
                            onClick={() => empezarEdicionAsignatura(asig)}
                            style={{ padding: '3px 9px', fontSize: '0.76rem' }}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => eliminarAsignatura(asig.nombre)}
                            style={{ padding: '3px 9px', fontSize: '0.76rem' }}
                          >
                            Borrar
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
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
              required={!analizandoIA && imagenesNota.length === 0}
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

              <label className="boton-secundario" style={{ cursor: 'pointer' }}>
                Subir imágenes / apuntes (máx. 4)
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={manejarCargaImagenes}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {imagenesNota.length > 0 && (
              <div
                style={{
                  gridColumn: '1 / -1',
                  display: 'flex',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}
              >
                {imagenesNota.map((img, idx) => (
                  <div
                    key={`${img.nombre}-${idx}`}
                    style={{
                      border: '1px solid #d8cfc2',
                      borderRadius: '8px',
                      padding: '4px',
                      backgroundColor: '#fff'
                    }}
                  >
                    <img
                      src={img.preview}
                      alt={img.nombre}
                      style={{
                        width: '96px',
                        height: '72px',
                        objectFit: 'cover',
                        borderRadius: '6px',
                        display: 'block'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => quitarImagen(idx)}
                      style={{
                        marginTop: '4px',
                        width: '100%',
                        padding: '2px 6px',
                        fontSize: '0.74rem'
                      }}
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              rows={5}
              placeholder="Pega aquí la transcripción de Teams, el texto de la grabación o tus notas de clase..."
              value={contenidoNota}
              onChange={(e) => setContenidoNota(e.target.value)}
              required={!analizandoIA && imagenesNota.length === 0}
              style={{ gridColumn: '1 / -1' }}
            />

            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" onClick={analizarConIA} disabled={analizandoIA}>
                {analizandoIA
                  ? 'Analizando con IA...'
                  : 'Analizar con IA (resumen, test y fechas)'}
              </button>

              <button type="submit" className="boton-secundario" disabled={analizandoIA}>
                Guardar apunte manual
              </button>

              <button
                type="button"
                className="boton-secundario"
                onClick={limpiarFormularioNota}
                disabled={analizandoIA}
              >
                Limpiar formulario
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
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid #cfc4b4',
                backgroundColor: '#fcfaf6'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <small style={{ color: obtenerColorAsignatura(analisisActivo.asignatura) }}>
                  Último análisis · {analisisActivo.asignatura}
                  {analisisActivo.fechaClase ? ` · ${analisisActivo.fechaClase}` : ''}
                  {' · '}
                  <span style={{ color: '#b91c1c', fontWeight: '600' }}>
                    En rojo: puntos clave para examen
                  </span>
                </small>
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={() => setAnalisisActivo(null)}
                  style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                >
                  Cerrar vista previa
                </button>
              </div>
              <h3 style={{ marginTop: '4px' }}>{analisisActivo.titulo}</h3>
              <p style={{ fontSize: '0.9rem', whiteSpace: 'pre-line', lineHeight: 1.5 }}>
                {renderizarTextoConMarcasExamen(analisisActivo.resumen)}
              </p>
              {renderizarNotaRapidaExamen(analisisActivo.resumen)}

              {analisisActivo.conceptosClave?.length > 0 && (
                <div style={{ marginTop: '10px' }}>
                  <h4 style={{ fontSize: '0.92rem' }}>Conceptos clave</h4>
                  <ul style={{ fontSize: '0.88rem' }}>
                    {analisisActivo.conceptosClave.map((concepto, i) => (
                      <li key={`conc-${i}`}>{concepto}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analisisActivo.fechasDetectadas?.length > 0 && (
                <div style={{ marginTop: '10px' }}>
                  <h4 style={{ fontSize: '0.92rem' }}>Fechas detectadas en la clase</h4>
                  <ul style={{ fontSize: '0.88rem' }}>
                    {analisisActivo.fechasDetectadas.map((f) => {
                      const yaAnadida = Boolean(fechasAnadidasIds[f.id]);
                      return (
                        <li key={f.id} style={{ marginBottom: '6px' }}>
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
                                padding: '3px 9px',
                                fontSize: '0.78rem'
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
            <div style={{ marginTop: '22px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '12px'
                }}
              >
                <h3 style={{ margin: 0 }}>
                  Guardados y resúmenes por asignatura ({resumenesFiltradosYOrdenados.length})
                </h3>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <select
                    value={filtroAsignaturaResumen}
                    onChange={(e) => setFiltroAsignaturaResumen(e.target.value)}
                    aria-label="Filtrar por asignatura"
                    style={{ fontSize: '0.84rem', padding: '5px 8px' }}
                  >
                    <option value="Todas">Todas las asignaturas</option>
                    {estado.asignaturas.map((a) => (
                      <option key={a.nombre} value={a.nombre}>
                        {a.nombre}
                      </option>
                    ))}
                    <option value="General">General (sin asignatura)</option>
                  </select>

                  <select
                    value={filtroTipoResumen}
                    onChange={(e) => setFiltroTipoResumen(e.target.value)}
                    aria-label="Filtrar por tipo de contenido"
                    style={{ fontSize: '0.84rem', padding: '5px 8px' }}
                  >
                    <option value="todos">Todo (IA y apuntes)</option>
                    <option value="ia">Solo resúmenes y test IA</option>
                    <option value="manual">Solo apuntes / transcripciones</option>
                  </select>

                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={() =>
                      setOrdenCronologico((prev) => (prev === 'desc' ? 'asc' : 'desc'))
                    }
                    style={{ fontSize: '0.82rem', padding: '5px 10px' }}
                  >
                    Orden: {ordenCronologico === 'desc' ? 'Más recientes' : 'Más antiguos'}
                  </button>
                </div>
              </div>

              {resumenesPorAsignatura.length === 0 ? (
                <p style={{ fontSize: '0.86rem', color: '#666' }}>
                  No hay elementos que coincidan con el filtro seleccionado.
                </p>
              ) : (
                resumenesPorAsignatura.map((grupo) => {
                  const colorAsig = obtenerColorAsignatura(grupo.asignatura);
                  return (
                    <div
                      key={grupo.asignatura}
                      style={{
                        marginTop: '14px',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid #e2d8c8',
                        borderLeft: `4px solid ${colorAsig}`,
                        backgroundColor: '#fdfbf7'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '8px'
                        }}
                      >
                        <strong style={{ color: colorAsig, fontSize: '0.95rem' }}>
                          {grupo.asignatura} ({grupo.items.length})
                        </strong>
                        <small style={{ color: '#666' }}>
                          {grupo.totalIA} resumen(es) IA · {grupo.totalApuntes} apunte(s)/transcripción(es)
                        </small>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {grupo.items.map((r) => {
                          const expandido = resumenExpandidoId === r.id;
                          const tieneTest =
                            Array.isArray(r.testPreguntas) && r.testPreguntas.length > 0;
                          const tieneConceptos =
                            Array.isArray(r.conceptosClave) && r.conceptosClave.length > 0;
                          const textoLargo = String(r.resumen || '').length > 150;
                          const mostrarTodo =
                            expandido || (!textoLargo && !tieneTest && !tieneConceptos);

                          return (
                            <div
                              key={r.id}
                              style={{
                                padding: '8px 10px',
                                borderRadius: '6px',
                                border: '1px solid #eae2d5',
                                backgroundColor: '#ffffff',
                                fontSize: '0.84rem',
                                lineHeight: 1.4
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'baseline',
                                  gap: '8px',
                                  flexWrap: 'wrap'
                                }}
                              >
                                <div>
                                  <strong>{r.titulo}</strong>{' '}
                                  <small style={{ color: '#666' }}>
                                    · {r.origen === 'ia' ? 'Resumen IA' : 'Apunte / transcripción'}
                                    {r.fechaClase ? ` · ${r.fechaClase}` : ''}
                                    {tieneTest ? ` · ${r.testPreguntas.length} preg. test` : ''}
                                  </small>
                                </div>

                                <div style={{ display: 'flex', gap: '6px' }}>
                                  {(textoLargo || tieneConceptos || tieneTest) && (
                                    <button
                                      type="button"
                                      className="boton-secundario"
                                      onClick={() =>
                                        setResumenExpandidoId(expandido ? null : r.id)
                                      }
                                      style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                                    >
                                      {expandido ? 'Ocultar' : 'Ver detalle'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => eliminarResumen(r.id)}
                                    style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                                  >
                                    Borrar
                                  </button>
                                </div>
                              </div>

                              <p
                                style={{
                                  margin: '6px 0 0',
                                  fontSize: '0.82rem',
                                  color: '#333',
                                  whiteSpace: mostrarTodo ? 'pre-line' : 'normal',
                                  ...(mostrarTodo
                                    ? { maxHeight: '600px', overflowY: 'auto' }
                                    : {
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden'
                                      })
                                }}
                              >
                                {renderizarTextoConMarcasExamen(r.resumen)}
                              </p>

                              {expandido && (
                                <div style={{ marginTop: '8px' }}>
                                  {renderizarNotaRapidaExamen(r.resumen)}
                                  {tieneConceptos && (
                                    <div style={{ marginTop: '10px' }}>
                                      <strong>Conceptos clave:</strong>
                                      <ul style={{ margin: '4px 0', paddingLeft: '18px' }}>
                                        {r.conceptosClave.map((c, idxC) => (
                                          <li key={`${r.id}-c-${idxC}`}>{c}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {tieneTest &&
                                    renderizarTest(r.testPreguntas, `guardado-${r.id}`)}

                                  <div
                                    style={{
                                      marginTop: '10px',
                                      display: 'flex',
                                      gap: '8px',
                                      flexWrap: 'wrap'
                                    }}
                                  >
                                    <button
                                      type="button"
                                      className="boton-secundario"
                                      onClick={() => copiarResumen(r)}
                                      style={{ padding: '3px 9px', fontSize: '0.76rem' }}
                                    >
                                      {copiadoId === r.id ? 'Copiado' : 'Copiar resumen'}
                                    </button>
                                    <button
                                      type="button"
                                      className="boton-secundario"
                                      onClick={() => descargarResumenMarkdown(r)}
                                      style={{ padding: '3px 9px', fontSize: '0.76rem' }}
                                    >
                                      Descargar .md
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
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

        <footer className="bloque pie-pagina">
          <p>
            Creada y desarrollada por <strong>Gema Rodríguez Jorge</strong> · Desarrolladora Web ·
            Todos los derechos reservados.
          </p>
          <p className="pie-pagina-enlaces">
            <a
              href="https://gema-rj.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Portafolio
            </a>
            <a
              href="https://github.com/GemaRJ/"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/gema-rj"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
          </p>
        </footer>
      </main>
    </ErrorBoundary>
  );
}