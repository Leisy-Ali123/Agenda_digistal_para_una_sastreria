# 1. REQUERIMIENTOS

Documento alineado a la especificación canónica `NUEVO.md` para la **Agenda Digital "Sastrería Elegante"**.

**Roles del sistema:** únicamente **Jefe** y **Secretaria**. El **Jefe** consulta/visualiza las tablas operativas (Clientes, Pedidos y Medidas, Talleristas, Asignación de Trabajos, Finalización) y gestiona **Pagos y Liquidaciones** (adelantos con REST-01 y liquidación con REST-02), **Reportes** y **Usuarios**; la **Secretaria** realiza **todo el registro del sistema** (clientes y medidas, toma de pedidos con asignación inicial y registro de finalización).
Los **talleristas NO son usuarios** (LÍM-01): no tienen login ni interfaz; solo existen como registros del catálogo.

## 1.1 Requerimientos Funcionales (RF)

| ID | Requerimiento | Descripción |
|----|---------------|-------------|
| RF01 | Inicio de sesión | El sistema valida `Usuario` y `Contraseña` en el servidor (hash + salt). No permite acceso sin credenciales válidas. |
| RF02 | Control de roles | Redirige dinámicamente según el rol `Jefe` o `Secretaria`. Los talleristas no poseen cuenta ni opción de login (LÍM-01). |
| RF03 | Gestión de clientes | La **Secretaria** registra, actualiza y da de baja lógica clientes con `CI`, `Nombre`, `Celular` y `Dirección`; el **Jefe** solo los visualiza/consulta. |
| RF04 | Gestión de pedidos | Registro de pedidos con `Nº Pedido`, `FechaPedido`, `FechaEntrega` y `Estado` (Pendiente, Asignado, Concluido, Liquidado). Cada pedido incluye **1, 2 o las 3 prendas** del catálogo (`Traje`, `Chaleco`, `Pantalón`); el **traje completo** son las 3 juntas. |
| RF05 | Registro de medidas | Alta de medidas **por cada prenda** del pedido (una fila por `NumPedido`-`Prenda`): Pecho, Cintura, Cadera, Largo, Hombro, Manga, Cuello y Observaciones. Las medidas no aplicables quedan en blanco: **Traje** (Pecho, Hombro, Manga, Cuello, Cintura, Cadera, Largo), **Chaleco** (Pecho, Hombro, Cintura, Cadera, Largo), **Pantalón** (Cintura, Cadera, Largo). |
| RF06 | Catálogo de talleristas | El Jefe administra el catálogo de talleristas: `CI`, `Nombre`, `Celular`, `FechaIngreso`, `CostoConfeccion` y `Activo`. |
| RF07 | Asignación de trabajos | Asignación explícita de un `Nº Pedido` a un tallerista; genera una asignación con `Estado`, `FechaEntregaReal` y `CostoConfeccion`. La **Secretaria** realiza la asignación inicial; el **Jefe** solo la visualiza. |
| RF08 | Registro de adelantos | El Jefe registra adelantos económicos por tallerista en **Pagos → Adelantos** **solo si la antigüedad es ≥ 6 meses** (REST-01). Cada adelanto lleva un **número de adelanto correlativo** (`AD-0001`, `AD-0002`, ...) y su **monto en Bs**. |
| RF09 | Registro de finalización | La Secretaria confirma el ingreso de prendas terminadas marcando la asignación como `Concluido` con `FechaEntregaReal`. |
| RF10 | Liquidación de pagos | El Jefe consolida por tallerista y periodo las asignaciones `Concluido` con `FechaEntregaReal` **cuya prenda no esté cancelada** (REST-02), resta adelantos y marca los trabajos como `Liquidado`. |
| RF11 | Reportes | El Jefe visualiza totales de clientes, pedidos, talleristas, asignaciones, montos y pedidos por estado. |
| RF12 | Persistencia en Google Sheets | Todos los datos se almacenan en las **nueve hojas** de cálculo: `USUARIOS`, `CLIENTES`, `PEDIDOS`, `PRENDAS`, `MEDIDAS`, `TALLERISTAS`, `ASIGNACIONES`, `ADELANTOS`, `SESIONES`. |
| RF13 | Mensajes de confirmación | El sistema muestra alertas al guardar, editar, dar de baja, asignar, registrar adelantos, finalizar y liquidar. |
| RF14 | Sesión con expiración | Tras el login se crea un token en la hoja `SESIONES` con una vigencia de 8 horas; al expirar se exige un nuevo login. |
| RF15 | Cierre de sesión | El usuario puede cerrar sesión; el token se invalida de la hoja `SESIONES`. |
| RF16 | Gestión de usuarios | El Jefe crea usuarios (rol Jefe o Secretaria), los activa/desactiva y restablece contraseñas; las contraseñas se almacenan con hash + salt. |
| RF17 | Cancelación y pago por prenda | Cada prenda del pedido registra `Cancelada` (Sí/No: prenda **anulada**, no se confecciona ni se liquida), `Abono` (**Bs**, cantidad que el cliente deja por adelantado al encargar la prenda), `Cancelado` (Sí/No: **el cliente ya pagó el total**) y `FechaPago` (fecha en que el cliente abonó/terminó de pagar la prenda). El `Abono` y la marca `Cancelada` los registra la **Secretaria**; `Cancelado` y `FechaPago` los marca el **Jefe** en Pagos. Una prenda `Cancelada` no participa en la liquidación. |
| RF18 | Búsqueda y filtrado en tablas | El **Jefe** y la **Secretaria** pueden buscar **clientes** (por `CI` o `Nombre`) y **talleristas** (por `CI` o `Nombre`) en las tablas correspondientes (Clientes, Pedidos, Talleristas, Asignación de Trabajos, Finalización, Pagos y Liquidaciones y Reportes) mediante un campo `Buscar` que filtra la tabla en tiempo real. |

