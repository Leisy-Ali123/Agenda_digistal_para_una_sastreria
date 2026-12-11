# 5. DISEÑO DE INTERFACES (ARTE ASCII)

Interfaz en español con **Bootstrap 5.3** y colores institucionales café (`#8B4513`) y naranja (`#E67E22`). Los estados se muestran con *badges*: **Pendiente** = warning, **Asignado** = info, **Concluido** = success, **Liquidado** = secondary.

Solo existen las interfaces del **Jefe** y la **Secretaria**. No existe panel para talleristas (LÍM-01).

> 🔍 **Búsqueda en tablas:** todas las tablas de consulta incluyen un campo `Buscar` que filtra en tiempo real las filas; **clientes** por `CI` o `Nombre` y **talleristas** por `CI` o `Nombre`. Disponible para el **Jefe** y la **Secretaria** (CU-09).

## 5.1 Pantalla de Login

```
+---------------------------------------------------+
|                                                   |
|        +---------------------------------+        |
|        |   🧵 SASTRERÍA - LOGIN          |        |
|        |   (Inicie sesión para continuar) |        |
|        |                                 |        |
|        |  Usuario:  [_______________]    |        |
|        |  Contraseña:[_______________]    |        |
|        |                                 |        |
|        |      [   INGRESAR   ]           |        |
|        +---------------------------------+        |
|                                                   |
|  (Error): "Usuario o contraseña incorrectos"      |
+---------------------------------------------------+
```

## 5.2 Dashboard del Jefe (7 módulos)

```
+---------------------------------------------------+
| 🧵 Sastrería Elegante — Jefe         [Salir]      |
+---------------------------------------------------+
|  MENÚ PRINCIPAL                                   |
|                                                   |
| +----------------+ +----------------+ +----------+ |
| | 1. CLIENTES    | | 2. PEDIDOS Y   | |3. TALLERI-| |
| |                | |    MEDIDAS     | |  STAS     | |
| +----------------+ +----------------+ +----------+ |
| +----------------+ +----------------+ +----------+ |
| | 4. ASIGNACIÓN  | | 5. PAGOS Y     | |6. REPORTE-| |
| |    DE TRABAJOS | |    LIQUIDACIÓN | |  S        | |
| +----------------+ +----------------+ +----------+ |
| +----------------+                                |
| | 7. USUARIOS   |                                |
| +----------------+                                |
|                                                   |
|  Consulta de las tablas operativas y gestión de  |
|  pagos/liquidaciones, reportes y usuarios.       |
+---------------------------------------------------+
```

## 5.3 Dashboard de la Secretaria (3 módulos)

```
+---------------------------------------------------+
| 🧵 Sastrería Elegante — Secretaria    [Salir]     |
+---------------------------------------------------+
|  CAPTURA OPERATIVA DIARIA                         |
|                                                   |
| +----------------+ +----------------+ +----------+ |
| | 1. CAPTURA DE | | 2. TOMA DE     | |3. REGISTRO| |
| |  CLIENTES Y   | |  PEDIDOS (incl.| |  DE FINA- | |
| |  MEDIDAS      | |  asignación    | |  LIZACIÓN | |
| |               | |  inicial)      | |  TRABAJOS | |
| +----------------+ +----------------+ +----------+ |
|                                                   |
|  Sin acceso a pagos, liquidaciones, reportes      |
|  ni usuarios.                                     |
+---------------------------------------------------+
```

## 5.4 Gestión de Clientes (la Secretaria registra; el Jefe consulta)

```
+---------------------------------------------------+
| 🧵 Sastrería — Clientes                [Volver]   |
+---------------------------------------------------+
|  CLIENTES                                         |
|  +---------------------------------------------+  |
|  | CI:        [________]  Nombre: [________]   |  |
|  | Celular:   [________]  Dirección:[________] |  |
|  |                               [ Guardar ]   |  |
|  +---------------------------------------------+  |
|                                                   |
|  🔍 Buscar cliente (CI o Nombre): [________]       |
|  # | CI        | Nombre      | Celular  | Dir | Acciones |
|  ---|----------|-------------|----------|-----|----------|
|  1  |1234567-8 | Juan Pérez  | 999-111  | Av. | [Editar][Baja] |
|  2  |7654321-0 | Ana Ruiz    | 988-222  | Jr. | [Editar][Baja] |
|                                                   |
|  ➜ La Secretaria registra, actualiza y da de     |
|    baja (lógica, Activo = No); el Jefe solo      |
|    visualiza/consulta la tabla.                  |
+---------------------------------------------------+
```

