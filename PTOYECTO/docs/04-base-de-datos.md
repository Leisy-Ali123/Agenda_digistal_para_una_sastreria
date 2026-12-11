# 4. DISEÑO DE BASE DE DATOS

Persistencia en **Google Sheets** con un modelo tabular por hoja. Los encabezados van en la fila 1 y `Db.gs` los normaliza para su lectura.

## 4.1 Modelo de Entidades (ERS)

```
+----------------+        1:N        +----------------+
|    CLIENTES    |>------------------|    PEDIDOS     |
| (CI único)     |       ClienteCI   +----------------+
+----------------+                         | 1
                                           | 1:1..3 (1 a 3 prendas)
                                           v
+----------------+        1:N        +----------------+
|    PRENDAS     |<------------------|    PEDIDOS     |
|  (1 a 3 por    |  (NumPedido,      +----------------+
|   pedido)      |   Prenda)                | 1
+----------------+                          | 1:1
   (Cancelada, Abono, Cancelado, FechaPago) v
+----------------+        1:N        +----------------+
|    MEDIDAS     |<------------------|    PEDIDOS     |
|  (por prenda)  |  (NumPedido,      +----------------+
+----------------+   Prenda)                | 1
                                           | 1:0..*
                                           v
+----------------+        1:N        +----------------+
|  TALLERISTAS   |<------------------|  ASIGNACIONES  |
| (CI único)     |       TalleristaCI +----------------+
+----------------+         1:N        (NumPedido, Estado,
     | 1                             FechaEntregaReal,
     |                               CostoConfeccion)
     v 1:N
+----------------+
|   ADELANTOS    |   (Numero AD-0001.., TalleristaCI,
+----------------+    Monto Bs, Fecha, Usuario)

   Entidades de autenticación y sesión:
+----------------+          +----------------+
|   USUARIOS     |          |   SESIONES     |
| (Usuario,      |          | (Token,        |
|  ClaveHash,    |          |  Usuario, Rol, |
|  Salt, Rol)    |          |  Expira)       |
+----------------+          +----------------+
```

## 4.2 ENUM del dominio

| Código | Valores | Uso |
|--------|---------|-----|
| `Estado` | `Pendiente`, `Asignado`, `Concluido`, `Liquidado` | Pedidos y Asignaciones |
| `Prenda` | `Traje`, `Chaleco`, `Pantalón` | Prendas del catálogo; cada pedido incluye 1, 2 o las 3 (el traje completo son las 3 juntas) |
| `Rol` | `Jefe`, `Secretaria` | Solo estos roles tienen login. Los talleristas NO son usuarios (LÍM-01). |
| `Activo` | `Sí` / `No` | Baja lógica en CLIENTES, USUARIOS y TALLERISTAS |

## 4.3 Tablas (hojas de Google Sheets)

El modelo consta de **nueve hojas**: las ocho originales más `PRENDAS`.

### Hoja: USUARIOS
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| Nombre | TEXTO | NOT NULL |
| Usuario | TEXTO | UNIQUE, NOT NULL |
| ClaveHash | TEXTO | NOT NULL — hash SHA-256 + salt, 1000 iteraciones |
| Salt | TEXTO | NOT NULL — salt único por usuario |
| Rol | TEXTO | ENUM('Jefe','Secretaria'), NOT NULL |
| Activo | TEXTO | ENUM Sí/No, DEFAULT 'Sí' |

### Hoja: CLIENTES
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| CI | TEXTO | UNIQUE, NOT NULL |
| Nombre | TEXTO | NOT NULL |
| Celular | TEXTO | NOT NULL |
| Direccion | TEXTO | — |
| Activo | TEXTO | ENUM Sí/No, DEFAULT 'Sí' |

### Hoja: PEDIDOS
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| NumPedido | TEXTO | UNIQUE, NOT NULL |
| ClienteCI | TEXTO | FK → CLIENTES(CI) |
| FechaPedido | FECHA | NOT NULL |
| FechaEntrega | FECHA | NOT NULL |
| Estado | TEXTO | ENUM('Pendiente','Asignado','Concluido','Liquidado') DEFAULT 'Pendiente' |
| Activo | TEXTO | ENUM Sí/No, DEFAULT 'Sí' |

