import { useState } from 'react';

async function hashearPassword(texto = '') {
  const encoder = new TextEncoder();
  const data = encoder.encode(String(texto));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

const CLAVE_CUENTAS = 'organizador_usuarios_v1';

function leerCuentas() {
  try {
    const raw = localStorage.getItem(CLAVE_CUENTAS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function guardarCuentas(cuentas) {
  localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(cuentas));
}

export default function LoginPantalla({ onLoginExitoso }) {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  function normalizarUsuario(nombre = '') {
    return nombre.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  }

  async function manejarEnvio(e) {
    e.preventDefault();
    setError('');

    const limpio = normalizarUsuario(usuario);
    if (!limpio || limpio.length < 2) {
      setError('Escribe un nombre de usuario válido (al menos 2 caracteres, sin espacios).');
      return;
    }
    if (!password || password.length < 4) {
      setError('Escribe una contraseña de al menos 4 caracteres.');
      return;
    }

    setCargando(true);
    try {
      const cuentas = leerCuentas();
      const existente = cuentas.find((c) => c.usuario === limpio);
      const hash = await hashearPassword(`${limpio}:${password}`);

      if (modoRegistro) {
        if (existente) {
          setError('Ese nombre de usuario ya existe. Prueba con otro o inicia sesión.');
          return;
        }
        const nuevasCuentas = [...cuentas, { usuario: limpio, hash, creadoEn: Date.now() }];
        guardarCuentas(nuevasCuentas);
        onLoginExitoso(limpio);
      } else {
        if (!existente || existente.hash !== hash) {
          setError('Usuario o contraseña incorrectos.');
          return;
        }
        onLoginExitoso(limpio);
      }
    } catch {
      setError('No se pudo validar el acceso en este navegador.');
    } finally {
      setCargando(false);
    }
  }

  function entrarModoDemo() {
    setError('');
    onLoginExitoso('invitado');
  }

  return (
    <main className="contenedor">
      <section className="bloque login-caja">
        <h1>Organizador Universitario con IA</h1>
        <p className="login-subtitulo">
          {modoRegistro
            ? 'Crea una cuenta para guardar tus entregas, resúmenes y apuntes por separado.'
            : 'Inicia sesión para acceder a tu espacio personal de estudio.'}
        </p>

        <form onSubmit={manejarEnvio} className="login-formulario">
          <label className="login-campo">
            <span>Usuario</span>
            <input
              type="text"
              placeholder="ej: gema"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              autoComplete="username"
              disabled={cargando}
            />
          </label>

          <label className="login-campo">
            <span>Contraseña</span>
            <input
              type="password"
              placeholder="Mínimo 4 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={modoRegistro ? 'new-password' : 'current-password'}
              disabled={cargando}
            />
          </label>

          {error && <p className="login-error">{error}</p>}

          <div className="login-acciones">
            <button type="submit" disabled={cargando}>
              {cargando
                ? 'Comprobando...'
                : modoRegistro
                ? 'Crear cuenta'
                : 'Entrar'}
            </button>

            <button
              type="button"
              className="boton-secundario"
              onClick={() => {
                setModoRegistro((prev) => !prev);
                setError('');
              }}
              disabled={cargando}
            >
              {modoRegistro ? 'Ya tengo cuenta' : 'Crear cuenta'}
            </button>
          </div>
        </form>

        <hr className="login-separador" />

        <div className="login-demo">
          <small>¿Solo quieres probar la app o enseñarla?</small>
          <button
            type="button"
            className="boton-secundario"
            onClick={entrarModoDemo}
            disabled={cargando}
          >
            Entrar como invitado (demo)
          </button>
        </div>
      </section>
    </main>
  );
}