## 5.5 Pedidos + Medidas por Prenda

```
+---------------------------------------------------+
| 🧵 Sastrería — Pedidos                 [Volver]   |
+---------------------------------------------------+
|  NUEVO PEDIDO                                     |
|  +---------------------------------------------+  |
|  | Nº Pedido:  [P-010]   Cliente (CI):[123…v] |  |
|  | Prendas:    (x) Traje   ( ) Chaleco         |  |
|  |             (x) Pantalón                    |  |
|  |             (1 a 3; el traje completo =     |  |
|  |              las 3 prendas)                 |  |
|  | Fecha Pedido:[2026-10-01]                   |  |
|  | Fecha Entrega:[2026-10-15]                  |  |
|  | Abono (Bs): [200]  (lo que deja el cliente  |  |
|  |             por adelantado)                 |  |
|  |                              [ GUARDAR ]    |  |
|  +---------------------------------------------+  |
|                                                   |
|  🔍 Buscar cliente (CI o Nombre): [________]       |
|  # | Nº Pedido | Prendas         | Cliente | F.Entrega | Estado | Medidas |
|  ---|-----------|-----------------|---------|-----------|--------|---------|
|  1  | P-010     | Traje, Pantalón | Juan P. |2026-10-15 |[Pend]  |[1/2]    |
|  2  | P-011     | Traje, Chaleco, | Ana R.  |2026-10-18 |[Asign] |[3/3]    |
|     |           | Pantalón        |         |           |        |         |
|                                                   |
+---------------------------------------------------+
        MODAL DE MEDIDAS POR PRENDA (Bootstrap modal-lg)
        +----------------------------------------+
        | Medidas de P-010                    [X]|
        | ---------------------------------     |
        |  ── Prenda: TRAJE ──                  |
        |  Pecho:[95] Cintura:[80] Cadera:[98]  |
        |  Largo:[70] Hombro:[44] Manga:[62]    |
        |  Cuello:[39]                          |
        |  ── Prenda: PANTALÓN ──               |
        |  Cintura:[82] Cadera:[100] Largo:[105]|
        |  Observaciones:[Entallado al cuerpo ] |
        |                              [Guardar]|
        +----------------------------------------+

  ➜ Las medidas se registran POR CADA PRENDA del pedido.
    Medidas relevantes: Traje (Pecho, Hombro, Manga, Cuello,
    Cintura, Cadera, Largo); Chaleco (sin cuello/manga);
    Pantalón (Cintura, Cadera, Largo).
  ➜ Pago por prenda: `Cancelada` (Sí/No: prenda anulada),
    `Abono` (Bs: lo que el cliente dejó por adelantado),
    `Cancelado` (Sí/No: el cliente ya pagó el total) y
    `FechaPago`. La Secretaria registra Abono y cancelaciones;
    el Jefe marca Cancelado y FechaPago en Pagos.

  ➜ Detalle/consulta de cada prenda del pedido:
    # | Prenda   | Cancelada | Abono (Bs) | Cancelado | FechaPago
    --|----------|-----------|------------|-----------|----------
    1 | Traje    | No        | 100        | No        | —
    2 | Pantalón | No        | 100        | Sí        | 2026-10-15
```

## 5.6 Catálogo de Talleristas (Jefe)

```
+---------------------------------------------------+
| 🧵 Sastrería — Talleristas             [Volver]   |
+---------------------------------------------------+
|  CATÁLOGO DE TALLERISTAS (no son usuarios)        |
|  +---------------------------------------------+  |
|  | CI:[8765432-1] Nombre:[María López___]      |  |
|  | Celular:[988-777-666]                      |  |
|  | Fecha de Ingreso:[2025-03-10]              |  |
|  | Costo Confección:[150]     [ Guardar ]     |  |
|  +---------------------------------------------+  |
|                                                   |
|  🔍 Buscar tallerista (CI o Nombre): [______]      |
|  # | CI        | Nombre    | Celular  | Ingreso   | Costo | Activo | Antigüedad |
|  ---|----------|-----------|----------|-----------|-------|--------|------------|
|  1  |8765432-1 | María López|988-777   |2025-03-10 | 150   | Sí     | 1 año 7 m  |
|  2  |1122334-5 | Pedro Ruiz |977-666   |2026-06-01 | 140   | Sí     | 4 meses    |
|                                                   |
+---------------------------------------------------+
```

