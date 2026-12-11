// pedidos.js - Registro de pedidos con modal de medidas por prenda (CU-02).
// Se seleccionan 1, 2 o las 3 prendas (Traje/Chaleco/Pantalón); al guardar se abre
// el modal de medidas con un bloque por prenda. Al confirmar se persisten el pedido
// (sin campo `prenda`), las filas de `prendas` y las medidas por prenda en `medidas`.
(function () {
  var form = document.getElementById('formPedido');
  if (!form) return;

  var alerta = document.getElementById('alerta');
  var btnGuardar = document.getElementById('btnGuardar');
  var modalEl = document.getElementById('modalMedidas');
  var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
  var btnGuardarMedidas = document.getElementById('btnGuardarMedidas');
  var pedidoPendiente = null; // Pedido en captura hasta confirmar las medidas

  var PRENDAS_LIST = ['Traje', 'Chaleco', 'Pantalón'];
  var CAMPOS_POR_PRENDA = {
    'Traje': ['pecho', 'hombro', 'manga', 'cuello', 'cintura', 'cadera', 'largo'],
    'Chaleco': ['pecho', 'hombro', 'cintura', 'cadera', 'largo'],
    'Pantalón': ['cintura', 'cadera', 'largo']
  };
  var NOMBRES_CAMPO = {
    pecho: 'Pecho', hombro: 'Hombro', manga: 'Manga', cuello: 'Cuello',
    cintura: 'Cintura', cadera: 'Cadera', largo: 'Largo'
  };

  function checkboxPrenda(nombre) {
    return document.getElementById('pr' + nombre.replace('ó', 'o'));
  }

  function prendasSeleccionadas() {
    var out = [];
    PRENDAS_LIST.forEach(function (pt) {
      var cb = checkboxPrenda(pt);
      if (cb && cb.checked) out.push(pt);
    });
    return out;
  }

  function marcarPrendas(prendas) {
    PRENDAS_LIST.forEach(function (pt) {
      var cb = checkboxPrenda(pt);
      if (cb) cb.checked = false;
    });
    prendas.forEach(function (pt) {
      var cb = checkboxPrenda(pt);
      if (cb) cb.checked = true;
    });
  }

  function llenarClientes() {
    const clientes = leerActivos('clientes');
    document.getElementById('clienteCI').innerHTML =
      '<option value="">Seleccione un cliente...</option>' +
      clientes.map(function (c) {
        return '<option value="' + escapar(c.ci) + '">' + escapar(c.nombre) + ' (' + escapar(c.ci) + ')</option>';
      }).join('');
  }

  const inputBuscar = document.getElementById('buscarPedidos');

  function render() {
    const pedidos = leerActivos('pedidos');
    const clientesMap = (function () {
      const map = {};
      leerActivos('clientes').forEach(function (c) { map[c.ci] = c; });
      return map;
    })();
    const term = (inputBuscar && inputBuscar.value || '').toLowerCase().trim();
    let datos = pedidos;
    if (term) {
      datos = pedidos.filter(function (p) {
        const c = clientesMap[p.clienteCI] || {};
        const txt = ((p.numPedido || '') + ' ' + (p.clienteCI || '') + ' ' + (c.nombre || '')).toLowerCase();
        return txt.includes(term);
      });
    }
    document.getElementById('tabla').innerHTML = datos.map(function (p, i) {
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escapar(p.numPedido) + '</td>' +
        '<td>' + escapar(nombreCliente(p.clienteCI)) + '</td>' +
        '<td>' + escapar(prendasTexto(p.numPedido) || '-') + '</td>' +
        '<td>' + escapar(p.fechaPedido || '-') + '</td>' +
        '<td>' + escapar(p.fechaEntrega || '-') + '</td>' +
        '<td>' + badgeEstado(p.estado) + '</td>' +
        '<td>' +
          '<button class="btn btn-warning btn-sm" onclick="editarPedido(\'' + p.id + '\')">Editar</button> ' +
          '<button class="btn btn-info btn-sm" onclick="verMedidas(\'' + p.numPedido + '\')">Medidas</button> ' +
          '<button class="btn btn-danger btn-sm" onclick="bajaPedido(\'' + p.id + '\')">Dar de baja</button>' +
        '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="8" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin pedidos registrados') + '</td></tr>';
  }

  if (inputBuscar) {
    inputBuscar.addEventListener('input', render);
  }

  // Datos ya guardados de un pedido para precargar los bloques del modal.
  function bloquesConDatos(numPedido, prendasNombres) {
    const filas = prendasDePedido(numPedido);
    return prendasNombres.map(function (pt) {
      const existente = filas.filter(function (pr) { return pr.prenda === pt; })[0] || null;
      const med = medidasDePrenda(numPedido, pt) || {};
      const bloque = {
        prenda: pt,
        cancelada: !!existente && !!existente.cancelada,
        abono: (existente && existente.abono != null) ? existente.abono : '',
        cancelado: !!existente && !!existente.cancelado,
        fechaPago: (existente && existente.fechaPago) ? existente.fechaPago : '',
        observaciones: med.observaciones || ''
      };
      CAMPOS_POR_PRENDA[pt].forEach(function (campo) { bloque[campo] = med[campo] || ''; });
      return bloque;
    });
  }

  // Construye un bloque HTML por prenda con sus campos de medida relevantes.
  function construirBloques(prendas, soloLectura) {
    var html = '';
    prendas.forEach(function (bloque) {
      var pt = bloque.prenda;
      var campos = CAMPOS_POR_PRENDA[pt] || [];
      html += '<div class="card mb-3" data-prenda="' + escapar(pt) + '">';
      html += '<div class="card-header d-flex justify-content-between align-items-center">';
      html += '<strong>' + escapar(pt) + '</strong>';
      html += '<span class="form-check form-check-inline mb-0">' +
        '<input class="form-check-input" type="checkbox" data-cancelada' + (soloLectura ? ' disabled' : '') + (bloque.cancelada ? ' checked' : '') + '>' +
        '<label class="form-check-label small">Cancelada (anulada)</label></span>';
      html += '</div><div class="card-body"><div class="row g-3">';
      campos.forEach(function (campo) {
        var valor = bloque[campo] || '';
        html += '<div class="col-md-3"><label class="form-label">' + NOMBRES_CAMPO[campo] + '</label>' +
          '<input type="number" step="0.1" class="form-control" data-campo="' + campo + '" value="' + escapar(valor) + '"' + (soloLectura ? ' disabled' : '') + '></div>';
      });
      html += '<div class="col-md-3"><label class="form-label">Abono (Bs)</label>' +
        '<input type="number" step="0.01" min="0" class="form-control" data-abono value="' + escapar(bloque.abono != null ? bloque.abono : '') + '"' + (soloLectura ? ' disabled' : '') + '></div>';
      html += '<div class="col-md-9"><label class="form-label">Observaciones</label>' +
        '<input class="form-control" data-obs value="' + escapar(bloque.observaciones || '') + '"' + (soloLectura ? ' disabled' : '') + '></div>';
      html += '</div></div></div>';
    });
    document.getElementById('bloquesPrendas').innerHTML = html;
  }

  // Lee los bloques del modal (medidas + abono + cancelada).
  function leerBloques() {
    var cards = document.querySelectorAll('#bloquesPrendas .card[data-prenda]');
    var prendas = [];
    Array.prototype.forEach.call(cards, function (card) {
      var pt = card.getAttribute('data-prenda');
      var medicion = {};
      Array.prototype.forEach.call(card.querySelectorAll('[data-campo]'), function (input) {
        medicion[input.getAttribute('data-campo')] = input.value;
      });
      prendas.push({
        prenda: pt,
        cancelada: !!card.querySelector('[data-cancelada]').checked,
        abono: Number(card.querySelector('[data-abono]').value) || 0,
        medicion: medicion,
        observaciones: card.querySelector('[data-obs]').value.trim()
      });
    });
    return prendas;
  }

  function abrirModalMedidas(numPedido, prendasNombres, soloLectura) {
    construirBloques(bloquesConDatos(numPedido, prendasNombres), soloLectura);
    document.getElementById('modalMedidasTitulo').textContent = 'Medidas por Prenda · Pedido Nº ' + numPedido;
    btnGuardarMedidas.classList.toggle('d-none', !!soloLectura);
    modal.show();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const id = document.getElementById('pedidoFila').value;
    const numPedido = document.getElementById('numPedido').value.trim();
    const clienteCI = document.getElementById('clienteCI').value;
    const fechaPedido = document.getElementById('fechaPedido').value;
    const fechaEntrega = document.getElementById('fechaEntrega').value;
    const prendasNombres = prendasSeleccionadas();

    if (!numPedido || !clienteCI) {
      mostrarAlerta(alerta, 'Nº de pedido y cliente son obligatorios.', 'danger');
      return;
    }
    if (!prendasNombres.length) {
      mostrarAlerta(alerta, 'Seleccione al menos 1 prenda (Traje, Chaleco o Pantalón).', 'danger');
      return;
    }

    const pedidos = leer('pedidos');
    const duplicado = pedidos.some(function (p) {
      return p.numPedido === numPedido && p.id !== id;
    });
    if (duplicado) {
      mostrarAlerta(alerta, 'Ya existe un pedido con ese número.', 'danger');
      return;
    }

    const existente = id ? pedidos.find(function (p) { return p.id === id; }) : null;
    pedidoPendiente = {
      id: id || nuevoId(),
      numPedido: numPedido,
      clienteCI: clienteCI,
      fechaPedido: fechaPedido,
      fechaEntrega: fechaEntrega,
      estado: existente ? existente.estado : 'Pendiente',
      activo: true
    };

    abrirModalMedidas(numPedido, prendasNombres, false);
  });

  btnGuardarMedidas.addEventListener('click', function () {
    if (!pedidoPendiente) return;

    const bloques = leerBloques();
    if (!bloques.length) {
      mostrarAlerta(alerta, 'Debe registrar al menos una prenda.', 'danger');
      return;
    }
    const numPedido = pedidoPendiente.numPedido;

    const pedidos = leer('pedidos');
    const existente = pedidos.find(function (p) { return p.id === pedidoPendiente.id; });
    if (existente) {
      Object.assign(existente, pedidoPendiente);
    } else {
      pedidos.push(pedidoPendiente);
    }
    guardar('pedidos', pedidos);

    // Reemplaza las filas de prendas y medidas del pedido por las nuevas.
    const anteriores = leer('prendas').filter(function (pr) { return pr.numPedido === numPedido; });
    guardar('prendas', leer('prendas').filter(function (pr) { return pr.numPedido !== numPedido; }));
    guardar('medidas', leer('medidas').filter(function (m) { return m.numPedido !== numPedido; }));

    const prendas = leer('prendas');
    const medidas = leer('medidas');
    bloques.forEach(function (bloque) {
      const anterior = anteriores.filter(function (pr) { return pr.prenda === bloque.prenda; })[0] || {};
      prendas.push({
        id: nuevoId(),
        numPedido: numPedido,
        prenda: bloque.prenda,
        cancelada: bloque.cancelada,
        abono: bloque.abono,
        cancelado: !!anterior.cancelado,
        fechaPago: anterior.fechaPago || ''
      });
      const med = { id: nuevoId(), numPedido: numPedido, prenda: bloque.prenda };
      CAMPOS_POR_PRENDA[bloque.prenda].forEach(function (campo) { med[campo] = bloque.medicion[campo] || ''; });
      med.observaciones = bloque.observaciones;
      medidas.push(med);
    });
    guardar('prendas', prendas);
    guardar('medidas', medidas);

    mostrarAlerta(alerta, existente ? 'Pedido y medidas actualizados.' : 'Pedido y medidas registrados correctamente.');
    modal.hide();
    form.reset();
    document.getElementById('pedidoFila').value = '';
    btnGuardar.textContent = 'Guardar';
    marcarPrendas([]);
    pedidoPendiente = null;
    render();
  });

  window.editarPedido = function (id) {
    const p = leer('pedidos').find(function (x) { return x.id === id; });
    if (!p) return;
    document.getElementById('pedidoFila').value = p.id;
    document.getElementById('numPedido').value = p.numPedido;
    document.getElementById('clienteCI').value = p.clienteCI;
    document.getElementById('fechaPedido').value = p.fechaPedido || '';
    document.getElementById('fechaEntrega').value = p.fechaEntrega || '';
    marcarPrendas(prendasDePedido(p.numPedido).map(function (pr) { return pr.prenda; }));
    btnGuardar.textContent = 'Actualizar';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.verMedidas = function (numPedido) {
    pedidoPendiente = null;
    const prendasNombres = prendasDePedido(numPedido).map(function (pr) { return pr.prenda; });
    abrirModalMedidas(numPedido, prendasNombres, true);
  };

  window.bajaPedido = function (id) {
    if (!confirm('¿Dar de baja este pedido?')) return;
    const pedidos = leer('pedidos');
    const p = pedidos.find(function (x) { return x.id === id; });
    if (p) p.activo = false;
    guardar('pedidos', pedidos);
    mostrarAlerta(alerta, 'Pedido dado de baja.', 'info');
    render();
  };

  // Fecha de pedido por defecto: hoy.
  const inputFechaPedido = document.getElementById('fechaPedido');
  if (inputFechaPedido && !inputFechaPedido.value) {
    inputFechaPedido.value = new Date().toISOString().slice(0, 10);
  }

  llenarClientes();
  render();
})();