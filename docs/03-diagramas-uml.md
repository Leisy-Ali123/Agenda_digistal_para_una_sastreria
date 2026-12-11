# 3. DIAGRAMAS UML (ARTE ASCII)

Versiones ASCII coherentes con los `.puml` de `docs/diagramas/` y con el spec canónico `NUEVO.md`.

Actores del sistema: **Jefe** y **Secretaria**. Los talleristas NO son actores (LÍM-01). El **Jefe** consulta/visualiza las tablas operativas y gestiona **Pagos/Liquidaciones**, **Reportes** y **Usuarios**; la **Secretaria** ejecuta **todo el registro** (clientes y medidas, pedidos, asignación inicial y finalización).

## 3.1 Diagrama de Casos de Uso

```
+----------------------------+
|    AGENDA DIGITAL          |
|     "SASTRERÍA ELEGANTE"   |
+----------------------------+
          |
+-------------------+        |        +-------------------+
|       JEFE        |        |        |    SECRETARIA     |
| (consulta/visual- |        |        | (realiza TODO el  |
|  iza las tablas   |        |        |  registro: clien- |
|  operativas y     |        |        |  tes y medidas,   |
|  gestiona pagos,  |        |        |  pedidos, asigna- |
|  reportes y       |        |        |  ción inicial y   |
|  usuarios)        |        |        |  finalización)    |
+--------+----------+        |        +--------+---------+
         |                   |                 |
         | (CU-01) Autenticación de Usuario <--------------+
         |                   |                 |
         | (CU-02) Registrar Pedido y Medidas <------------+
         |                   |                 |
         | (CU-03) Asignar Trabajo a Tallerista <----------+
         |                   |                 |
         | (CU-09) Buscar Cliente y Tallerista <-----------+
         |                   |                 |
         | (CU-06) Registrar Finalización de Trabajos <----+
         |                   |                 |
         | (CU-04) Solicitar y Aprobar Adelanto    [Jefe]
         | (CU-05) Liquidar Pagos por Tallerista   [Jefe]
         | (CU-07) Consultar Reportes              [Jefe]
         | (CU-08) Gestionar Usuarios              [Jefe]
         |                   |
         +------+------------+-----+---------------+
                |            |                   |
         +------v---+   +----v----+        +-----v------+
         | CU-04   |   | CU-01   |        | CU-02      |
         | (restric.|   | ~Abarca~|        | ~Abarca~   |
         | REST-01)|   | CU-05   |        | CU-03      |
         +----------+   +---------+        +------------+

   Nota: CU-01 es prerrequisito (<<include>>) del resto de los casos de uso.
   Los CU de registro (CU-02, CU-03 y CU-06) los ejecuta la Secretaria.
   CU-02 selecciona 1 a 3 prendas (Traje, Chaleco, Pantalón), registra las
   medidas por cada prenda y el Abono (Bs); la prenda puede quedar Cancelada
   (Secretaria) y el Jefe marca Cancelado (pago total) y FechaPago en Pagos.
   CU-04 evalúa REST-01 (antigüedad >= 6 meses) y asigna al adelanto un número
   correlativo (AD-0001) con monto en Bs; CU-05 aplica REST-02 (solo
   "Concluido" con FechaEntregaReal y prenda no cancelada); ambos, junto con
   CU-07 (Reportes) y CU-08 (Gestión de Usuarios), son exclusivos del Jefe.
   CU-09 permite buscar clientes y talleristas en las tablas (por CI o
   Nombre); es una capacidad transversal disponible para el Jefe y la
   Secretaria.
```

### 3.1.1 Texto de los casos de uso clave