## 1.2 Requerimientos No Funcionales (RNF)

| ID | Requerimiento | Descripción |
|----|---------------|-------------|
| RNF01 | Usabilidad | Interfaz en español basada en componentes estándar de Bootstrap 5.3. |
| RNF02 | Responsividad | La interfaz se adapta a escritorio, tablets y móviles mediante el grid de Bootstrap. |
| RNF03 | Rendimiento | Las pantallas deben cargar en menos de 2 segundos. |
| RNF04 | Seguridad de contraseñas | **IMPLEMENTADO.** Las claves se almacenan con hash SHA-256 + salt único por usuario + 1000 iteraciones; nunca en texto plano. |
| RNF05 | Seguridad de autenticación | **IMPLEMENTADO.** El login se valida solo en el servidor y ante error muestra el mensaje genérico *"Usuario o contraseña incorrectos"*, sin revelar si el usuario existe. |
| RNF06 | Autorización por rol | **IMPLEMENTADO.** El rol se valida tanto en el enrutado de páginas como en cada operación de servidor. La Web App no es anónima. |
| RNF07 | Gestión de secretos | **IMPLEMENTADO.** No hay credenciales demo hardcodeadas; `setup()` genera contraseñas temporales aleatorias y las muestra una sola vez en el log. |
| RNF08 | Integridad de datos | Baja lógica (`Activo`) para no perder historial y reglas REST-01/REST-02 aplicadas en servidor. |
| RNF09 | Mantenibilidad | Código organizado en módulos (`Code.gs`, `Seguridad.gs`, `Db.gs` y módulos por dominio en `src/`). |
| RNF10 | Compatibilidad | Debe funcionar en navegadores modernos (Chrome, Edge, Firefox). |
| RNF11 | Identidad visual | Colores institucionales café (`#8B4513`) y naranja (`#E67E22`). |

## 1.3 Restricciones del sistema

| ID | Restricción | Descripción |
|----|-------------|-------------|
| LÍM-01 | Sin acceso a talleristas | Los talleristas no son usuarios: no tienen credenciales ni interfaz; solo son registros para seguimiento y liquidación. |
| LÍM-02 | Arquitectura centralizada | Toda la interacción digital ocurre desde los terminales del Jefe y la Secretaria. |
| REST-01 | Antigüedad para adelantos | Solo se autoriza un adelanto si la antigüedad del tallerista es ≥ 6 meses; en caso contrario el sistema bloquea la acción. Cada adelanto se registra en **Pagos → Adelantos** con **número correlativo** (`AD-0001`, `AD-0002`, ...) y **monto en Bs**. |
| REST-02 | Liquidación por prenda terminada | Solo se computan las asignaciones en estado `Concluido` con `FechaEntregaReal` registrada en el periodo **y cuya prenda no esté cancelada**. |
| MON-01 | Moneda del sistema | Toda la información monetaria (costo de confección, abonos de clientes, adelantos a talleristas y liquidaciones) se registra y expresa en **Bolivianos (Bs)**. |
