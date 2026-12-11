// guard.js - Guard de rutas. Debe incluirse después de seguridad.js y datos.js.
// Cada página define window.ROLES_PERMITIDOS antes de cargar este script.
(function () {
  if (typeof exigirRol !== 'function') {
    console.error('guard.js requiere seguridad.js');
    return;
  }

  const rolesPermitidos = window.ROLES_PERMITIDOS || [];
  const sesion = exigirRol(rolesPermitidos);
  if (!sesion) return; // exigirRol ya redirigió

  window.SESION = sesion;

  document.addEventListener('DOMContentLoaded', function () {
    const etiqueta = document.getElementById('sesionUsuario');
    if (etiqueta) {
      etiqueta.textContent = sesion.nombre + ' (' + sesion.rol + ')';
    }
    const salir = document.getElementById('btnSalir');
    if (salir) {
      salir.addEventListener('click', function () {
        cerrarSesion();
      });
    }

    // Modo consulta del Jefe: las pantallas operativas de registro las
    // administra la Secretaria; el Jefe solo las visualiza (NUEVO.md).
    if (sesion.rol === 'Jefe' && location.pathname.indexOf('/jefe/') !== -1) {
      var hoja = location.pathname.split('/').pop();
      if (['clientes.html', 'pedidos.html', 'asignaciones.html'].indexOf(hoja) !== -1) {
        document.querySelectorAll('form input, form select, form textarea, form button, tbody button')
          .forEach(function (el) { el.disabled = true; });
      }
    }
  });
})();
