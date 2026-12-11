// seguridad.js - Hashing de contraseñas con Web Crypto y control de sesión.
// Nunca se guardan ni comparan contraseñas en texto plano.

const SAS_SESION_KEY = 'sas_sesion';
const SAS_SESION_HORAS = 8; // Expiración de la sesión (8 horas)

// Convierte un ArrayBuffer a cadena hexadecimal.
function _bytesAHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map(function (b) { return b.toString(16).padStart(2, '0'); })
    .join('');
}

// Genera un salt aleatorio único por usuario (16 bytes -> 32 hex).
function generarSalt() {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map(function (b) { return b.toString(16).padStart(2, '0'); })
    .join('');
}

// Calcula SHA-256 de (salt + ':' + clave) usando Web Crypto.
async function hashClave(clave, salt) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('Web Crypto no está disponible. Abra el prototipo en un navegador moderno.');
  }
  const datos = new TextEncoder().encode(salt + ':' + clave);
  const digest = await window.crypto.subtle.digest('SHA-256', datos);
  return _bytesAHex(digest);
}

// Crea y almacena la sesión en sessionStorage.
function crearSesion(usuario) {
  const token = generarSalt() + generarSalt();
  const sesion = {
    token: token,
    usuario: usuario.usuario,
    nombre: usuario.nombre || usuario.usuario,
    rol: usuario.rol,
    expira: Date.now() + SAS_SESION_HORAS * 60 * 60 * 1000
  };
  sessionStorage.setItem(SAS_SESION_KEY, JSON.stringify(sesion));
  return sesion;
}

// Devuelve la sesión válida o null (y limpia si expiró).
function sesionActual() {
  let sesion = null;
  try {
    sesion = JSON.parse(sessionStorage.getItem(SAS_SESION_KEY) || 'null');
  } catch (e) {
    sesion = null;
  }
  if (!sesion || !sesion.token || !sesion.expira || Date.now() > sesion.expira) {
    sessionStorage.removeItem(SAS_SESION_KEY);
    return null;
  }
  return sesion;
}

// Cierra la sesión activa.
function cerrarSesion() {
  sessionStorage.removeItem(SAS_SESION_KEY);
}

// Prefijo relativo hasta la raíz del prototipo.
function _raizPrototipo() {
  return location.pathname.indexOf('/pages/') >= 0 ? '../../' : '';
}

// Dashboard correspondiente a un rol.
function dashboardDe(rol) {
  return _raizPrototipo() + (rol === 'Secretaria'
    ? 'pages/secretaria/dashboard.html'
    : 'pages/jefe/dashboard.html');
}

// Exige una sesión válida y un rol permitido. Redirige si no aplica.
function exigirRol(rolesPermitidos) {
  const sesion = sesionActual();
  if (!sesion) {
    location.replace(_raizPrototipo() + 'index.html');
    return null;
  }
  if (Array.isArray(rolesPermitidos) && rolesPermitidos.length &&
      rolesPermitidos.indexOf(sesion.rol) === -1) {
    location.replace(dashboardDe(sesion.rol));
    return null;
  }
  return sesion;
}
