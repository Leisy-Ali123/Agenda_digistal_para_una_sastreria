// asignaciones.js - Asignación de trabajos (Nº Pedido -> Tallerista). CU-03.
// El estado "Concluido" requiere fecha real de entrega (REST-02).
(function () {
  const form = document.getElementById('formAsignacion');
  if (!form) return;

  const alerta = document.getElementById('alerta');
  const btnGuardar = document.getElementById('btnGuardar');
  const selPedido = document.getElementById('numPedido');
  const selTallerista = document.getElementById('talleristaCI');
  const selEstado = document.getElementById('estado');
  const inputFecha = document.getElementById('fechaEntregaReal');
  const inputCosto = document.getElementById('costoConfeccion');

  function llenarTalleristas() {
    selTallerista.innerHTML = '<option value="">Seleccione un tallerista...</option>' +
      leerActivos('talleristas').map(function (t) {
        return '<option value="' + escapar(t.ci) + '">' + escapar(t.nombre) + ' (' + escapar(t.ci) + ')</option>';
      }).join('');
  }

  function llenarPedidos() {
    const editando = document.getElementById('asignacionFila').value;
    const asignados = leer('asignaciones')
      .filter(function (a) { return a.id !== editando; })
      .map(function (a) { return a.numPedido; });
    const disponibles = leerActivos('pedidos').filter(function (p) {
      return p.estado !== 'Liquidado' && asignados.indexOf(p.numPedido) === -1 &&
        prendasDePedido(p.numPedido).some(function (pr) { return !pr.cancelada; }); // sin prendas activas no se asigna
    });
    selPedido.innerHTML = '<option value="">Seleccione un pedido...</option>' +
      disponibles.map(function (p) {
        return '<option value="' + escapar(p.numPedido) + '">' + escapar(p.numPedido) + ' · ' + escapar(prendasTexto(p.numPedido)) + '</option>';
      }).join('');
  }

  function aplicarEstado() {
    const concluido = selEstado.value === 'Concluido';
    inputFecha.disabled = !concluido;
    if (!concluido) {
      inputFecha.value = '';
    } else if (!inputFecha.value) {
      inputFecha.value = new Date().toISOString().slice(0, 10);
    }
  }

  const inputBuscar = document.getElementById('buscarAsignaciones');

  function render() {
    const asignaciones = leer('asignaciones');
    const clientesMap = (function () { const m={}; leerActivos('clientes').forEach(function(c){ m[c.ci]=c; }); return m; })();
    const talleristasMap = (function () { const m={}; leer('talleristas').forEach(function(t){ m[t.ci]=t; }); return m; })();
    const term = (inputBuscar && inputBuscar.value || '').toLowerCase().trim();
    let datos = asignaciones;
    if (term) {
      datos = asignaciones.filter(function (a) {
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
        '<td>' + escapar(a.fechaEntregaReal || '-') + '</td>' +
        '<td>' + formatearMoneda(a.costoConfeccion) + '</td>' +
        '<td>' +
          '<button class="btn btn-warning btn-sm" onclick="editarAsignacion(\'' + a.id + '\')">Editar</button> ' +
          '<button class="btn btn-danger btn-sm" onclick="eliminarAsignacion(\'' + a.id + '\')">Eliminar</button>' +
        '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="9" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin asignaciones registradas') + '</td></tr>';
  }

  if (inputBuscar) {
    inputBuscar.addEventListener('input', render);
  }

  selEstado.addEventListener('change', aplicarEstado);

  selTallerista.addEventListener('change', function () {
    const t = leer('talleristas').find(function (x) { return x.ci === selTallerista.value; });
    if (t && !document.getElementById('asignacionFila').value) {
      inputCosto.value = t.costoConfeccion || '';
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const id = document.getElementById('asignacionFila').value;
    const numPedido = selPedido.value;
    const talleristaCI = selTallerista.value;
    const estado = selEstado.value;

    if (!numPedido || !talleristaCI) {
      mostrarAlerta(alerta, 'Seleccione el pedido y el tallerista.', 'danger');
      return;
    }
    if (estado === 'Concluido' && !inputFecha.value) {
      mostrarAlerta(alerta, 'Indique la fecha real de entrega.', 'danger');
      return;
    }

    const asignaciones = leer('asignaciones');
    const nueva = {
      id: id || nuevoId(),
      numPedido: numPedido,
      talleristaCI: talleristaCI,
      estado: estado,
      fechaEntregaReal: estado === 'Concluido' ? inputFecha.value : '',
      costoConfeccion: Number(inputCosto.value) || 0
    };

    if (id) {
      const a = asignaciones.find(function (x) { return x.id === id; });
      if (a) Object.assign(a, nueva);
    } else {
      asignaciones.push(nueva);
    }
    guardar('asignaciones', asignaciones);

    // Sincroniza el estado del pedido.
    const pedidos = leer('pedidos');
    const p = pedidos.find(function (x) { return x.numPedido === numPedido; });
    if (p) {
      p.estado = estado === 'Concluido' ? 'Concluido' : 'Asignado';
      guardar('pedidos', pedidos);
    }

    mostrarAlerta(alerta, id ? 'Asignación actualizada.' : 'Trabajo asignado correctamente.');
    form.reset();
    document.getElementById('asignacionFila').value = '';
    btnGuardar.textContent = 'Asignar';
    inputCosto.value = '';
    llenarTalleristas();
    llenarPedidos();
    aplicarEstado();
    render();
  });

  window.editarAsignacion = function (id) {
    const a = leer('asignaciones').find(function (x) { return x.id === id; });
    if (!a) return;
    document.getElementById('asignacionFila').value = a.id;
    llenarTalleristas();
    llenarPedidos();
    if (!Array.from(selPedido.options).some(function (o) { return o.value === a.numPedido; })) {
      selPedido.insertAdjacentHTML('beforeend', '<option value="' + escapar(a.numPedido) + '">' +
        escapar(a.numPedido) + ' · ' + escapar(prendasTexto(a.numPedido)) + '</option>');
    }
    selPedido.value = a.numPedido;
    selTallerista.value = a.talleristaCI;
    selEstado.value = a.estado;
    inputCosto.value = a.costoConfeccion || '';
    aplicarEstado();
    if (a.estado === 'Concluido') inputFecha.value = a.fechaEntregaReal || '';
    btnGuardar.textContent = 'Actualizar';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.eliminarAsignacion = function (id) {
    if (!confirm('¿Eliminar esta asignación?')) return;
    const asignaciones = leer('asignaciones');
    const a = asignaciones.find(function (x) { return x.id === id; });
    guardar('asignaciones', asignaciones.filter(function (x) { return x.id !== id; }));

    if (a) {
      const quedan = leer('asignaciones').some(function (x) { return x.numPedido === a.numPedido; });
      if (!quedan) {
        const pedidos = leer('pedidos');
        const p = pedidos.find(function (x) { return x.numPedido === a.numPedido; });
        if (p && p.estado !== 'Liquidado') {
          p.estado = 'Pendiente';
          guardar('pedidos', pedidos);
        }
      }
    }

    mostrarAlerta(alerta, 'Asignación eliminada.', 'info');
    llenarPedidos();
    render();
  };

  llenarTalleristas();
  llenarPedidos();
  aplicarEstado();
  render();
})();
