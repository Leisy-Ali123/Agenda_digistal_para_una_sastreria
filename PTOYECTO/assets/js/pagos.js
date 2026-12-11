// pagos.js - Módulo de Pagos y Liquidaciones (solo Jefe).
//  - Adelantos con bloqueo REST-01 (antigüedad >= 6 meses) y número correlativo AD-0001.
//  - Pago del cliente por prenda: Cancelado + FechaPago (lo marca el Jefe).
//  - Liquidación por prenda "Concluido" con fecha real en el periodo, excluyendo
//    prendas canceladas (REST-02). Montos en Bs (MON-01).
(function () {
  const alertaAdelanto = document.getElementById('alertaAdelanto');
  const alertaPago = document.getElementById('alertaPago');
  const alertaLiq = document.getElementById('alertaLiq');
  const selAdelanto = document.getElementById('adelantoTallerista');
  const infoAdelanto = document.getElementById('adelantoInfo');
  const inputMonto = document.getElementById('adelantoMonto');
  const btnAdelanto = document.getElementById('btnRegistrarAdelanto');
  const selLiq = document.getElementById('liqTallerista');
  const btnCalcular = document.getElementById('btnCalcular');
  const btnConfirmar = document.getElementById('btnConfirmarLiquidacion');

  let liquidacion = null; // Cálculo pendiente de confirmar

  function talleristas() {
    return leerActivos('talleristas');
  }

  function llenarSelectores() {
    const opciones = '<option value="">Seleccione un tallerista...</option>' +
      talleristas().map(function (t) {
        return '<option value="' + escapar(t.ci) + '">' + escapar(t.nombre) + ' (' + escapar(t.ci) + ')</option>';
      }).join('');
    selAdelanto.innerHTML = opciones;
    selLiq.innerHTML = opciones;
  }

  // --- REST-01: evaluación de antigüedad ---
  function evaluarAntiguedad() {
    const t = talleristas().find(function (x) { return x.ci === selAdelanto.value; });
    if (!t) {
      infoAdelanto.textContent = 'Seleccione un tallerista para evaluar su antigüedad.';
      infoAdelanto.className = 'form-text text-muted';
      inputMonto.disabled = true;
      btnAdelanto.disabled = true;
      return;
    }
    const meses = mesesAntiguedad(t.fechaIngreso);
    if (meses >= 6) {
      infoAdelanto.textContent = 'Antigüedad: ' + meses + ' meses. Adelanto habilitado.';
      infoAdelanto.className = 'form-text text-success';
      inputMonto.disabled = false;
      btnAdelanto.disabled = false;
    } else {
      infoAdelanto.textContent = 'No aplica para adelanto. Antigüedad insuficiente.';
      infoAdelanto.className = 'form-text text-danger fw-bold';
      inputMonto.disabled = true;
      btnAdelanto.disabled = true;
      inputMonto.value = '';
    }
  }

  const inputBuscarAdelantos = document.getElementById('buscarAdelantos');
  const inputBuscarPago = document.getElementById('buscarPagoPrendas');
  const inputBuscarLiq = document.getElementById('buscarLiquidacion');

  let detalleLiquidaTemp = [];

  function renderAdelantos() {
    const adelantos = leer('adelantos').slice().sort(function (a, b) {
      return (b.fecha || '').localeCompare(a.fecha || '');
    });
    const talleristasMap = (function () { const m={}; leerActivos('talleristas').forEach(function(t){ m[t.ci]=t; }); return m; })();
    const term = (inputBuscarAdelantos && inputBuscarAdelantos.value || '').toLowerCase().trim();
    let datos = adelantos;
    if (term) {
      datos = adelantos.filter(function (a) {
        const t = talleristasMap[a.talleristaCI] || {};
        return (a.talleristaCI||'').toLowerCase().includes(term) || (t.nombre||'').toLowerCase().includes(term);
      });
    }
    document.getElementById('tablaAdelantos').innerHTML = datos.map(function (a, i) {
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escapar(a.numero || '') + '</td>' +
        '<td>' + escapar(nombreTallerista(a.talleristaCI)) + '</td>' +
        '<td>' + escapar(a.fecha || '-') + '</td>' +
        '<td>' + formatearMoneda(a.monto) + '</td>' +
        '<td>' + escapar(a.usuario || '-') + '</td>' +
        '<td><button class="btn btn-danger btn-sm" onclick="eliminarAdelanto(\'' + a.id + '\')">Eliminar</button></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="7" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin adelantos registrados') + '</td></tr>';
  }

  if (inputBuscarAdelantos) inputBuscarAdelantos.addEventListener('input', renderAdelantos);

  selAdelanto.addEventListener('change', evaluarAntiguedad);

  btnAdelanto.addEventListener('click', function () {
    const t = talleristas().find(function (x) { return x.ci === selAdelanto.value; });
    if (!t) {
      mostrarAlerta(alertaAdelanto, 'Seleccione un tallerista.', 'danger');
      return;
    }
    if (mesesAntiguedad(t.fechaIngreso) < 6) {
      mostrarAlerta(alertaAdelanto, 'No aplica para adelanto. Antigüedad insuficiente.', 'danger');
      return;
    }
    const monto = Number(inputMonto.value);
    if (!monto || monto <= 0) {
      mostrarAlerta(alertaAdelanto, 'Ingrese un monto válido.', 'danger');
      return;
    }
    const adelantos = leer('adelantos');
    adelantos.push({
      id: nuevoId(),
      numero: siguienteNumeroAdelanto(),
      talleristaCI: t.ci,
      monto: monto,
      fecha: new Date().toISOString().slice(0, 10),
      usuario: window.SESION ? window.SESION.usuario : ''
    });
    guardar('adelantos', adelantos);
    inputMonto.value = '';
    mostrarAlerta(alertaAdelanto, 'Adelanto registrado. Se descontará en la próxima liquidación.');
    renderAdelantos();
  });

  window.eliminarAdelanto = function (id) {
    if (!confirm('¿Eliminar este adelanto?')) return;
    guardar('adelantos', leer('adelantos').filter(function (a) { return a.id !== id; }));
    mostrarAlerta(alertaAdelanto, 'Adelanto eliminado.', 'info');
    renderAdelantos();
  };

  // --- Pago del cliente por prenda (Jefe): Cancelado + FechaPago ---
  function renderPagoPrendas() {
    const activos = {};
    leerActivos('pedidos').forEach(function (p) { activos[p.numPedido] = true; });
    const prendas = leer('prendas').filter(function (pr) {
      return activos[pr.numPedido] && !pr.cancelada; // prendas activas y no anuladas
    });
    const clientesMap = (function () { const m={}; leerActivos('clientes').forEach(function(c){ m[c.ci]=c; }); return m; })();
    const term = (inputBuscarPago && inputBuscarPago.value || '').toLowerCase().trim();
    let datos = prendas;
    if (term) {
      datos = prendas.filter(function (pr) {
        const p = pedidoPorNumero(pr.numPedido) || {};
        const c = clientesMap[p.clienteCI] || {};
        return (p.clienteCI||'').toLowerCase().includes(term) || (c.nombre||'').toLowerCase().includes(term);
      });
    }
    document.getElementById('tablaPagoPrendas').innerHTML = datos.map(function (pr) {
      const p = pedidoPorNumero(pr.numPedido) || {};
      return '<tr data-numpedido="' + escapar(pr.numPedido) + '" data-prenda="' + escapar(pr.prenda) + '">' +
        '<td>' + escapar(pr.numPedido) + '</td>' +
        '<td>' + escapar(pr.prenda) + '</td>' +
        '<td>' + escapar(nombreCliente(p.clienteCI)) + '</td>' +
        '<td>' + formatearMoneda(pr.abono) + '</td>' +
        '<td><input type="checkbox" class="form-check-input" data-cancelado' + (pr.cancelado ? ' checked' : '') + '></td>' +
        '<td><input type="date" class="form-control form-control-sm" data-fechapago value="' + escapar(pr.fechaPago || '') + '"></td>' +
        '<td><button class="btn btn-sastreria btn-sm" onclick="guardarPagoPrenda(this)">Guardar</button></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="7" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'No hay prendas activas pendientes de cobro') + '</td></tr>';
  }

  if (inputBuscarPago) inputBuscarPago.addEventListener('input', renderPagoPrendas);

  window.guardarPagoPrenda = function (btn) {
    const fila = btn.closest('tr');
    const numPedido = fila.getAttribute('data-numpedido');
    const prendaNombre = fila.getAttribute('data-prenda');
    const cancelado = fila.querySelector('[data-cancelado]').checked;
    const fechaPago = fila.querySelector('[data-fechapago]').value;
    if (cancelado && !fechaPago) {
      mostrarAlerta(alertaPago, 'Registre la FechaPago cuando marque la prenda como Cancelado.', 'danger');
      return;
    }
    const prendas = leer('prendas');
    const pr = prendas.filter(function (x) { return x.numPedido === numPedido && x.prenda === prendaNombre; })[0];
    if (!pr) {
      mostrarAlerta(alertaPago, 'La prenda ya no existe.', 'danger');
      return;
    }
    pr.cancelado = cancelado;
    pr.fechaPago = cancelado ? fechaPago : '';
    guardar('prendas', prendas);
    mostrarAlerta(alertaPago, 'Pago de la prenda actualizado.');
    renderPagoPrendas();
  };

  // --- Liquidación (REST-02 + cálculo del Total Neto en Bs) ---
  function ponerMetricas(prendas, subtotal, descuento, neto) {
    document.getElementById('liqPrendas').textContent = prendas;
    document.getElementById('liqSubtotal').textContent = formatearMoneda(subtotal);
    document.getElementById('liqAdelantos').textContent = formatearMoneda(descuento);
    document.getElementById('liqNeto').textContent = formatearMoneda(neto);
  }

  btnCalcular.addEventListener('click', function () {
    const ci = selLiq.value;
    const desde = document.getElementById('liqDesde').value;
    const hasta = document.getElementById('liqHasta').value;

    if (!ci) { mostrarAlerta(alertaLiq, 'Seleccione un tallerista.', 'danger'); return; }
    if (!desde || !hasta) { mostrarAlerta(alertaLiq, 'Indique el periodo (desde y hasta).', 'danger'); return; }
    if (desde > hasta) { mostrarAlerta(alertaLiq, 'El rango de fechas es inválido.', 'danger'); return; }

    const trabajos = leer('asignaciones').filter(function (a) {
      return a.talleristaCI === ci &&
        a.estado === 'Concluido' &&
        a.fechaEntregaReal && a.fechaEntregaReal >= desde && a.fechaEntregaReal <= hasta;
    });
    const adelantos = leer('adelantos').filter(function (a) {
      return a.talleristaCI === ci && a.fecha && a.fecha >= desde && a.fecha <= hasta;
    });

    // Detalle con una fila por prenda activa (no cancelada) de cada trabajo concluido.
    const detalle = [];
    trabajos.forEach(function (a) {
      const p = pedidoPorNumero(a.numPedido);
      if (!p) return;
      prendasDePedido(a.numPedido).filter(function (pr) { return !pr.cancelada; }).forEach(function (pr) {
        detalle.push({
          numPedido: a.numPedido,
          prenda: pr.prenda,
          cliente: nombreCliente(p.clienteCI),
          fechaEntregaReal: a.fechaEntregaReal,
          costoConfeccion: Number(a.costoConfeccion) || 0
        });
      });
    });

    const subtotal = detalle.reduce(function (s, d) { return s + d.costoConfeccion; }, 0);
    const descuento = adelantos.reduce(function (s, a) { return s + (Number(a.monto) || 0); }, 0);
    const neto = subtotal - descuento;

    ponerMetricas(detalle.length, subtotal, descuento, neto);

    detalleLiquidaTemp = detalle.slice();
    const renderDetalle = function () {
      const term = (inputBuscarLiq && inputBuscarLiq.value || '').toLowerCase().trim();
      let datos = detalleLiquidaTemp;
      if (term) {
        datos = detalleLiquidaTemp.filter(function (d) {
          const p = pedidoPorNumero(d.numPedido) || {};
          const taller = nombreTallerista(ci);
          const txt = ((d.numPedido||'')+' '+(d.prenda||'')+' '+(d.cliente||'')+' '+(p.clienteCI||'')+' '+taller).toLowerCase();
          return txt.includes(term);
        });
      }
      document.getElementById('tablaDetalleLiquidacion').innerHTML = datos.map(function (d, i) {
        return '<tr>' +
          '<td>' + (i + 1) + '</td>' +
          '<td>' + escapar(d.numPedido) + '</td>' +
          '<td>' + escapar(d.prenda) + '</td>' +
          '<td>' + escapar(d.cliente) + '</td>' +
          '<td>' + escapar(d.fechaEntregaReal || '-') + '</td>' +
          '<td>' + formatearMoneda(d.costoConfeccion) + '</td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="6" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin prendas concluidas en el periodo') + '</td></tr>';
    };
    renderDetalle();
    if (inputBuscarLiq) {
      inputBuscarLiq.removeEventListener('input', renderDetalle);
      inputBuscarLiq.addEventListener('input', renderDetalle);
    }

    liquidacion = {
      talleristaCI: ci,
      trabajos: trabajos.map(function (a) { return a.id; }),
      adelantos: adelantos.map(function (a) { return a.id; })
    };
    btnConfirmar.disabled = detalle.length === 0;

    mostrarAlerta(alertaLiq,
      detalle.length ? 'Liquidación calculada.' : 'No hay prendas concluidas en el periodo.',
      detalle.length ? 'success' : 'warning');
  });

  btnConfirmar.addEventListener('click', function () {
    if (!liquidacion || liquidacion.trabajos.length === 0) return;
    if (!confirm('¿Confirmar la liquidación? Los trabajos pasarán a "Liquidado" y los adelantos del periodo serán descontados.')) return;

    const asignaciones = leer('asignaciones');
    asignaciones.forEach(function (a) {
      if (liquidacion.trabajos.indexOf(a.id) >= 0) a.estado = 'Liquidado';
    });
    guardar('asignaciones', asignaciones);

    const pedidos = leer('pedidos');
    liquidacion.trabajos.forEach(function (id) {
      const a = asignaciones.find(function (x) { return x.id === id; });
      if (!a) return;
      const p = pedidos.find(function (x) { return x.numPedido === a.numPedido; });
      if (p) p.estado = 'Liquidado';
    });
    guardar('pedidos', pedidos);

    guardar('adelantos', leer('adelantos').filter(function (a) {
      return liquidacion.adelantos.indexOf(a.id) === -1;
    }));

    mostrarAlerta(alertaLiq, 'Liquidación registrada correctamente.');
    btnConfirmar.disabled = true;
    liquidacion = null;
    detalleLiquidaTemp = [];
    document.getElementById('tablaDetalleLiquidacion').innerHTML = '';
    ponerMetricas(0, 0, 0, 0);
    if (inputBuscarLiq) inputBuscarLiq.value = '';
    renderAdelantos();
  });

  // Periodo sugerido: mes actual.
  const hoy = new Date();
  const primero = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().slice(0, 10);
  document.getElementById('liqDesde').value = primero;
  document.getElementById('liqHasta').value = hoy.toISOString().slice(0, 10);

  llenarSelectores();
  evaluarAntiguedad();
  renderAdelantos();
  renderPagoPrendas();
  ponerMetricas(0, 0, 0, 0);
})();