const CLAVE_ALMACENAMIENTO = "organizador_universitario_2026_v1";

export const ASIGNATURAS_INICIALES = [
  { nombre: "Análisis Matemático", cuatrimestre: "1.º Cuatrimestre" },
  { nombre: "Bases de la Informática", cuatrimestre: "1.º Cuatrimestre" },
  { nombre: "Fundamentos de Redes", cuatrimestre: "1.º Cuatrimestre" },
  { nombre: "Estructura de Computadores", cuatrimestre: "2.º Cuatrimestre" },
  {
    nombre: "Fundamentos de Física para Ingeniería",
    cuatrimestre: "2.º Cuatrimestre",
  },
  { nombre: "Proyecto de Ingeniería", cuatrimestre: "2.º Cuatrimestre" },
  { nombre: "Álgebra", cuatrimestre: "2.º Cuatrimestre" },
];

export const COLORES_POR_ASIGNATURA = {
  General: "#6E665F",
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
    const raw = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (!raw) {
      return {
        asignaturas: ASIGNATURAS_INICIALES,
        entregas: [],
        resumenes: [],
      };
    }

    const parsed = JSON.parse(raw);
    return {
      asignaturas:
        Array.isArray(parsed.asignaturas) && parsed.asignaturas.length > 0
          ? parsed.asignaturas
          : ASIGNATURAS_INICIALES,
      entregas: Array.isArray(parsed.entregas) ? parsed.entregas : [],
      resumenes: Array.isArray(parsed.resumenes) ? parsed.resumenes : [],
    };
  } catch {
    return {
      asignaturas: ASIGNATURAS_INICIALES,
      entregas: [],
      resumenes: [],
    };
  }
}

export function guardarDatos(estado) {
  try {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(estado));
  } catch {
    // Ignorar errores de cuota o almacenamiento no disponible
  }
}