**CU-02 — Registrar Pedido y Medidas:** el actor selecciona **1, 2 o las 3 prendas** del catálogo (`Traje`, `Chaleco`, `Pantalón`; el traje completo son las 3) y registra **las medidas por cada prenda** (solo las aplicables a cada una). En la toma de pedido la **Secretaria** registra el **`Abono` (Bs)** que el cliente deja por adelantado y puede marcar la prenda como **`Cancelada`** (prenda anulada: no se confecciona ni se liquida). Cuando el cliente paga el total, el **Jefe** marca **`Cancelado`** (pago total) y registra la **`FechaPago`** en el módulo de Pagos.

**CU-04 — Solicitar y Aprobar Adelanto:** el Jefe entra a **Pagos → Adelantos**, selecciona el tallerista y el sistema verifica la antigüedad (REST-01). Si es ≥ 6 meses, habilita el **monto en Bs**; al guardar, el sistema asigna un **número de adelanto correlativo** (`AD-0001`, `AD-0002`, ...) y registra el adelanto en la hoja `ADELANTOS`. Si la antigüedad es < 6 meses, bloquea con *"No aplica para adelanto. Antigüedad insuficiente."*

**CU-09 — Buscar Cliente y Tallerista en las Tablas:** capacidad transversal de la interfaz (Jefe y Secretaria): desde cualquier tabla de consulta (Clientes, Pedidos y Medidas, Talleristas, Asignación de Trabajos, Finalización, Pagos y Liquidaciones y Reportes) se filtra en tiempo real por `CI` o `Nombre` para localizar un cliente o un tallerista sin recorrer toda la lista.

## 3.2 Diagrama de Clases

```
+------------------+          +------------------+          +------------------+
|     Usuario      |          |     Cliente      |          |     Pedido       |
+------------------+          +------------------+          +------------------+
| -id              |          | -id              | 1       *| -id              |
| -nombre          |          | -ci              |---------| -numPedido       |
| -usuario         |          | -nombre          |          | -clienteCI       |
| -claveHash       |          | -celular         |          | -fechaPedido     |
| -salt            |          | -direccion       |          | -fechaEntrega    |
| -rol             |          | -activo          |          | -estado          |
| -activo          |          +------------------+          | -activo          |
+------------------+                                      +--------+---------+
          |                                                        |
          |                                                        | 1
          v                                                        | 1..3
+------------------+        +------------------+        +------------------+
|     Adelanto     |        |     Medida       |        |     Prenda       |
+------------------+        +------------------+        +------------------+
| -id              |        | -id              |        | -id              |
| -numero          |        | -numPedido       |        | -numPedido       |
| -talleristaCI    |        | -prenda          |        | -prenda          |
| -monto           |        | -pecho           |        | -cancelada       |
| -fecha           |        | -cintura         |        | -abono (Bs)      |
| -usuario         |        | -cadera          |        | -cancelado       |
+------------------+        | -largo           |        | -fechaPago       |
                            | -hombro          |        +--------+---------+
                            | -manga           |                 |
                            | -cuello          |                 | 1
                            | -observaciones   |                 | 1
                            +------------------+        +------------------+
                                                        |   Asignacion     |
                                                        +------------------+
                                                        | -id              |
                                                        | -numPedido       |
                                                        | -talleristaCI    |
                                                        | -estado          |
                                                        | -fechaEntregaReal|
                                                        | -costoConfeccion |
                                                        +--------+---------+
                                                                 |
                                                                 | *
                                                         +------------------+
                                                         |    Tallerista    |
                                                         +------------------+
                                                         | -id              |
                                                         | -ci              |
                                                         | -nombre          |
                                                         | -celular         |
                                                         | -fechaIngreso    |
                                                         | -costoConfeccion |
                                                         | -activo          |
                                                         +------------------+

Relaciones:
  Cliente 1 ---- * Pedido        (un cliente realiza muchos pedidos)
  Pedido  1 ---- 1..3 Prenda     (cada pedido incluye 1, 2 o las 3 prendas; el traje completo son las 3)
  Prenda  1 ---- 1 Medida        (las medidas se registran por cada prenda)
  Pedido  1 ---- 0..* Asignacion (el pedido se asigna a un tallerista)
  Tallerista 1 ---- * Asignacion (un tallerista ejecuta muchas asignaciones)
  Tallerista 1 ---- * Adelanto   (adelantos por tallerista)
  Usuario 1 ---- * Adelanto      (registra el adelanto, campo "Usuario")
```

