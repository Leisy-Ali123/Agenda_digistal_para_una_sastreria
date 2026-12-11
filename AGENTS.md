# AGENTS.md

## Qué es este repo
Agenda Digital "Sastrería Elegante". Dos implementaciones:
- **Prototipo estático** (raíz): `index.html` + `pages/` + `assets/` — corre abriendo `index.html`, datos en `localStorage`.
- **App real para Google Apps Script** en `src/` — se despliega con `clasp`.

La especificación canónica es **`NUEVO.md`** (reemplaza a la antigua `SASTRERIA.md`, que ya no existe). La documentación técnica está en `docs/` (requerimientos, historias de usuario, UML en PlantUML y ASCII, base de datos, interfaces) y el informe en `informe/`.

## Roles del sistema
Solo existen dos roles con login: **Jefe** y **Secretaria**. Los **talleristas NO son usuarios** (LÍM-01): no tienen credenciales ni interfaz; únicamente son registros del catálogo para seguimiento y liquidación.

- **Jefe:** consulta/visualiza las tablas operativas (Clientes; Pedidos y Medidas; Talleristas; Asignación de Trabajos; Finalización) y gestiona Pagos y Liquidaciones (Adelantos + Liquidación), Reportes y Usuarios.
- **Secretaria:** realiza **todo el registro del sistema**: captura y actualización de Clientes y Medidas; Toma de Pedidos (incluye la asignación inicial); Registro de Finalización de Trabajos.

En el prototipo, la Secretaria se crea desde el módulo Usuarios del Jefe: el primer arranque crea automáticamente el admin Jefe y, a partir de ahí, el Jefe crea el usuario de la Secretaria en `pages/jefe/usuarios.html`. En la app de Apps Script la pantalla de Usuarios es `src/Usuarios.html` + `src/Usuarios.gs`.

## src/ (Google Apps Script)
- `src/` es el `rootDir` de clasp (contiene `appsscript.json`). Usar `clasp push` desde `src/` o configurar `.clasp.json` con `"rootDir": "src"`.
- Persistencia = Google Sheets, **nueve hojas**: `USUARIOS`, `CLIENTES`, `PEDIDOS`, `PRENDAS`, `MEDIDAS`, `TALLERISTAS`, `ASIGNACIONES`, `ADELANTOS`, `SESIONES`. Los encabezados van en la fila 1 y `Db.gs` los normaliza a minúsculas.
- **Modelo por prenda:** cada pedido lleva 1, 2 o las 3 prendas del catálogo (`Traje`, `Chaleco`, `Pantalón`). Las prendas viven en la hoja `PRENDAS` (campos `Cancelada`, `Abono`, `Cancelado`, `FechaPago`); `PEDIDOS` ya **no** tiene columna `Prenda`. `MEDIDAS` tiene **una fila por (NumPedido, Prenda)** con las medidas relevantes de cada prenda (las no aplicables en blanco). `ADELANTOS` incluye la columna `Numero` (correlativo `AD-0001`, `AD-0002`, ...), montos en **Bs**.
- Tras el primer push, **ejecutar la función `setup()` una vez** en el editor de Apps Script para crear las hojas. `setup()` genera **contraseñas temporales aleatorias** que se muestran **una sola vez** en el log (no hay credenciales demo hardcodeadas).
- Enrutado de páginas: `Code.gs` `doGet(e)` con parámetro `?page=`; vistas en `src/*.html`, lógica servidor en `src/*.gs`.
- Seguridad: `Seguridad.gs` implementa hash SHA-256 + salt único por usuario + 1000 iteraciones, login validado solo en servidor con mensaje genérico, token de sesión en `SESIONES` con expiración de 8 horas y autorización por rol tanto en el enrutado como en cada operación de servidor. La Web App no es anónima.
- Parciales HTML compartidos con `<?!= include('Navbar') ?>` y `<?!= include('CSS') ?>`.
- Navegación entre páginas debe usar `getAppUrl()` (ScriptApp.getService().getUrl()); no usar rutas relativas simples (la app corre en iframe).

## Reglas de negocio (aplicar en servidor)
- **REST-01:** adelantos solo si antigüedad del tallerista ≥ 6 meses (desde `FechaIngreso`); en caso contrario bloquear con: *"No aplica para adelanto. Antigüedad insuficiente."* Cada adelanto recibe **número correlativo** (`AD-0001`, ...) y su **monto en Bs**.
- **REST-02:** para la liquidación solo cuentan las asignaciones **"Concluido"** con `FechaEntregaReal` dentro del periodo **y cuya prenda NO esté cancelada** (las prendas `Canceladas` se excluyen y no participan en la liquidación). El detalle lista **una fila por prenda**.
- **MON-01:** toda la información monetaria (costos de confección, abonos del cliente, adelantos, liquidaciones) se expresa en **Bolivianos (Bs)**.
- **Pago del cliente por prenda:** la Secretaria registra la prenda `Cancelada` (anulada) y el `Abono (Bs)` en la toma de pedido; el Jefe marca `Cancelado` (cliente pagó el total) y `FechaPago` en Pagos. Una prenda cancelada no puede cobrarse.
- Cálculo: `TotalNeto (Bs) = Σ(CostoConfeccion por prenda NO cancelada de asignaciones Concluido con FechaEntregaReal en el periodo) − Σ(Adelantos registrados en el periodo)`.

## Estados (badges Bootstrap)
`Pendiente` = warning, `Asignado` = info, `Concluido` = success, `Liquidado` = secondary.

## Informe (informe/informe.tex)
- Compilar con pdfLaTeX/XeLaTeX o subir a Overleaf. No hay LaTeX instalado en esta máquina.
- Antes de compilar, exportar `docs/diagramas/*.puml` a PNG dentro de `informe/figuras/` con los nombres esperados (`casos_uso.png`, `clases.png`, `secuencia_login.png`, `actividades.png`, `componentes.png`).

## Convenciones
- Idioma del dominio y de la UI: español.
- Colores institucionales: café (`#8B4513`) y naranja (`#E67E22`).
- Componentes UI: Bootstrap 5.3 por CDN (`navbar`, `card`, `table-responsive`, `modal`, `badge`).