> Las prendas del pedido ya no se guardan en esta hoja: cada pedido tiene de 1 a 3 filas en la hoja `PRENDAS`.

### Hoja: PRENDAS
(de 1 a 3 filas por pedido)
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| NumPedido | TEXTO | FK → PEDIDOS(NumPedido) |
| Prenda | TEXTO | ENUM('Traje','Chaleco','Pantalón'), NOT NULL |
| Cancelada | TEXTO | ENUM Sí/No, DEFAULT 'No' — prenda **anulada** (no se confecciona ni se liquida); la marca la Secretaria |
| Abono | NÚMERO | >= 0, NOT NULL — adelanto en **Bs** que deja el cliente al encargar la prenda; lo registra la Secretaria |
| Cancelado | TEXTO | ENUM Sí/No, DEFAULT 'No' — **el cliente ya pagó el total** de la prenda (cuenta saldada); lo marca el Jefe en Pagos |
| FechaPago | FECHA | NULL — fecha en que el cliente abonó/terminó de pagar la prenda; la registra el Jefe |

### Hoja: MEDIDAS
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| NumPedido | TEXTO | FK → PEDIDOS(NumPedido) |
| Prenda | TEXTO | ENUM('Traje','Chaleco','Pantalón'), NOT NULL — clave lógica (NumPedido, Prenda) |
| Pecho | NÚMERO | — |
| Cintura | NÚMERO | — |
| Cadera | NÚMERO | — |
| Largo | NÚMERO | — |
| Hombro | NÚMERO | — |
| Manga | NÚMERO | — |
| Cuello | NÚMERO | — |
| Observaciones | TEXTO | — |

> Una fila por (NumPedido, Prenda) con los 8 campos de medidas. Las medidas no aplicables a la prenda quedan en blanco: **Traje** (Pecho, Hombro, Manga, Cuello, Cintura, Cadera, Largo), **Chaleco** (Pecho, Hombro, Cintura, Cadera, Largo), **Pantalón** (Cintura, Cadera, Largo). Estas medidas por prenda son las que recibe el tallerista al asignarle el trabajo.

### Hoja: TALLERISTAS
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| CI | TEXTO | UNIQUE, NOT NULL |
| Nombre | TEXTO | NOT NULL |
| Celular | TEXTO | NOT NULL |
| FechaIngreso | FECHA | NOT NULL — fuente del cálculo de antigüedad (REST-01) |
| CostoConfeccion | NÚMERO | NOT NULL — costo por prenda para la liquidación |
| Activo | TEXTO | ENUM Sí/No, DEFAULT 'Sí' |

### Hoja: ASIGNACIONES
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| NumPedido | TEXTO | FK → PEDIDOS(NumPedido) |
| TalleristaCI | TEXTO | FK → TALLERISTAS(CI) |
| Estado | TEXTO | ENUM('Pendiente','Asignado','Concluido','Liquidado') DEFAULT 'Asignado' |
| FechaEntregaReal | FECHA | NULL mientras no se concluya (REST-02) |
| CostoConfeccion | NÚMERO | NOT NULL — se copia del catálogo al asignar |

### Hoja: ADELANTOS
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Id | NÚMERO | PK |
| Numero | TEXTO | UNIQUE, NOT NULL — número de adelanto correlativo (`AD-0001`, `AD-0002`, ...) |
| TalleristaCI | TEXTO | FK → TALLERISTAS(CI) |
| Monto | NÚMERO | > 0, NOT NULL — expresado en **Bs** (MON-01) |
| Fecha | FECHA | NOT NULL |
| Usuario | TEXTO | FK → USUARIOS(Usuario) — quién registró el adelanto |

