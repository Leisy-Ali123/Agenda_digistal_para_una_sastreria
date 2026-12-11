
# Documento de Especificación y Validación del Sistema - Sastrería Elegante

## 1. Idea Central y Propósito

### 1.1 Idea Central

Migración de la gestión manual en agenda de papel a una plataforma digital centralizada para el control de pedidos, asignación de confecciones por tallerista, registro de medidas, reglas de adelantos salariales y consolidación de producción para la liquidación de pagos.

### 1.2 Finalidad y Validación de la Idea

Validar la viabilidad operativa y funcional de digitalizar los procesos críticos en un taller de confección mediano (15 a 20 empleados), garantizando:

* Reducción de errores en la asignación de pedidos.

* Trazabilidad de prendas confeccionadas por cada tallerista.

* Automatización de reglas financieras (adelantos por antigüedad y pagos por volumen de producción).

## 2. Contexto, Alcance y Límites

### 2.1 Contexto Operativo

La Sastrería Elegante cuenta con un equipo operativo de 15 a 20 talleristas que trabajan bajo demanda o destajo. El flujo diario involucra la atención de clientes, toma de medidas, asignación de prendas a operarios y liquidación de sueldos o pagos finales.

### 2.2 Roles del Sistema

1. **Jefe / Administrador:** Acceso completo a módulos de administración, asignación, reporte financiero, aprobación de adelantos y liquidación de pagos por tallerista.

2. **Secretaria:** Acceso a la captura operativa diaria (registro de clientes, prendas, medidas, asignaciones e ingreso de entregas finalizadas).

### 2.3 Límites y Restricciones (Límites de Sistema)

* **LÍM-01 (Sin Acceso a Talleristas):** Los talleristas NO son usuarios activos del sistema (no poseen credenciales de inicio de sesión ni interfaz). Sus datos existen únicamente como registros en la base de datos para seguimiento y liquidación.

* **LÍM-02 (Arquitectura Centralizada):** Toda la interacción digital es realizada exclusivamente desde los terminales o pantallas del Jefe y la Secretaria.

* **REST-01 (Regla de Antigüedad para Adelantos):** Solo se permite autorizar o registrar adelantos económicos si el tallerista posee una antigüedad registrada $\ge$ **6 meses**. En caso contrario ($\text{Antigüedad} < 6 \text{ meses}$), el sistema bloquea automáticamente la emisión del adelanto. Cada adelanto autorizado se registra en el módulo de **Pagos → Adelantos** con un **número de adelanto correlativo** (formato `AD-0001`, `AD-0002`, ...) y su monto en **Bs**.

* **REST-02 (Liquidación por Prenda Terminada):** Solo se computan para el cálculo del pago final aquellas prendas cuyo estado figure como "Concluido" con fecha real de finalización registrada por la Secretaria **y que no estén canceladas** (las prendas `Canceladas` quedan excluidas de la liquidación).

* **MON-01 (Moneda del Sistema):** Toda la información monetaria del sistema (costo de confección, abonos de clientes, adelantos a talleristas y liquidaciones) se registra y expresa en **Bolivianos (Bs)**.

## 3. Desarrollo de la Solución (Estructura Funcional)

```
                       +-------------------+
                       |    1.0 INICIO     |
                       +---------+---------+
                                 |
                                 v
                       +-------------------+
                       |    2.0 LOGIN      |
                       +---------+---------+
                                 |
        +------------------------+------------------------+
        |                                                 |
        v                                                 v
+------------------+                              +------------------+
|     3.0 JEFE     |                              |  4.0 SECRETARIA  |
| (Control/Pagos)  |                              | (Ingreso Datos)  |
+------------------+                              +------------------+

```

### 3.1 Módulo 1.0 - Autenticación (Login)

* **3.1.1** Control de credenciales para usuarios autorizados (`Jefe` y `Secretaria`).

* **3.1.2** Redirección dinámica al menú correspondiente según el perfil validado.

### 3.2 Módulo 2.0 - Gestión del Jefe

* **3.2.1 Clientes:** Consulta, creación, actualización y baja lógica de clientes (`CI`, `Nombre`, `Celular`, `Dirección`).

* **3.2.2 Pedidos y Medidas:** Registro de pedidos (`Nº Pedido`, `Fecha Pedido`, `Fecha Entrega`) con **1, 2 o las 3 prendas** del catálogo (**Traje**, **Chaleco**, **Pantalón**; el **traje completo** son las 3 prendas). Cada prenda del pedido registra **sus propias medidas** (Pecho, Cintura, Cadera, Largo, Hombro, Manga, Cuello, Observaciones) en el formulario de medidas, **un bloque por prenda**. Las medidas por prenda son las que se entregan al tallerista al asignar el trabajo.

