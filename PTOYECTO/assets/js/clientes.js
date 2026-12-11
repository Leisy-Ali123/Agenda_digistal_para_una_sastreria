// clientes.js - CRUD de clientes (CI, Nombre, Celular, Dirección) con baja lógica.
// Usado por las páginas de Jefe y de Secretaria.
(function () {
  const form = document.getElementById('formCliente');
  if (!form) return;

  const alerta = document.getElementById('alerta');
  const btnGuardar = document.getElementById('btnGuardar');
  const inputBuscar = document.getElementById('buscarClientes');
  let clientesCache = [];

  function render() {
    const clientes = leerActivos('clientes');
    clientesCache = clientes.slice();
    const term = (inputBuscar && inputBuscar.value || '').toLowerCase().trim();
    let datos = clientesCache;
    if (term) {
      datos = clientesCache.filter(function (c) {
        return (c.ci || '').toLowerCase().includes(term) || (c.nombre || '').toLowerCase().includes(term);
      });
    }
    document.getElementById('tablaClientes').innerHTML = datos.map(function (c, i) {
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escapar(c.ci) + '</td>' +
        '<td>' + escapar(c.nombre) + '</td>' +
        '<td>' + escapar(c.celular || '-') + '</td>' +
        '<td>' + escapar(c.direccion || '-') + '</td>' +
        '<td>' +
          '<button class="btn btn-warning btn-sm" onclick="editarCliente(\'' + c.id + '\')">Editar</button> ' +
          '<button class="btn btn-danger btn-sm" onclick="bajaCliente(\'' + c.id + '\')">Dar de baja</button>' +
        '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="6" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin clientes registrados') + '</td></tr>';
  }

  if (inputBuscar) {
    inputBuscar.addEventListener('input', render);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const id = document.getElementById('clienteFila').value;
    const ci = document.getElementById('ci').value.trim();
    const nombre = document.getElementById('nombre').value.trim();
    const celular = document.getElementById('celular').value.trim();
    const direccion = document.getElementById('direccion').value.trim();

    if (!ci || !nombre) {
      mostrarAlerta(alerta, 'CI y Nombre son obligatorios.', 'danger');
      return;
    }

    const clientes = leer('clientes');
    if (id === '') {
      const duplicado = clientes.some(function (c) { return c.ci === ci && c.activo !== false; });
      if (duplicado) {
        mostrarAlerta(alerta, 'Ya existe un cliente con esa CI.', 'danger');
        return;
      }
      clientes.push({ id: nuevoId(), ci: ci, nombre: nombre, celular: celular, direccion: direccion, activo: true });
      mostrarAlerta(alerta, 'Cliente registrado correctamente.');
    } else {
      const c = clientes.find(function (x) { return x.id === id; });
      if (c) {
        c.ci = ci;
        c.nombre = nombre;
        c.celular = celular;
        c.direccion = direccion;
      }
      mostrarAlerta(alerta, 'Cliente actualizado correctamente.');
    }

    guardar('clientes', clientes);
    form.reset();
    document.getElementById('clienteFila').value = '';
    btnGuardar.textContent = 'Guardar';
    render();
  });

  window.editarCliente = function (id) {
    const c = leer('clientes').find(function (x) { return x.id === id; });
    if (!c) return;
    document.getElementById('clienteFila').value = c.id;
    document.getElementById('ci').value = c.ci;
    document.getElementById('nombre').value = c.nombre;
    document.getElementById('celular').value = c.celular || '';
    document.getElementById('direccion').value = c.direccion || '';
    btnGuardar.textContent = 'Actualizar';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.bajaCliente = function (id) {
    if (!confirm('¿Dar de baja este cliente?')) return;
    const clientes = leer('clientes');
    const c = clientes.find(function (x) { return x.id === id; });
    if (c) c.activo = false;
    guardar('clientes', clientes);
    mostrarAlerta(alerta, 'Cliente dado de baja.', 'info');
    render();
  };

  render();
})();