## 5.7 Asignación de Trabajos (Secretaria: asignación inicial / Jefe: consulta)

```
+---------------------------------------------------+
| 🧵 Sastrería — Asignación de Trabajos [Volver]    |
+---------------------------------------------------+
|  ASIGNAR PEDIDO                                   |
|  +---------------------------------------------+  |
|  | Pedido no asignado:  [P-010 — Traje (Juan) v]|  |
|  | Tallerista:          [María López (8765432-1)v]|
|  | Costo de confección: [150]                   |  |
|  |                             [ Asignar ]      |  |
|  +---------------------------------------------+  |
|                                                   |
|  🔍 Buscar (cliente o tallerista): [______]        |
|  # | Nº Pedido | Prenda | Tallerista | Estado | F.Entrega Real |
|  ---|-----------|--------|------------|--------|---------------|
|  1  | P-010     | Traje  | María L.   |[Asign] | —             |
|  2  | P-011     | Pantalón| Pedro R.  |[Asign] | —             |
|                                                   |
|  ➜ La asignación inicial la realiza la Secretaria;|
|    el Jefe solo la visualiza/consulta. El registro|
|    guarda el costo y habilita el seguimiento de la|
|    confección.                                   |
+---------------------------------------------------+
```

## 5.8 Pagos y Liquidaciones (Jefe)

```
+---------------------------------------------------+
| 🧵 Sastrería — Pagos y Liquidaciones   [Volver]   |
+---------------------------------------------------+
|  Tallerista: [María López v]   Periodo: [oct-2026]|
+---------------------------------------------------+
|  ADELANTOS (REST-01)                              |
|  🔍 Buscar tallerista (CI o Nombre): [______]      |
|  +---------------------------------------------+  |
|  | Antigüedad: 1 año 7 meses  → Adelanto       |  |
|  | Monto (Bs): [300]          [ Registrar ]    |  |
|  +---------------------------------------------+  |
|  # | Nº Adelanto | Tallerista | Monto (Bs) | Fecha      | Usuario |
|  ---|-------------|------------|------------|------------|---------|
|  1  | AD-0001     | María López| 300        |2026-10-05  | jefe    |
|                                                   |
|  ➜ Si la antigüedad fuera < 6 meses:             |
|    "No aplica para adelanto. Antigüedad          |
|     insuficiente." (campo bloqueado)             |
+---------------------------------------------------+
|  PAGO TOTAL DEL CLIENTE POR PRENDA (Jefe)        |
|  🔍 Buscar cliente (CI o Nombre): [________]       |
|  +---------------------------------------------+  |
|  | # | Nº Ped. | Prenda  | Cliente | Cancelado| FechaPago |
|  |---|---------|---------|---------|----------|-----------|
|  | 1 | P-010   | Traje   | Juan P. |   [x]    |[2026-10-15]|
|  | 2 | P-010   | Pantalón| Juan P. |   [ ]    |[          ]|
|  +---------------------------------------------+  |
|  ➜ El Jefe marca Cancelado (el cliente pagó el  |
|    total) y registra la FechaPago de cada prenda.|
+---------------------------------------------------+
|  LIQUIDACIÓN (REST-02)                           |
|  🔍 Buscar cliente o tallerista: [________]        |
|  +---------------------------------------------+  |
|  | # | Nº Ped. | Prenda | Cliente | F.Entrega | Costo |
|  |---|---------|--------|---------|-----------|-------|
|  | 1 | P-008   | Traje  | L. Díaz |2026-10-02 |  150  |
|  | 2 | P-009   | Chaleco| R. Soto |2026-10-05 |  120  |
|  |---------------------------------------------|  |
|  | Prendas producidas: 2                        |  |
|  | Subtotal a cancelar (Bs):           270.00   |  |
|  | Descuento por adelantos (Bs):      -300.00   |  |
|  | Saldo Neto a Pagar (Bs):             -30.00  |  |
|  |                              [ CONFIRMAR    |  |
|  |                                LIQUIDACIÓN ] |  |
|  +---------------------------------------------+  |
|  ➜ Al confirmar, los trabajos pasan a estado    |
|    "Liquidado" (badge secondary). Los montos    |
|    se expresan en Bs (MON-01).                  |
+---------------------------------------------------+
```

