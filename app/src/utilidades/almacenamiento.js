export function obtenerColorAsignatura(nombre = "") {
  const colores = [
    "#2563eb",
    "#059669",
    "#d97706",
    "#7c3aed",
    "#db2777",
    "#0891b2",
  ];
  let suma = 0;
  for (let i = 0; i < nombre.length; i += 1) {
    suma += nombre.charCodeAt(i);
  }
  return colores[suma % colores.length];
}

const ESTADO_INICIAL = {
  asignaturas: [
    { nombre: "Programación", cuatrimestre: "1.º Cuatrimestre" },
    { nombre: "Matemáticas", cuatrimestre: "1.º Cuatrimestre" },
    { nombre: "Redes", cuatrimestre: "2.º Cuatrimestre" },
    { nombre: "Bases de Datos", cuatrimestre: "2.º Cuatrimestre" },
  ],
  entregas: [],
  resumenes: [],
};

function claveUsuario(usuario = "invitado") {
  const limpio = String(usuario || "invitado")
    .trim()
    .toLowerCase();
  return `organizador_datos_${limpio || "invitado"}`;
}

export function cargarDatos(usuario = "invitado") {
  try {
    const raw = localStorage.getItem(claveUsuario(usuario));
    if (!raw) {
      return {
        asignaturas: [...ESTADO_INICIAL.asignaturas],
        entregas: [],
        resumenes: [],
      };
    }
    const parsed = JSON.parse(raw);
    return {
      asignaturas:
        Array.isArray(parsed?.asignaturas) && parsed.asignaturas.length > 0
          ? parsed.asignaturas
          : [...ESTADO_INICIAL.asignaturas],
      entregas: Array.isArray(parsed?.entregas) ? parsed.entregas : [],
      resumenes: Array.isArray(parsed?.resumenes) ? parsed.resumenes : [],
    };
  } catch {
    return {
      asignaturas: [...ESTADO_INICIAL.asignaturas],
      entregas: [],
      resumenes: [],
    };
  }
}

export function guardarDatos(usuario = "invitado", datos) {
  try {
    localStorage.setItem(claveUsuario(usuario), JSON.stringify(datos));
  } catch {
    // Ignorar errores de cuota de almacenamiento si ocurren
  }
}
