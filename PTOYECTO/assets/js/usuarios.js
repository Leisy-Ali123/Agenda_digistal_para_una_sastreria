// usuarios.js - Gestión de usuarios del prototipo (solo Jefe).
// Crea usuarios de rol Jefe o Secretaria, activa/desactiva cuentas y
// restablece contraseñas con temporal visible una sola vez.
// La Secretaria se crea desde aquí: habilita su inicio de sesión.
(function () {
  const form = document.getElementById('formUsuario');
  if (!form) return;

  const alerta = document.getElementById('alerta');

  function render() {
    const items = leer('usuarios');
    document.getElementById('tabla').innerHTML = items.map(function (u, i) {
      const estado = u.activo !== false
        ? '<span class="badge bg-success">Activo</span>'
        : '<span class="badge bg-secondary">Inactivo</span>';
      let acciones = (u.activo !== false)
        ? '<button class="btn btn-warning btn-sm" onclick="desactivarUsuario(' + i + ')">Desactivar</button> '
        : '<button class="btn btn-success btn-sm" onclick="activarUsuario(' + i + ')">Activar</button> ';
      acciones += '<button class="btn btn-outline-secondary btn-sm" onclick="restablecerUsuario(' + i + ')">Restablecer clave</button>';
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escapar(u.nombre) + '</td>' +
        '<td>' + escapar(u.usuario) + '</td>' +
        '<td>' + escapar(u.rol) + '</td>' +
        '<td>' + estado + '</td>' +
        '<td>' + acciones + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="6" class="text-center">Sin usuarios</td></tr>';
  }

  function hayOtroJefeActivo(idx) {
    return leer('usuarios').some(function (u, j) {
      return j !== idx && u.rol === 'Jefe' && u.activo !== false;
    });
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const nombre = document.getElementById('uNombre').value.trim();
    const usuario = document.getElementById('uUsuario').value.trim();
    const rol = document.getElementById('uRol').value;
    const clave = document.getElementById('uClave').value;

    if (!nombre || !usuario || !clave) {
      mostrarAlerta(alerta, 'Complete todos los campos.', 'danger');
      return;
    }
    if (clave.length < 8) {
      mostrarAlerta(alerta, 'La contraseña debe tener al menos 8 caracteres.', 'danger');
      return;
    }

    const items = leer('usuarios');
    const existe = items.some(function (u) {
      return (u.usuario || '').toLowerCase() === usuario.toLowerCase();
    });
    if (existe) {
      mostrarAlerta(alerta, 'Ese usuario ya existe.', 'danger');
      return;
    }

    try {
      const salt = generarSalt();
      const claveHash = await hashClave(clave, salt);
      items.push({ id: nuevoId(), nombre: nombre, usuario: usuario, claveHash: claveHash, salt: salt, rol: rol, activo: true });
      guardar('usuarios', items);
    } catch (err) {
      mostrarAlerta(alerta, err.message, 'danger');
      return;
    }

    form.reset();
    mostrarAlerta(alerta, 'Usuario creado. La Secretaria ya puede iniciar sesión desde el login.', 'success');
    render();
  });

  window.desactivarUsuario = function (i) {
    const items = leer('usuarios');
    const u = items[i];
    if (!u) return;
    const actual = (SESION && SESION.usuario || '').toLowerCase();
    if (u.usuario.toLowerCase() === actual) {
      mostrarAlerta(alerta, 'No puede desactivar su propia cuenta.', 'danger');
      return;
    }
    if (u.rol === 'Jefe' && !hayOtroJefeActivo(i)) {
      mostrarAlerta(alerta, 'No se puede desactivar al último Jefe activo.', 'danger');
      return;
    }
    if (!confirm('¿Desactivar al usuario ' + u.usuario + '?')) return;
    u.activo = false;
    guardar('usuarios', items);
    mostrarAlerta(alerta, 'Usuario desactivado.', 'info');
    render();
  };

  window.activarUsuario = function (i) {
    const items = leer('usuarios');
    const u = items[i];
    if (!u) return;
    u.activo = true;
    guardar('usuarios', items);
    mostrarAlerta(alerta, 'Usuario activado.', 'success');
    render();
  };

  window.restablecerUsuario = async function (i) {
    const items = leer('usuarios');
    const u = items[i];
    if (!u) return;
    if (!confirm('¿Restablecer la contraseña de ' + u.usuario + '? Se generará una clave temporal visible una sola vez.')) return;

    const temporal = 'Sas' + Math.random().toString(36).slice(2, 8) + Math.floor(Math.random() * 100);
    try {
      const salt = generarSalt();
      u.salt = salt;
      u.claveHash = await hashClave(temporal, salt);
      guardar('usuarios', items);
      mostrarAlerta(alerta, 'Nueva clave temporal de ' + u.usuario + ': ' + temporal +
        ' — cópiela ahora, solo se muestra una vez.', 'warning');
      render();
    } catch (err) {
      mostrarAlerta(alerta, err.message, 'danger');
    }
  };

  render();
})();