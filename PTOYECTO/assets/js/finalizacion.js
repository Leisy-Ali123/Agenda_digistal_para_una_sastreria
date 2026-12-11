// finalizacion.js - Registro de Finalización de Trabajos (Secretaria).
// Marca trabajos como "Concluido" con fecha real de entrega para habilitar la liquidación (REST-02).
(function () {
  const form = document.getElementById('formFinalizacion');
  if (!form) return;

  const alerta = document.getElementById('alerta');
  const sel = document.getElementById('finAsignacion');
  const inputFecha = document.getElementById('finFecha');

  function pendientes() {
    return leer('asignaciones').filter(function (a) {
      return a.estado === 'Asignado' || a.estado === 'Pendiente' || !a.estado;
    });
  }

  function llenar() {
    const lista = pendientes();
    sel.innerHTML = '<option value="">Seleccione un trabajo...</option>' +
      lista.map(function (a) {
        return '<option value="' + escapar(a.id) + '">' + escapar(a.numPedido) + ' · ' +
          escapar(prendasTexto(a.numPedido) || '') + ' · ' + escapar(nombreTallerista(a.talleristaCI)) + '</option>';
      }).join('');
  }

  const inputBuscar = document.getElementById('buscarFinalizacion');

  function render() {
    const lista = pendientes();
    const clientesMap = (function () { const m={}; leerActivos('clientes').forEach(function(c){ m[c.ci]=c; }); return m; })();
    const talleristasMap = (function () { const m={}; leer('talleristas').forEach(function(t){ m[t.ci]=t; }); return m; })();
    const term = (inputBuscar && inputBuscar.value || '').toLowerCase().trim();
    let datos = lista;
    if (term) {
      datos = lista.filter(function (a) {
        const p = pedidoPorNumero(a.numPedido) || {};
        const t = talleristasMap[a.talleristaCI] || {};
        const c = clientesMap[p.clienteCI] || {};
        const txt = ((a.numPedido||'')+' '+(p.clienteCI||'')+' '+(c.nombre||'')+' '+(a.talleristaCI||'')+' '+(t.nombre||'')).toLowerCase();
        return txt.includes(term);
      });
    }
    document.getElementById('tabla').innerHTML = datos.map(function (a, i) {
      const p = pedidoPorNumero(a.numPedido) || {};
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escapar(a.numPedido) + '</td>' +
        '<td>' + escapar(prendasTexto(a.numPedido) || '-') + '</td>' +
        '<td>' + escapar(nombreCliente(p.clienteCI)) + '</td>' +
        '<td>' + escapar(nombreTallerista(a.talleristaCI)) + '</td>' +
        '<td>' + badgeEstado(a.estado) + '</td>' +
        '<td><button class="btn btn-sastreria btn-sm" onclick="seleccionarTrabajo(\'' + a.id + '\')">Seleccionar</button></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="7" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin trabajos pendientes de finalizar') + '</td></tr>';
  }

  if (inputBuscar) {
    inputBuscar.addEventListener('input', render);
  }

  window.seleccionarTrabajo = function (id) {
    sel.value = id;
    inputFecha.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const id = sel.value;
    const fecha = inputFecha.value;

    if (!id) { mostrarAlerta(alerta, 'Seleccione un trabajo.', 'danger'); return; }
    if (!fecha) { mostrarAlerta(alerta, 'Indique la fecha real de entrega.', 'danger'); return; }

    const asignaciones = leer('asignaciones');
    const a = asignaciones.find(function (x) { return x.id === id; });
    if (!a) { mostrarAlerta(alerta, 'Trabajo no encontrado.', 'danger'); return; }

    a.estado = 'Concluido';
    a.fechaEntregaReal = fecha;
    guardar('asignaciones', asignaciones);

    const pedidos = leer('pedidos');
    const p = pedidos.find(function (x) { return x.numPedido === a.numPedido; });
    if (p) {
      p.estado = 'Concluido';
      guardar('pedidos', pedidos);
    }

    mostrarAlerta(alerta, 'Trabajo marcado como Concluido. Ya es elegible para liquidación.');
    form.reset();
    inputFecha.value = new Date().toISOString().slice(0, 10);
    llenar();
    render();
  });

  inputFecha.value = new Date().toISOString().slice(0, 10);
  llenar();
  render();
})();
