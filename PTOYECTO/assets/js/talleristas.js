// talleristas.js - CRUD del catálogo de talleristas con baja lógica.
// Campos: CI, Nombre, Celular, Fecha de Ingreso, Costo de Confección.
(function () {
  const form = document.getElementById('formTallerista');
  if (!form) return;

  const alerta = document.getElementById('alerta');
  const btnGuardar = document.getElementById('btnGuardar');

  const inputBuscar = document.getElementById('buscarTalleristas');

  function render() {
    const items = leer('talleristas');
    const term = (inputBuscar && inputBuscar.value || '').toLowerCase().trim();
    let datos = items;
    if (term) {
      datos = items.filter(function (t) {
        return (t.ci || '').toLowerCase().includes(term) || (t.nombre || '').toLowerCase().includes(term);
      });
    }
    document.getElementById('tabla').innerHTML = datos.map(function (t, i) {
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escapar(t.ci) + '</td>' +
        '<td>' + escapar(t.nombre) + '</td>' +
        '<td>' + escapar(t.celular || '-') + '</td>' +
        '<td>' + escapar(t.fechaIngreso || '-') + '</td>' +
        '<td>' + mesesAntiguedad(t.fechaIngreso) + ' meses</td>' +
        '<td>' + formatearMoneda(t.costoConfeccion) + '</td>' +
        '<td>' +
          '<button class="btn btn-warning btn-sm" onclick="editarTallerista(\'' + t.id + '\')">Editar</button> ' +
          '<button class="btn btn-danger btn-sm" onclick="bajaTallerista(\'' + t.id + '\')">Dar de baja</button>' +
        '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="8" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin talleristas registrados') + '</td></tr>';
  }

  if (inputBuscar) {
    inputBuscar.addEventListener('input', render);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const id = document.getElementById('talleristaFila').value;
    const ci = document.getElementById('ci').value.trim();
    const nombre = document.getElementById('nombre').value.trim();
    const celular = document.getElementById('celular').value.trim();
    const fechaIngreso = document.getElementById('fechaIngreso').value;
    const costoConfeccion = Number(document.getElementById('costoConfeccion').value) || 0;

    if (!ci || !nombre || !fechaIngreso) {
      mostrarAlerta(alerta, 'CI, nombre y fecha de ingreso son obligatorios.', 'danger');
      return;
    }

    const items = leer('talleristas');
    if (id === '') {
      const duplicado = items.some(function (t) { return t.ci === ci && t.activo !== false; });
      if (duplicado) {
        mostrarAlerta(alerta, 'Ya existe un tallerista con esa CI.', 'danger');
        return;
      }
      items.push({ id: nuevoId(), ci: ci, nombre: nombre, celular: celular, fechaIngreso: fechaIngreso, costoConfeccion: costoConfeccion, activo: true });
      mostrarAlerta(alerta, 'Tallerista registrado correctamente.');
    } else {
      const t = items.find(function (x) { return x.id === id; });
      if (t) {
        t.ci = ci;
        t.nombre = nombre;
        t.celular = celular;
        t.fechaIngreso = fechaIngreso;
        t.costoConfeccion = costoConfeccion;
      }
      mostrarAlerta(alerta, 'Tallerista actualizado correctamente.');
    }

    guardar('talleristas', items);
    form.reset();
    document.getElementById('talleristaFila').value = '';
    btnGuardar.textContent = 'Guardar';
    render();
  });

  window.editarTallerista = function (id) {
    const t = leer('talleristas').find(function (x) { return x.id === id; });
    if (!t) return;
    document.getElementById('talleristaFila').value = t.id;
    document.getElementById('ci').value = t.ci;
    document.getElementById('nombre').value = t.nombre;
    document.getElementById('celular').value = t.celular || '';
    document.getElementById('fechaIngreso').value = t.fechaIngreso || '';
    document.getElementById('costoConfeccion').value = t.costoConfeccion || '';
    btnGuardar.textContent = 'Actualizar';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.bajaTallerista = function (id) {
    if (!confirm('¿Dar de baja este tallerista?')) return;
    const items = leer('talleristas');
    const t = items.find(function (x) { return x.id === id; });
    if (t) t.activo = false;
    guardar('talleristas', items);
    mostrarAlerta(alerta, 'Tallerista dado de baja.', 'info');
    render();
  };

  render();
})();