### Hoja: SESIONES
| Campo | Tipo | Restricción |
|-------|------|-------------|
| Token | TEXTO | PK — generado aleatoriamente en el login |
| Usuario | TEXTO | FK → USUARIOS(Usuario) |
| Rol | TEXTO | ENUM('Jefe','Secretaria') — copia del rol al iniciar sesión |
| Expira | FECHAHORA | NOT NULL — vigencia de 8 horas desde el login |

## 4.4 Diccionario de Datos

| Tabla | Campo | Tipo | Descripción | Ejemplo |
|-------|-------|------|-------------|---------|
| USUARIOS | Id | NÚMERO | Identificador del usuario | 1 |
| USUARIOS | Nombre | TEXTO | Nombre completo del usuario | Carlos Pérez |
| USUARIOS | Usuario | TEXTO | Nombre de usuario para login | jefe |
| USUARIOS | ClaveHash | TEXTO | Hash SHA-256 (1000 iteraciones) de la clave | 8f2a…c1e9 |
| USUARIOS | Salt | TEXTO | Salt único generado para el usuario | a3K9…xQ2 |
| USUARIOS | Rol | TEXTO | Rol del usuario: Jefe o Secretaria | Jefe |
| USUARIOS | Activo | TEXTO | Baja lógica del usuario | Sí |
| CLIENTES | Id | NÚMERO | Identificador del cliente | 1 |
| CLIENTES | CI | TEXTO | Cédula de identidad del cliente | 1234567-8 |
| CLIENTES | Nombre | TEXTO | Nombre completo | Juan Pérez |
| CLIENTES | Celular | TEXTO | Teléfono de contacto | 999-111-222 |
| CLIENTES | Direccion | TEXTO | Dirección | Av. Siempre Viva 123 |
| CLIENTES | Activo | TEXTO | Baja lógica del cliente | Sí |
| PEDIDOS | Id | NÚMERO | Identificador del pedido | 10 |
| PEDIDOS | NumPedido | TEXTO | Número de pedido para el taller | P-010 |
| PEDIDOS | ClienteCI | TEXTO | CI del cliente solicitante | 1234567-8 |
| PEDIDOS | FechaPedido | FECHA | Fecha de registro | 2026-10-01 |
| PEDIDOS | FechaEntrega | FECHA | Fecha prometida de entrega | 2026-10-15 |
| PEDIDOS | Estado | TEXTO | Estado del pedido | Pendiente |
| PEDIDOS | Activo | TEXTO | Baja lógica del pedido | Sí |
| PRENDAS | Id | NÚMERO | Identificador de la prenda del pedido | 1 |
| PRENDAS | NumPedido | TEXTO | Pedido al que pertenece la prenda | P-010 |
| PRENDAS | Prenda | TEXTO | Prenda del catálogo (Traje, Chaleco, Pantalón) | Traje |
| PRENDAS | Cancelada | TEXTO | Prenda anulada (Sí/No): no se confecciona ni se liquida; la registra la Secretaria | No |
| PRENDAS | Abono | NÚMERO | Adelanto en Bs que dejó el cliente al encargar la prenda | 100 |
| PRENDAS | Cancelado | TEXTO | El cliente pagó el total de la prenda (Sí/No); lo marca el Jefe en Pagos | No |
| PRENDAS | FechaPago | FECHA | Fecha en que el cliente saldó la prenda | 2026-10-15 |
| MEDIDAS | Id | NÚMERO | Identificador de medidas | 3 |
| MEDIDAS | NumPedido | TEXTO | Pedido al que pertenecen | P-010 |
| MEDIDAS | Prenda | TEXTO | Prenda del pedido a la que pertenecen las medidas | Traje |
| MEDIDAS | Pecho | NÚMERO | Contorno de pecho (cm) | 95 |
| MEDIDAS | Cintura | NÚMERO | Contorno de cintura (cm) | 80 |
| MEDIDAS | Cadera | NÚMERO | Contorno de cadera (cm) | 98 |
| MEDIDAS | Largo | NÚMERO | Largo de la prenda (cm) | 70 |
| MEDIDAS | Hombro | NÚMERO | Ancho de hombros (cm) | 44 |
| MEDIDAS | Manga | NÚMERO | Largo de manga (cm) | 62 |
| MEDIDAS | Cuello | NÚMERO | Contorno de cuello (cm) | 39 |
| MEDIDAS | Observaciones | TEXTO | Notas adicionales | Entallado al cuerpo |
| TALLERISTAS | Id | NÚMERO | Identificador del tallerista | 3 |
| TALLERISTAS | CI | TEXTO | Cédula del tallerista | 8765432-1 |
| TALLERISTAS | Nombre | TEXTO | Nombre del operario | María López |
| TALLERISTAS | Celular | TEXTO | Teléfono | 988-777-666 |
| TALLERISTAS | FechaIngreso | FECHA | Fecha de ingreso al taller | 2025-03-10 |
| TALLERISTAS | CostoConfeccion | NÚMERO | Costo por prenda | 150 |
| TALLERISTAS | Activo | TEXTO | Baja lógica del tallerista | Sí |
| ASIGNACIONES | Id | NÚMERO | Identificador de la asignación | 5 |
| ASIGNACIONES | NumPedido | TEXTO | Pedido asignado | P-010 |
| ASIGNACIONES | TalleristaCI | TEXTO | Tallerista asignado | 8765432-1 |
| ASIGNACIONES | Estado | TEXTO | Estado de la asignación | Concluido |
| ASIGNACIONES | FechaEntregaReal | FECHA | Fecha real de finalización | 2026-10-14 |
| ASIGNACIONES | CostoConfeccion | NÚMERO | Costo de la prenda (para liquidar) | 150 |
| ADELANTOS | Id | NÚMERO | Identificador del adelanto | 2 |
| ADELANTOS | Numero | TEXTO | Número de adelanto correlativo | AD-0001 |
| ADELANTOS | TalleristaCI | TEXTO | Tallerista beneficiado | 8765432-1 |
| ADELANTOS | Monto | NÚMERO | Monto del adelanto en Bs (MON-01) | 300 |
| ADELANTOS | Fecha | FECHA | Fecha del adelanto | 2026-10-05 |
| ADELANTOS | Usuario | TEXTO | Usuario que lo registró | jefe |
| SESIONES | Token | TEXTO | Token de sesión (único) | t0k3n…abc |
| SESIONES | Usuario | TEXTO | Usuario con sesión activa | secretaria |
| SESIONES | Rol | TEXTO | Rol en la sesión | Secretaria |
| SESIONES | Expira | FECHAHORA | Vencimiento (login + 8 h) | 2026-10-05 23:00 |