## 3.3 Diagrama de Secuencia (Login con hash + salt y token de sesión)

```
Usuario   Login.html     Code.gs     Seguridad.gs      Db.gs        USUARIOS     SESIONES
  |            |            |             |              |              |            |
  |-- usuario_->|            |             |              |              |            |
  | y clave     |            |             |              |              |            |
  |            |-- iniciar--|             |              |              |            |
  |            | Sesion()   |             |              |              |            |
  |            |            |-- validar --|              |              |            |
  |            |            | Credenciales|              |              |            |
  |            |            |             |-- buscar ----|              |            |
  |            |            |             | Usuario()    |              |            |
  |            |            |             |              |-- SELECT --->|            |
  |            |            |             |              |<-- ClaveHash--|            |
  |            |            |             |              |    Salt,Rol  |            |
  |            |            |             | recalcula:   |              |            |
  |            |            |             | hash = SHA256|              |            |
  |            |            |             | (clave+salt, |              |            |
  |            |            |             |  1000 iter.) |              |            |
  |            |            |             |              |              |            |
  |            |            |  alt hash coincide          |              |            |
  |            |            |             |-- crear -----|              |            |
  |            |            |             | Token(8h)    |              |            |
  |            |            |             |              |-- INSERT --->|            |
  |            |            |             |              |<-- token ----|            |
  |            |            |<-- {ok:true, rol, token}                    |            |
  |            |<-- redirige al dashboard según rol                       |            |
  |<-- Dashboard (Jefe o Secretaria)                                      |            |
  |            |            |             |              |              |            |
  |            |            |  else hash no coincide      |              |            |
  |            |            |<-- "Usuario o contraseña incorrectos"      |            |
  |            |<-- alerta genérica, permanece en Login                   |            |
  |            |            |             |              |              |            |
```

## 3.4 Diagrama de Actividades (Flujo de confección, adelanto y liquidación)

```
     +-----------+
     |  Inicio   |
     +-----+-----+
           |
           v
     +---------------------+
     |  1. Login (Jefe o   |
     |     Secretaria)     |
     +----------+----------+
                |
                v
     +---------------------+
     |  2. Registrar/      |
     |     Capturar Cliente|
     +----------+----------+
                |
                v
     +---------------------+
     |  3. Tomar Pedido +  |
     |     Medidas         |
     +----------+----------+
                |
                v
     +---------------------+
     |  4. Asignar Trabajo |
     |     a Tallerista    |
     +----------+----------+
                |
                v
     +---------------------+        +---------------------+
     |  5. Tallerista      |        |  ¿Confección        |
     |     confecciona     |------->|  terminada por la   |
     |  (fuera del sistema)|        |  Secretaria?        |
     +---------------------+        +----------+----------+
                                               | no
             si (Concluido + FechaEntregaReal) |
                          v                     v
             +------------------------+   (espera: sigue
             | 6a. Registrar          |    en "Asignado")
             |     Finalización       |
             +-----------+------------+
                         |
                         v
     +-------------------------------------------------------+
     |  FLUJO DEL JEFE (módulo Pagos y Liquidaciones)        |
     +-------------------------------------------------------+
                         |
     +-------------------------------------------------------+
     |  ¿Solicitar/registrar adelanto?                       |
     +---------------------------+---------------------------+
                                 |
                     +-----------v-----------+
                     |  Antigüedad del       |
                     |  tallerista >= 6      |
                     |  meses? (REST-01)     |
                     +-----------+-----------+
                        si       |        no
                        v        |        v
             +----------------+  |   +---------------------------------+
             | 6b. Registrar  |  |   | Bloquear adelanto:            |
             |  monto (Bs) +  |  |   | "No aplica para adelanto.      |
             |  nº AD-0001..  |  |   |  Antigüedad insuficiente."     |
             +-------+--------+  |   +---------------------------------+
                     |           |
                     v           v
     +-------------------------------------------------------+
     |  Liquidación: seleccionar tallerista y rango de fechas|
     +---------------------------+---------------------------+
                                 |
                     +-----------v-----------+
                     |  Agrupar asignaciones |
                     |  "Concluido" con      |
                     |  FechaEntregaReal     |
                     |  en el periodo        |
                     |  (REST-02; prenda     |
                     |   no cancelada)       |
                     +-----------+-----------+
                                 |
                     +-----------v-----------+
                     |  TotalNeto =          |
                     |  Σ(CostoConfeccion) − |
                     |  Σ(Adelantos periodo) |
                     +-----------+-----------+
                                 |
                     +-----------v-----------+
                     |  ¿Jefe confirma el    |
                     |  pago?               |
                     +-----------+-----------+
                      si         |        no
                     v           |        v
            +----------------+  |   (se conserva el
            | Marcar trabajos|  |    detalle; no se
            | como "Liquidado"|  |    cierra la
            +-------+--------+  |    liquidación)
                    |           |
                    v           v
            +----------------------------+
            |  Fin                       |
            +----------------------------+
```

