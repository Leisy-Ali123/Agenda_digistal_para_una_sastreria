// reportes.js - Panel de reportes con totales desde localStorage.
(function () {
  const cont = document.getElementById('cards');
  if (!cont) return;

  const clientes = leerActivos('clientes');
  const pedidos = leerActivos('pedidos');
  const talleristas = leerActivos('talleristas');
  const asignaciones = leer('asignaciones');
  const adelantos = leer('adelantos');

  const activos = {};
  pedidos.forEach(function (p) { activos[p.numPedido] = true; });
  const prendas = leer('prendas').filter(function (pr) {
    return activos[pr.numPedido] && !pr.cancelada; // prendas activas y no anuladas
  });

  const concluidos = asignaciones.filter(function (a) { return a.estado === 'Concluido'; }).length;
  const liquidados = asignaciones.filter(function (a) { return a.estado === 'Liquidado'; }).length;
  const totalAdelantos = adelantos.reduce(function (s, a) { return s + (Number(a.monto) || 0); }, 0);

  function tarjeta(titulo, valor, clase) {
    return '<div class="col-md-4 col-lg-2">' +
      '<div class="card text-center shadow-sm p-3">' +
      '<h6 class="text-muted mb-1">' + titulo + '</h6>' +
      '<h3 class="' + (clase || 'text-sastreria') + ' mb-0">' + valor + '</h3>' +
      '</div></div>';
  }

  cont.innerHTML =
    tarjeta('Clientes', clientes.length) +
    tarjeta('Pedidos', pedidos.length) +
    tarjeta('Prendas', prendas.length) +
    tarjeta('Talleristas', talleristas.length) +
    tarjeta('Concluidos', concluidos, 'text-success') +
    tarjeta('Liquidados', liquidados, 'text-secondary') +
    tarjeta('Adelantos', formatearMoneda(totalAdelantos), 'text-naranja');

  const estados = ['Pendiente', 'Asignado', 'Concluido', 'Liquidado'];
  const inputBuscarPedidosEstado = document.getElementById('buscarPedidosEstado');
  const renderEstados = function () {
    const term = (inputBuscarPedidosEstado && inputBuscarPedidosEstado.value || '').toLowerCase().trim();
    const clientesMap = (function () { const m={}; leerActivos('clientes').forEach(function(c){ m[c.ci]=c; }); return m; })();
    let datos = pedidos.slice();
    if (term) {
      datos = pedidos.filter(function (p) {
        const c = clientesMap[p.clienteCI] || {};
        const txt = ((p.numPedido||'')+' '+(p.clienteCI||'')+' '+(c.nombre||'')+' '+(p.estado||'')).toLowerCase();
        return txt.includes(term);
      });
    }
    document.getElementById('tablaEstados').innerHTML = datos.map(function (p, i) {
      return '<tr>' +
        '<td>' + (i+1) + '</td>' +
        '<td>' + escapar(p.numPedido) + '</td>' +
        '<td>' + escapar(nombreCliente(p.clienteCI)) + '</td>' +
        '<td>' + badgeEstado(p.estado) + '</td>' +
        '<td>' + escapar(prendasTexto(p.numPedido) || '-') + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="5" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin datos') + '</td></tr>';
  };
  if (inputBuscarPedidosEstado) inputBuscarPedidosEstado.addEventListener('input', renderEstados);
  renderEstados();

  const inputBuscarMontos = document.getElementById('buscarMontosTallerista');
  const renderMontos = function () {
    const term = (inputBuscarMontos && inputBuscarMontos.value || '').toLowerCase().trim();
    let datos = talleristas.slice();
    if (term) {
      datos = talleristas.filter(function (t) {
        return (t.ci||'').toLowerCase().includes(term) || (t.nombre||'').toLowerCase().includes(term);
      });
    }
    document.getElementById('tablaTalleristas').innerHTML = datos.map(function (t) {
      const mis = asignaciones.filter(function (a) { return a.talleristaCI === t.ci; });
      const concluidosT = mis.filter(function (a) { return a.estado === 'Concluido'; });
      const liquidadosT = mis.filter(function (a) { return a.estado === 'Liquidado'; });
      const totalConcluido = concluidosT.reduce(function (s, a) { return s + (Number(a.costoConfeccion) || 0); }, 0);
      const adel = adelantos.filter(function (a) { return a.talleristaCI === t.ci; })
        .reduce(function (s, a) { return s + (Number(a.monto) || 0); }, 0);
      return '<tr>' +
        '<td>' + escapar(t.nombre) + '</td>' +
        '<td>' + concluidosT.length + '</td>' +
        '<td>' + liquidadosT.length + '</td>' +
        '<td>' + formatearMoneda(totalConcluido) + '</td>' +
        '<td>' + formatearMoneda(adel) + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="5" class="text-center">' + (term ? 'Sin resultados para "' + term + '"' : 'Sin talleristas') + '</td></tr>';
  };
  if (inputBuscarMontos) inputBuscarMontos.addEventListener('input', renderMontos);
  renderMontos();
})();
