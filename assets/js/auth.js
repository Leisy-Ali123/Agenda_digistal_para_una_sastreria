// auth.js - Inicio de sesión validando contra los hashes de sas_usuarios.
// No revela credenciales ni usuarios válidos. Primer arranque: crea el usuario administrador.

document.addEventListener('DOMContentLoaded', function () {
  const alerta = document.getElementById('alertaLogin');
  const panelInicial = document.getElementById('panelInicial');
  const panelLogin = document.getElementById('panelLogin');
  const formInicial = document.getElementById('formInicial');
  const formLogin = document.getElementById('formLogin');

  function hayUsuarios() {
    const usuarios = leer('usuarios');
    return Array.isArray(usuarios) && usuarios.length > 0;
  }

  function mostrarPanelInicial(mostrar) {
    panelInicial.classList.toggle('d-none', !mostrar);
    panelLogin.classList.toggle('d-none', mostrar);
  }

  // Si no existe ningún usuario, mostrar el formulario de creación del administrador.
  mostrarPanelInicial(!hayUsuarios());

  // --- Primer arranque: crear usuario administrador (rol Jefe) ---
  if (formInicial) {
    formInicial.addEventListener('submit', async function (e) {
      e.preventDefault();
      const nombre = document.getElementById('adminNombre').value.trim();
      const usuario = document.getElementById('adminUsuario').value.trim();
      const clave = document.getElementById('adminClave').value;
      const clave2 = document.getElementById('adminClave2').value;

      if (!nombre || !usuario || !clave) {
        mostrarAlerta(alerta, 'Complete todos los campos.', 'danger');
        return;
      }
      if (clave.length < 6) {
        mostrarAlerta(alerta, 'La contraseña debe tener al menos 6 caracteres.', 'danger');
        return;
      }
      if (clave !== clave2) {
        mostrarAlerta(alerta, 'Las contraseñas no coinciden.', 'danger');
        return;
      }

      const usuarios = leer('usuarios');
      const existe = usuarios.some(function (u) {
        return (u.usuario || '').toLowerCase() === usuario.toLowerCase();
      });
      if (existe) {
        mostrarAlerta(alerta, 'Ese usuario ya existe.', 'danger');
        return;
      }

      try {
        const salt = generarSalt();
        const claveHash = await hashClave(clave, salt);
        usuarios.push({
          id: nuevoId(),
          nombre: nombre,
          usuario: usuario,
          claveHash: claveHash,
          salt: salt,
          rol: 'Jefe',
          activo: true
        });
        guardar('usuarios', usuarios);
      } catch (err) {
        mostrarAlerta(alerta, err.message, 'danger');
        return;
      }

      formInicial.reset();
      mostrarAlerta(alerta, 'Usuario administrador creado. Ya puede iniciar sesión.', 'success');
      mostrarPanelInicial(false);
    });
  }

  // --- Inicio de sesión ---
  if (formLogin) {
    formLogin.addEventListener('submit', async function (e) {
      e.preventDefault();
      const usuario = document.getElementById('usuario').value.trim();
      const clave = document.getElementById('clave').value;

      const usuarios = leer('usuarios');
      const candidato = usuarios.find(function (u) {
        return u.activo !== false && (u.usuario || '').toLowerCase() === usuario.toLowerCase();
      });

      let autenticado = false;
      if (candidato) {
        try {
          const hash = await hashClave(clave, candidato.salt);
          autenticado = (hash === candidato.claveHash);
        } catch (err) {
          mostrarAlerta(alerta, err.message, 'danger');
          return;
        }
      }

      if (!autenticado) {
        mostrarAlerta(alerta, 'Usuario o contraseña incorrectos.', 'danger');
        return;
      }

      crearSesion(candidato);
      window.location.href = dashboardDe(candidato.rol);
    });
  }
});