* **3.2.3 Talleristas (Base de Datos):** Administración del catálogo de operarios (`CI`, `Nombre`, `Celular`, `Fecha de Ingreso`).

* **3.2.4 Asignación de Trabajos:** Asignación explícita de `Nº Pedido` a un tallerista de la lista.

* **3.2.5 Módulo de Pagos y Liquidaciones:**

  * **Agrupación por Tallerista:** Filtrado por operario y periodo para consolidar trabajos realizados.

  * **Detalle por Prenda:** Muestra `[Nº Pedido, Prenda(s), Cliente, Fecha Entrega Real, Costo Confección]`; las prendas canceladas quedan excluidas de la liquidación (REST-02).

  * **Cancelación y Pago por Prenda:** Cada prenda del pedido puede marcarse como `Cancelada` (Sí/No) —la prenda se anula y no se confecciona; la registra la Secretaria—. El pago de cada prenda se compone de:
    * `Abono` (**Bs**): cantidad de dinero que el cliente deja **por adelantado** al encargar la prenda (lo registra la Secretaria en la toma de pedido).
    * `Cancelado` (Sí/No): **el cliente ya canceló (pagó) el total** de la prenda; lo marca el Jefe en Pagos cuando la cuenta queda saldada.
    * `FechaPago`: fecha en que el cliente abonó la prenda (registrada por el Jefe).
    * Una prenda `Cancelada` no se confecciona, no se paga ni participa en la liquidación.

  * **Métricas de Cancelación:** Total de prendas producidas, Subtotal a cancelar (**Bs**), Descuento por adelantos aprobados (**Bs**) y Saldo Neto a Pagar (**Bs**).

  * **Verificación de Adelantos:** Evaluación automática del parámetro $\text{Antigüedad} \ge 6 \text{ meses}$.

* **3.2.6 Búsqueda en Tablas:** El Jefe puede localizar rápidamente un **cliente** (por `CI` o `Nombre`) o un **tallerista** (por `CI` o `Nombre`) en las tablas correspondientes (Clientes, Pedidos y Medidas, Talleristas, Asignación de Trabajos, Pagos y Liquidaciones y Reportes) mediante un campo `Buscar` que filtra las filas en tiempo real.

### 3.3 Módulo 3.0 - Gestión de Secretaria

* **3.3.1 Captura de Clientes y Medidas:** Alta rápida de clientes y actualización del listado de medidas.

* **3.3.2 Toma de Pedidos:** Selección de las **1 a 3 prendas** del pedido (`Traje`, `Chaleco`, `Pantalón`), captura de las **medidas por cada prenda**, asignación inicial de pedidos y registro de la `Cancelada` de prendas.

* **3.3.3 Registro de Finalización de Trabajos:** Confirmación del ingreso de prendas terminadas entregadas por los talleristas para habilitar la liquidación.

* **3.3.4 Búsqueda en Tablas:** La Secretaria puede filtrar en tiempo real las tablas de `Clientes`, `Toma de Pedidos` y `Finalización` para localizar un **cliente** (por `CI` o `Nombre`) o un **tallerista** (por `CI` o `Nombre`).

## 4. Casos de Uso (CU)

### 4.1 CU-01: Autenticación de Usuario

* **Actor Principal:** Jefe / Secretaria.

* **Precondición:** El usuario se encuentra en la pantalla de Inicio.

* **Flujo Principal:**

  1. El usuario ingresa `Usuario` y `Contraseña`.

  2. Presiona el botón `[INGRESAR]`.

  3. El sistema valida las credenciales.

  4. Redirecciona a la pantalla principal según el rol asignado.

* **Flujo Alternativo:** Credenciales incorrectas $\rightarrow$ Muestra mensaje de error y permanece en Login.

### 4.2 CU-02: Registrar Pedido y Medidas

* **Actor Principal:** Secretaria / Jefe.

* **Precondición:** El cliente debe estar registrado en el sistema.

* **Flujo Principal:**

  1. El usuario selecciona `Nuevo Pedido`.

  2. Ingresa `Nº Pedido`, el cliente y `Fecha de Entrega`, y selecciona **1, 2 o las 3 prendas** (`Traje`, `Chaleco`, `Pantalón`).

  3. Al presionar `[GUARDAR]`, se despliega de manera emergente la pantalla de `Medidas` **con un bloque por cada prenda seleccionada**.

  4. Se registran las medidas de cada prenda (las medidas relevantes según la prenda) y se confirma.

  5. En la toma de pedido la Secretaria registra el `Abono` (**Bs**) que el cliente deja por adelantado; cada prenda puede marcarse como `Cancelada` y, cuando el cliente paga el total, el Jefe marca `Cancelado` y registra la `FechaPago`.