## 3.5 Diagrama de Componentes

```
+--------------------------------------------------------------+
|                    NAVEGADOR WEB (UI)                        |
|  +----------+  +------------+  +---------------+  +---------+ |
|  | Login    |  | Dashboard  |  | Dashboard     |  | CRUDs + | |
|  | .html    |  | Jefe       |  | Secretaria    |  | modales | |
|  |          |  | (7 módulos)|  | (3 módulos)   |  | .html   | |
|  +----------+  +------------+  +---------------+  +---------+ |
|                          |                                  |
|                   google.script.run                          |
+--------------------------+-----------------------------------+
                           |
+--------------------------v-----------------------------------+
|               GOOGLE APPS SCRIPT (src/)                     |
|   +----------+   +-------------+   +----------+             |
|   | Code.gs  |-->| Seguridad.gs|-->| Db.gs    |             |
|   | (doGet,  |   | (hash+salt, |   | (acceso  |             |
|   | enrutado |   |  login,     |   |  a hojas |             |
|   | y autor. |   |  token)     |   |  Sheets) |             |
|   +----------+   +-------------+   +----+-----+             |
|   +----------+      +-----------+       |                   |
|   | Clientes^.|      | Asignaci.^|..--> |                   |
|   | .gs .gs   |      | Adelantos^|      |                   |
|   +----------+      | Liquidaci^|      |                   |
|                     +-----------+      |                   |
+----------------------------------------+--------------------+
                                         |
+----------------------------------------v--------------------+
|                 GOOGLE SHEETS (9 hojas)                     |
|  +-----------+ +-----------+ +-----------+ +-----------+    |
|  | USUARIOS  | | CLIENTES  | | PEDIDOS   | | PRENDAS   |    |
|  +-----------+ +-----------+ +-----------+ +-----------+    |
|  +-----------+ +-------------+ +-----------+ +--------------+
|  | MEDIDAS   | | TALLERISTAS | | ADELANTOS | | ASIGNACIONES |
|  +-----------+ +-------------+ +-----------+ +--------------+
|  +-----------+                                               |
|  | SESIONES  |                                               |
|  +-----------+                                               |
+--------------------------------------------------------------+
```

Nota: el menú del Jefe tiene **7 módulos** (Clientes; Pedidos y Medidas; Talleristas; Asignación de Trabajos; Pagos y Liquidaciones; Reportes; y **Usuarios**); el de la Secretaria tiene **3 módulos** (Clientes y Medidas; Toma de Pedidos con asignación inicial; Registro de Finalización).