## 4.5 Reglas de cálculo

* **Antigüedad (REST-01):** `Antigüedad = Hoy − FechaIngreso`. Solo se habilita adelanto si `Antigüedad ≥ 6 meses`. Cada adelanto se registra en **Pagos → Adelantos** con **número correlativo** (`AD-0001`, `AD-0002`, ...) y su **monto en Bs**.
* **Liquidación (REST-02):**
  `TotalNeto = Σ(CostoConfeccion de asignaciones "Concluido" con FechaEntregaReal dentro del periodo y cuya prenda no esté cancelada) − Σ(Adelantos registrados en el periodo)`.
* **Moneda (MON-01):** toda la información monetaria (costo de confección, abonos de clientes, adelantos a talleristas y liquidaciones) se registra y expresa en **Bolivianos (Bs)**.

## 4.6 Búsqueda en Tablas

La búsqueda de **clientes** (por `CI` o `Nombre`) y de **talleristas** (por `CI` o `Nombre`) en las tablas correspondientes (Clientes, Pedidos, Talleristas, Asignaciones, Finalización, Pagos/Liquidación y Reportes) es una **capacidad transversal de la interfaz**: filtra en memoria las filas ya cargadas y **no requiere tablas, columnas ni índices adicionales**, por lo que no altera el ERS de la sección 4.1 ni el diccionario de datos.