### 4.3 CU-03: Asignar Trabajo a Tallerista

* **Actor Principal:** Jefe / Secretaria.

* **Precondición:** Existen pedidos pendientes de asignación y talleristas registrados.

* **Flujo Principal:**

  1. Se selecciona un pedido no asignado.

  2. Se despliega la lista de talleristas registrados en la base de datos.

  3. Se confirma la asignación del pedido al tallerista elegido.

### 4.4 CU-04: Solicitar y Aprobar Adelanto

* **Actor Principal:** Jefe.

* **Precondición:** El tallerista debe estar registrado en el catálogo de personal.

* **Flujo Principal:**

  1. El Jefe ingresa al módulo de Pagos $\rightarrow$ Adelantos y selecciona un tallerista.

  2. El sistema verifica la fecha de ingreso registrada.

  3. Si la antigüedad es $\ge 6 \text{ meses}$, habilita el campo para registrar el **monto del adelanto (Bs)**.

  4. El sistema asigna un **número de adelanto correlativo** (formato `AD-0001`) y guarda el adelanto en la hoja `ADELANTOS`.

  5. El adelanto se descuenta del total de la próxima liquidación.

* **Flujo de Excepción:**

  * Si la antigüedad es $< 6 \text{ meses}$, el sistema bloquea la acción y despliega: *"No aplica para adelanto. Antigüedad insuficiente."*

### 4.5 CU-05: Liquidar Pagos por Tallerista

* **Actor Principal:** Jefe.

* **Precondición:** Existen trabajos marcados como "Concluidos" para el tallerista en el periodo seleccionado.

* **Flujo Principal:**

  1. El Jefe selecciona al tallerista y el rango de fechas.

  2. El sistema agrupa y despliega la cantidad total de prendas confeccionadas y el detalle individual de cada una.

  3. El sistema calcula:
     

     $$
     \text{Total Neto (Bs)} = \sum (\text{Valor Trabajo}) - \text{Adelantos Registrados}
     $$

  4. El Jefe confirma el pago y el sistema marca los trabajos como "Liquidados".

### 4.6 CU-09: Buscar Cliente y Tallerista en las Tablas

* **Actor Principal:** Jefe / Secretaria.

* **Precondición:** El usuario tiene una sesión iniciada y la tabla correspondiente cargada.

* **Flujo Principal:**

  1. El usuario escribe uno o más caracteres en el campo `Buscar` de la tabla (**clientes** por `CI` o `Nombre`; **talleristas** por `CI` o `Nombre`).

  2. El sistema filtra en tiempo real las filas que coinciden con el texto.

  3. El usuario localiza y selecciona el registro (cliente o tallerista) buscado.

* **Flujo Alternativo:** Sin coincidencias → el sistema muestra *"Sin resultados para '<texto>'"* y la tabla queda vacía hasta borrar la búsqueda.

## 5. Indicadores y Casos de Prueba (Validación del Sistema)

| ID Prueba | Módulo / Escenario | Entrada / Condición | Resultado Esperado | Indicador de Éxito | 
| ----- | ----- | ----- | ----- | ----- | 
| **PR-01** | Login / Roles | Credenciales de Secretaria | Acceso exclusivo a captura de datos; sin acceso a liquidaciones del Jefe. | Control de acceso por rol validado (100%). | 
| **PR-02** | Acceso Tallerista | Intento de login de un operario | Sistema no posee opción ni cuenta para tallerista. | Ausencia de credenciales para rol tallerista. | 
| **PR-03** | Regla de Adelanto (Fallido) | Tallerista con 4 meses de antigüedad | Sistema bloquea el botón/campo de adelanto con alerta explicativa. | Cumplimiento estricto de restricción `REST-01`. | 
| **PR-04** | Regla de Adelanto (Exitoso) | Tallerista con 8 meses de antigüedad | Sistema permite ingresar monto y lo deduce del balance. | Registro e integración contable exitosa. | 
| **PR-05** | Consolidación de Liquidación | Tallerista con 5 prendas concluidas y $1$ adelanto | El resumen agrupa las 5 prendas, detalla fechas y resta automáticamente el adelanto. | Cálculo exacto del monto neto a cancelar ($0\%$ margen de error). | 
| **PR-06** | Búsqueda en Tablas | Jefe busca "María" por Nombre en Talleristas; Secretaria busca "1234567" por CI en Clientes | Solo se muestran las filas coincidentes; sin coincidencias se indica *"Sin resultados para '<texto>'"*. | Filtrado instantáneo correcto (0 falsos positivos). | 
