const CLAVE_ALMACENAMIENTO = "universidad_organizador_datos_v2";

export const COLORES_POR_ASIGNATURA = {
  "Análisis Matemático": "#B56E4A",
  "Bases de la Informática": "#6A7F64",
  "Fundamentos de Redes": "#4E6E81",
  "Estructura de Computadores": "#8B6848",
  "Fundamentos de Física para Ingeniería": "#7A5C8A",
  "Proyecto de Ingeniería": "#9E5A42",
  Álgebra: "#5C7A74",
};

const COLOR_RESPALDO = "#8B6848";

export function obtenerColorAsignatura(nombreAsignatura) {
  return COLORES_POR_ASIGNATURA[nombreAsignatura] || COLOR_RESPALDO;
}

export function cargarDatos() {
  try {
    const crudo = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (!crudo) {
      return {
        asignaturas: ASIGNATURAS_INICIALES,
        entregas: [],
        resumenes: [],
      };
    }
    const parseado = JSON.parse(crudo);
    return {
      asignaturas:
        Array.isArray(parseado.asignaturas) && parseado.asignaturas.length > 0
          ? parseado.asignaturas
          : ASIGNATURAS_INICIALES,
      entregas: Array.isArray(parseado.entregas) ? parseado.entregas : [],
      resumenes: Array.isArray(parseado.resumenes) ? parseado.resumenes : [],
    };
  } catch {
    return {
      asignaturas: ASIGNATURAS_INICIALES,
      entregas: [],
      resumenes: [],
    };
  }
}

export function guardarDatos(datos) {
  try {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(datos));
  } catch {
    // Si el almacenamiento está lleno o bloqueado, evitamos que rompa la vista
  }
}
