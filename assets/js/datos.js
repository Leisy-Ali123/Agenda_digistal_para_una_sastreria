// datos.js - Acceso a localStorage (modelo de datos del prototipo) y utilidades.

const SAS_CLAVES = {
  usuarios: 'sas_usuarios',
  clientes: 'sas_clientes',
  pedidos: 'sas_pedidos',
  prendas: 'sas_prendas',
  medidas: 'sas_medidas',
  talleristas: 'sas_talleristas',
  asignaciones: 'sas_asignaciones',
  adelantos: 'sas_adelantos'
};

function _claveSas(nombre) {
  return SAS_CLAVES[nombre] || nombre;
}

// Lee una colección completa.
function leer(nombre) {
  try {
    return JSON.parse(localStorage.getItem(_claveSas(nombre)) || '[]');
  } catch (e) {
    return [];
  }
}

// Guarda una colección completa.
function guardar(nombre, valor) {
  localStorage.setItem(_claveSas(nombre), JSON.stringify(valor));
}

// Solo registros con baja lógica distinta de false.
function leerActivos(nombre) {
  return leer(nombre).filter(function (x) { return x.activo !== false; });
}

// Identificador único simple.
function nuevoId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

// Escapa texto para inyección segura en HTML.
function escapar(valor) {
  return String(valor == null ? '' : valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Formatea un monto como "Bs 1,234.50" (MON-01).
function formatearMoneda(n) {
  const num = Number(n) || 0;
  return 'Bs ' + num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Badge según el estado del sistema.
function badgeEstado(estado) {
  const mapa = {
    'Pendiente': 'warning',
    'Asignado': 'info',
    'Concluido': 'success',
    'Liquidado': 'secondary'
  };
  const clase = mapa[estado] || 'secondary';
  return '<span class="badge bg-' + clase + '">' + escapar(estado || '-') + '</span>';
}

// Antigüedad en meses completos desde una fecha de ingreso.
function mesesAntiguedad(fechaIngreso) {
  if (!fechaIngreso) return 0;
  const ingreso = new Date(fechaIngreso + 'T00:00:00');
  if (isNaN(ingreso.getTime())) return 0;
  const hoy = new Date();
  let meses = (hoy.getFullYear() - ingreso.getFullYear()) * 12 + (hoy.getMonth() - ingreso.getMonth());
  if (hoy.getDate() < ingreso.getDate()) meses--;
  return Math.max(0, meses);
}

// Muestra una alerta temporal en un elemento.
function mostrarAlerta(el, mensaje, tipo) {
  if (!el) return;
  el.textContent = mensaje;
  el.className = 'alert alert-' + (tipo || 'success');
  el.classList.remove('d-none');
  clearTimeout(el._sasTimer);
  el._sasTimer = setTimeout(function () { el.classList.add('d-none'); }, 4500);
}

// Utilidades de relación entre registros.
function nombreCliente(ci) {
  const c = leer('clientes').find(function (x) { return x.ci === ci; });
  return c ? c.nombre : (ci || '-');
}
function nombreTallerista(ci) {
  const t = leer('talleristas').find(function (x) { return x.ci === ci; });
  return t ? t.nombre : (ci || '-');
}
function pedidoPorNumero(num) {
  return leer('pedidos').find(function (x) { return x.numPedido === num; }) || null;
}

// --- Modelo de datos: prendas y medidas por prenda (NUEVO.md) ---

// Filas de la colección `prendas` de un pedido.
function prendasDePedido(numPedido) {
  return leer('prendas').filter(function (pr) { return pr.numPedido === numPedido; });
}

// Nombres de las prendas del pedido unidos con ", "; las anuladas llevan "(cancelada)".
function prendasTexto(numPedido) {
  return prendasDePedido(numPedido).map(function (pr) {
    return pr.cancelada ? (pr.prenda + ' (cancelada)') : pr.prenda;
  }).join(', ');
}

// Fila de medidas de una prenda concreta de un pedido.
function medidasDePrenda(numPedido, prenda) {
  return leer('medidas').find(function (m) {
    return m.numPedido === numPedido && m.prenda === prenda;
  }) || null;
}

// Siguiente número correlativo de adelanto (AD-0001, AD-0002, ...).
function siguienteNumeroAdelanto() {
  var max = 0;
  leer('adelantos').forEach(function (a) {
    var m = String(a.numero || '').match(/^AD-(\d+)$/);
    if (m) max = Math.max(max, Number(m[1]));
  });
  return 'AD-' + ('0000' + (max + 1)).slice(-4);
}

// Migra pedidos del modelo antiguo (campo único `prenda`) al nuevo (colección `prendas`).
// Crea una fila por pedido en `prendas`, normaliza sus medidas por prenda y elimina el campo `prenda`.
function migrarPrendasLegacy() {
  if (localStorage.getItem(SAS_CLAVES.prendas)) return; // ya existe la colección
  const pedidos = leer('pedidos');
  if (!pedidos.some(function (p) { return p['prenda']; })) return; // nada que migrar
  const medidas = leer('medidas');
  const prendas = [];
  const medidasNuevas = medidas.filter(function (m) { return m['prenda']; }); // ya normalizadas
  pedidos.forEach(function (p) {
    const prendaAntigua = p['prenda'];
    if (!prendaAntigua) return;
    const med = medidas.find(function (m) { return m.numPedido === p.numPedido && !m['prenda']; }) || {};
    prendas.push({
      id: nuevoId(),
      numPedido: p.numPedido,
      prenda: prendaAntigua,
      cancelada: false,
      abono: 0,
      cancelado: false,
      fechaPago: ''
    });
    medidasNuevas.push({
      id: nuevoId(),
      numPedido: p.numPedido,
      prenda: prendaAntigua,
      pecho: med.pecho || '', cintura: med.cintura || '', cadera: med.cadera || '',
      largo: med.largo || '', hombro: med.hombro || '', manga: med.manga || '',
      cuello: med.cuello || '', observaciones: med.observaciones || ''
    });
    delete p['prenda'];
  });
  guardar('prendas', prendas);
  guardar('medidas', medidasNuevas);
  guardar('pedidos', pedidos);
}
migrarPrendasLegacy();
