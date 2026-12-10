import { useState } from 'react';

export default function ChatEstudio({ asignaturas, entregas, resumenes }) {
  const [abierto, setAbierto] = useState(false);
  const [entrada, setEntrada] = useState('');
  const [mensajes, setMensajes] = useState([
    {
      id: 1,
      autor: 'ia',
      texto: 'Hola. Pregúntame por tus entregas reales, próximas fechas, una asignatura concreta o tus apuntes guardados.'
    }
  ]);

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
        partes.push(`Tienes ${resumenesAsig.length} nota/resumen guardado en esta asignatura.`);
      }

      return partes.join(' ');
    }

    if (q.includes('cuatrimestre') || q.includes('1.º') || q.includes('2.º') || q.includes('primero') || q.includes('segundo')) {
      const primero = asignaturas
        .filter((a) => a.cuatrimestre.startsWith('1'))
        .map((a) => a.nombre)
        .join(', ');
      const segundo = asignaturas
        .filter((a) => a.cuatrimestre.startsWith('2'))
        .map((a) => a.nombre)
        .join(', ');
      return `1.º Cuatrimestre: ${primero}. 2.º Cuatrimestre: ${segundo}.`;
    }

    if (q.includes('apunte') || q.includes('resumen') || q.includes('clase') || q.includes('nota')) {
      if (resumenes.length === 0) {
        return 'Todavía no has registrado ningún apunte o resumen de clase.';
      }
      const ultimos = resumenes
        .slice(0, 3)
        .map((r) => `${r.titulo} (${r.asignatura}, ${r.fechaClase || 'sin fecha'})`)
        .join(' | ');
      return `Tienes ${resumenes.length} registro(s) de clase/notas: ${ultimos}.`;
    }

    const pendientes = entregas
      .filter((e) => !e.completada)
      .sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));

    if (pendientes.length === 0) {
      return 'Ahora mismo no tienes entregas pendientes registradas. Puedes añadirlas en el bloque de registro manual.';
    }

    const proximas = pendientes
      .slice(0, 4)
      .map((e) => `${e.fecha}: ${e.titulo} [${e.asignatura}]`)
      .join(' · ');

    return `Tienes ${pendientes.length} entrega(s) pendiente(s). Las más próximas registradas son: ${proximas}.`;
  }

  function enviarMensaje(e) {
    e.preventDefault();
    const texto = entrada.trim();
    if (!texto) return;

    const mensajeUsuario = { id: Date.now(), autor: 'usuario', texto };
    const respuestaTexto = responderConDatosReales(texto);
    const mensajeIa = { id: Date.now() + 1, autor: 'ia', texto: respuestaTexto };

    setMensajes((prev) => [...prev, mensajeUsuario, mensajeIa]);
    setEntrada('');
  }

  return (
    <>
      <button
        type="button"
        className="chat-boton-flotante"
        onClick={() => setAbierto((v) => !v)}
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
              onClick={() => setAbierto(false)}
            >
              ✕
            </button>
          </div>

          <div className="chat-mensajes">
            {mensajes.map((m) => (
              <div
                key={m.id}
                className={`burbuja ${m.autor === 'usuario' ? 'burbuja-usuario' : 'burbuja-ia'}`}
              >
                {m.texto}
              </div>
            ))}
          </div>

          <form onSubmit={enviarMensaje} className="chat-formulario">
            <input
              type="text"
              placeholder="Ej: ¿Qué tengo de Redes? o próximas entregas"
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
            />
            <button type="submit">Enviar</button>
          </form>
        </aside>
      )}
    </>
  );
}