## 5.9 Registro de Finalización de Trabajos (Secretaria)

```
+---------------------------------------------------+
| 🧵 Sastrería — Registro de Finalización [Volver]  |
+---------------------------------------------------+
|  TRABAJOS EN CONFECCIÓN                           |
|  🔍 Buscar (cliente o tallerista): [______]        |
|  # | Nº Pedido | Prenda | Tallerista | Estado | F.Entrega Real | Acción |
|  ---|-----------|--------|------------|--------|----------------|--------|
|  1  | P-010     | Traje  | María L.   |[Asign] | [2026-10-14   ]|[FINALIZAR]|
|  2  | P-011     | Pantalón| Pedro R.  |[Asign] | [              ]|[FINALIZAR]|
|                                                   |
|  ➜ Al confirmar, la asignación pasa a "Concluido"|
|    (badge success) y queda habilitada para la    |
|    liquidación del Jefe.                         |
+---------------------------------------------------+
```

## 5.10 Reportes (Jefe)

```
+---------------------------------------------------+
| 🧵 Sastrería — Reportes                [Volver]   |
+---------------------------------------------------+
|  +-----------+ +-----------+ +-------------+      |
|  | Clientes  | | Pedidos   | | Talleristas |      |
|  |    12     | |    20     | |     5       |      |
|  +-----------+ +-----------+ +-------------+      |
|  +-----------+ +-----------+                     |
|  | Asignaciones| Pagado en |                     |
|  |    18      | periodo   |                     |
|  |            |  Bs 1,250  |                     |
|  +-----------+ +-----------+                     |
|                                                   |
|  Pedidos por Estado:                             |
|  Estado     | Cantidad                           |
|  Pendiente  |    8     (badge warning)           |
|  Asignado   |    7     (badge info)              |
|  Concluido  |    3     (badge success)           |
|  Liquidado  |    2     (badge secondary)         |
|                                                   |
|  Montos liquidados por tallerista (periodo):     |
|  Tallerista | Prendas | Total Neto              |
|  María L.   |   5     |  Bs 450.00              |
|  Pedro R.   |   3     |  Bs 120.00              |
+---------------------------------------------------+
```

## 5.11 Gestión de Usuarios (solo Jefe)

```
+---------------------------------------------------+
| 🧵 Sastrería — Gestión de Usuarios     [Volver]   |
+---------------------------------------------------+
|  NUEVO USUARIO                                    |
|  +---------------------------------------------+  |
|  | Nombre:   [______________________]          |  |
|  | Usuario:  [_____________]                   |  |
|  | Rol:      [Jefe v / Secretaria]             |  |
|  | Contraseña:[_____________]                  |  |
|  |                               [ Crear ]    |  |
|  +---------------------------------------------+  |
|                                                   |
|  # | Usuario | Nombre    | Rol       | Estado | Acciones |
|  ---|---------|-----------|-----------|--------|----------|
|  1  | admin   | —         | Jefe      | Activo | [Desactivar][Rest. contraseña] |
|  2  | secre   | —         | Secretaria| Activo | [Desactivar][Rest. contraseña] |
|  3  | maria   | María L.  | Secretaria| Inact. | [Activar]  [Rest. contraseña] |
|                                                   |
|  ➜ Módulo exclusivo del Jefe: crea usuarios      |
|    (rol Jefe o Secretaria), los activa/desactiva |
|    y restablece contraseñas (hash + salt).       |
|  ➜ La Secretaria no ve este módulo.              |
|  ➜ En el prototipo, el primer arranque crea el   |
|    admin Jefe automáticamente y aquí el Jefe     |
|    crea el usuario de la Secretaria.             |
+---------------------------------------------------+
```