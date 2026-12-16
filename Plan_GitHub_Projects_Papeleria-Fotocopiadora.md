# Plan de GitHub Projects — Papelería-Fotocopiadora Ticona

**Fecha de inicio propuesta:** 06/12/2026  
**Fecha límite general:** 17/12/2026  
**Arquitectura acordada:** React + Django + Flask + PostgreSQL + Auth0.

---

## 1. Alcance y arquitectura acordados

El sistema será una aplicación interna para administrar los productos y el inventario de una papelería-fotocopiadora y registrar las ventas presenciales realizadas en mostrador. No incluirá tienda online, carrito de compras ni pagos en línea.

La aplicación tendrá **dos interfaces accesibles desde subdominios diferentes**. Ambas estarán desarrolladas con React y utilizarán los mismos backends y la misma base de datos. Podrán compartir componentes, estilos y clientes de API, pero mostrarán las funciones correspondientes a cada entorno y rol.

Los nombres siguientes son ejemplos de estructura; se sustituirán por los dominios reales al desplegar:

- `admin.<dominio-del-proyecto>` — interfaz de Administración.
- `tienda.<dominio-del-proyecto>` — interfaz de Tienda.

### 1.1. Interfaz de Administración

Disponible para **Administrador** y **Auditor**, con permisos diferentes. El Administrador podrá:

- Crear, consultar, editar y eliminar lógicamente (`soft_delete`) productos.
- Modificar los datos y las existencias de los productos. Cada cambio de existencias debe generar automáticamente el movimiento correspondiente.
- Crear, consultar, editar y eliminar lógicamente (`soft_delete`) ventas.
- Buscar productos por nombre y color.
- Buscar ventas por producto y por fechas.
- Consultar el historial de movimientos de inventario, con filtro por fecha inicial y fecha final.

El **Auditor** podrá acceder únicamente a la vista del historial de esta interfaz. No podrá gestionar productos ni ventas. Los Administradores también tendrán los permisos de uso de la interfaz de Tienda descritos a continuación.

### 1.2. Interfaz de Tienda

Estará disponible para **Vendedores, Administradores y Analistas**, con permisos diferentes.

El Vendedor podrá:

- Buscar productos por nombre y color.
- Consultar su precio y existencias disponibles.
- Seleccionar uno o varios productos e indicar las cantidades.
- Registrar una venta presencial.

El Administrador podrá realizar las mismas acciones que el Vendedor y, además, consultar las métricas. El **Analista** podrá acceder únicamente al dashboard de métricas de esta interfaz. No podrá buscar productos para vender, registrar ventas ni utilizar las funciones administrativas.

### 1.3. Responsabilidad de cada componente

| Componente | Responsabilidad |
|---|---|
| **React** | Proporcionar las dos interfaces: Administración y Tienda. Ambas utilizan Auth0 para iniciar y cerrar sesión y consumen las APIs de Django y Flask. |
| **Django** | Backend principal del negocio. Administra productos, precios, existencias, ventas y movimientos de inventario. Proporciona APIs para crear, consultar, editar y eliminar lógicamente productos y ventas, buscar registros y consultar el historial. También es el único responsable de definir y aplicar las migraciones de la base de datos. |
| **Flask** | Backend de métricas. Proporciona APIs de solo lectura para calcular y consultar el total vendido por mes y los productos más vendidos. No crea, edita ni elimina ventas y no modifica productos, existencias ni movimientos. |
| **PostgreSQL** | Base de datos compartida por Django y Flask. Django es el único responsable de crear y modificar el esquema mediante migraciones. Flask consulta los datos necesarios para las métricas. |
| **Auth0** | Proveedor centralizado de identidad, autenticación y autorización RBAC. Gestiona el inicio de sesión con usuario/contraseña, Google y GitHub; administra los cuatro roles y sus permisos para la API; y emite los access tokens que React presenta ante Django y Flask. |

### 1.4. Flujos principales

- **Autenticación y autorización:** React → Auth0 Universal Login → Auth0 autentica al usuario, resuelve sus roles y permisos RBAC y emite un access token con el claim `permissions` → React presenta el token ante Django o Flask → el backend valida el token y comprueba el permiso requerido.
- **Gestión de productos:** Administración React → API Django → PostgreSQL.
- **Cambio de existencias:** Administración React → API Django → actualización de existencias y registro automático del movimiento, en una misma transacción.
- **Búsqueda de productos:** Administración o Tienda React → API Django → PostgreSQL.
- **Gestión de ventas:** Administración React → API Django → PostgreSQL.
- **Registro de ventas desde Tienda:** Tienda React → API Django → validación, registro de venta, descuento de existencias y movimientos automáticos.
- **Consulta del historial:** Administración React (Administrador o Auditor) → API Django → PostgreSQL, con filtros por fecha inicial y fecha final.
- **Consulta de métricas:** Tienda React (Administrador o Analista) → API Flask → consulta de PostgreSQL.

Los subdominios separan las interfaces, no los datos ni las responsabilidades de backend. Las APIs podrán ser compartidas por ambas interfaces. Django y Flask validarán independientemente el access token y comprobarán en cada endpoint protegido que el claim `permissions` incluya el permiso requerido. Auth0 será la fuente de asignación de roles y permisos; la validación efectiva siempre se realizará en el backend.

### 1.5. Política de roles y permisos

| Funcionalidad | Administrador | Vendedor | Analista | Auditor |
|---|---:|---:|---:|---:|
| Acceder a Administración | Sí | No | No | Sí, solo historial |
| Crear, editar y `soft_delete` productos | Sí | No | No | No |
| Modificar existencias y precios | Sí | No | No | No |
| Buscar productos por nombre y color | Sí | Sí | No | No |
| Crear ventas | Sí | Sí | No | No |
| Editar ventas | Sí | No | No | No |
| `soft_delete` ventas | Sí | No | No | No |
| Buscar ventas por producto o fechas | Sí | No | No | No |
| Consultar historial de movimientos | Sí | No | No | Sí |
| Filtrar historial por rango de fechas | Sí | No | No | Sí |
| Acceder a Tienda | Sí | Sí | Sí, solo métricas | No |
| Consultar métricas de ventas | Sí | No | Sí | No |

**Administrador:** acceso completo a Administración y a las funciones de Vendedor en Tienda. Sandro Ticona y Reynaldo Ticona tendrán exactamente los mismos permisos.

**Vendedor:** puede buscar productos por nombre/color y crear ventas desde Tienda.

**Analista:** puede consultar únicamente el dashboard de métricas en Tienda. No puede consultar productos, registrar ventas, gestionar datos ni acceder al historial.

**Auditor:** puede consultar únicamente el historial de movimientos en Administración, incluyendo el filtro por rango de fechas. No puede gestionar productos/ventas ni consultar métricas.

La interfaz React ocultará las funciones que el usuario no tenga permitido utilizar, pero esto no sustituye la autorización en el backend. Django y Flask deben rechazar cualquier solicitud no autorizada aunque se envíe directamente a la API. Los cuatro roles se crearán y asignarán en Auth0. Los permisos efectivos se incluirán en el claim `permissions` del access token y no se deducirán del proveedor de identidad ni del correo electrónico. La matriz de roles y permisos será la referencia para configurar Auth0 y proteger los endpoints.

Los permisos de la API utilizarán estos identificadores: `products:read`, `products:create`, `products:update`, `products:delete`, `inventory:update`, `prices:update`, `sales:create`, `sales:read`, `sales:update`, `sales:delete`, `inventory-history:read` y `metrics:read`. Su distribución exacta por rol se especifica en ISS-08.

### 1.6. Política de autenticación y autorización

- Auth0 será el único proveedor de autenticación; no se implementarán formularios propios para validar contraseñas ni flujos OAuth separados en Django o Flask.
- Se habilitará en Auth0 una conexión de base de datos para usuario/contraseña y conexiones sociales para Google y GitHub. “Google” significa iniciar sesión con una cuenta de Google; no requiere acceso a Gmail.
- Ambas interfaces React utilizarán el SDK oficial de Auth0 para SPA y Universal Login.
- React solicitará un access token destinado a la API de la aplicación y lo enviará a Django o Flask según la operación.
- Django y Flask validarán independientemente el access token: firma mediante las claves públicas/JWKS de Auth0, emisor, audiencia y expiración. No deben confiar únicamente en datos de usuario guardados en React ni aceptar el ID token como sustituto del access token de API.
- La API de Auth0 tendrá habilitado RBAC y la opción de incluir los permisos efectivos en el access token (`Add Permissions in the Access Token`). Los cuatro roles y sus asignaciones se administrarán en Auth0.
- Los backends comprobarán el claim `permissions` del access token y exigirán el permiso correspondiente a cada endpoint. React podrá utilizar esos permisos para mostrar u ocultar funciones, pero esa comprobación visual no sustituye la autorización en Django o Flask.
- Los roles no se deducirán del proveedor (Google/GitHub) ni del correo electrónico. Cuando una misma persona necesite utilizar más de un proveedor con una sola identidad, se realizará el account linking en Auth0 mediante un procedimiento controlado.
- El claim `sub` identifica la identidad autenticada y se utilizará para registrar al usuario responsable de las operaciones auditables; no se utilizará para resolver un rol desde una tabla local.
- Se configurarán en Auth0 las URLs permitidas de callback, logout y origen para ambos subdominios, además de las URLs de desarrollo. Se probará el inicio y cierre de sesión desde Administración y Tienda.
- Los secretos de Auth0 permanecerán en variables de entorno y nunca se subirán al repositorio.

### 1.7. Política de base de datos y migraciones

- Django será el propietario del esquema de la base de datos y el único proyecto que ejecutará migraciones.
- Los modelos de Django definirán las tablas de dominio: productos, existencias, movimientos, ventas y detalles de venta. No se crearán tablas locales para administrar usuarios, roles o permisos, ya que esa responsabilidad corresponde a Auth0 RBAC.
- Django será el único backend que creará, editará y eliminará lógicamente productos y ventas, y el único que modificará existencias y registrará movimientos.
- Flask accederá al mismo esquema mediante repositorios/modelos mapeados para consultar las métricas. Su acceso a los datos será de solo lectura; no registrará ni modificará ventas, existencias o movimientos.
- Flask no ejecutará migraciones, no creará tablas y no utilizará `db.create_all()` ni Flask-Migrate.
- Todo cambio de estructura (tabla, columna, relación, índice o restricción) se realizará mediante una migración de Django. Después se actualizará y probará el acceso de lectura correspondiente en Flask.
- Los movimientos conservarán el identificador `sub` de Auth0 del usuario responsable para mantener la trazabilidad, sin requerir una tabla local de usuarios o roles.
- Los nombres de tablas, columnas, tipos, relaciones y restricciones deben mantenerse consistentes entre ambos backends. El contrato del esquema se documentará y se probará mediante pruebas de integración.

### 1.8. Eliminación lógica (`soft_delete`)

- Eliminar un producto o una venta no significa borrar físicamente su registro de PostgreSQL.
- Los productos eliminados lógicamente dejarán de aparecer en las búsquedas y no podrán agregarse a nuevas ventas, pero sus datos seguirán disponibles para las ventas y movimientos históricos que los referencien.
- Al eliminar lógicamente una venta, Django revertirá el efecto de esa venta sobre las existencias y registrará los movimientos de reversión correspondientes. La venta y sus detalles se conservarán para auditoría, pero no se incluirán en las métricas de ventas vigentes.
- Las operaciones de `soft_delete` deben respetar las relaciones y no eliminar físicamente el historial.

### 1.9. Registro automático de movimientos

El historial no se alimentará mediante una pantalla para registrar movimientos manualmente. Django generará los movimientos automáticamente cuando una operación cambie las existencias:

- Cuando un Administrador modifique las existencias de un producto desde Administración.
- Cuando se cree una venta y se descuenten existencias.
- Cuando se edite una venta y el cambio de productos o cantidades modifique las existencias.
- Cuando se elimine lógicamente una venta y se revierta su efecto sobre las existencias.

Cada movimiento registrará, como mínimo, el producto, tipo de operación, saldo anterior, variación firmada, saldo resultante, fecha/hora y usuario responsable. La actualización de existencias y la creación del movimiento deben confirmarse o revertirse juntas.

Los movimientos anteriores se conservarán como registros de auditoría. Al editar o eliminar lógicamente una venta no se modificarán ni borrarán sus movimientos anteriores: se crearán movimientos compensatorios que permitan reconstruir lo ocurrido.

### 1.10. Regla especial del primer precio

Si un producto no tiene precio, el Vendedor podrá introducirlo durante su primera venta. Como el Administrador tiene los mismos permisos de venta, también podrá realizar esta operación. Django validará y asignará el precio únicamente si el producto todavía no tiene uno y como parte de la misma transacción que registra la venta, actualiza existencias y crea los movimientos. Una vez asignado, solo el Administrador podrá modificar el precio vigente desde la interfaz de Administración. Las ventas conservarán el precio unitario histórico utilizado en cada detalle.

### 1.11. Vistas propias en React

No se utilizará Django Admin como panel de trabajo del negocio. Las interfaces serán diseñadas en React.

**Interfaz de Administración:**
1. **Productos:** listado, búsqueda por nombre/color, creación, edición, modificación de existencias y precios, y `soft_delete`.
2. **Ventas:** listado, búsqueda por producto o fechas, creación, edición y `soft_delete`.
3. **Historial de movimientos:** consulta de los cambios de existencias y movimientos generados por ventas.

**Interfaz de Tienda:**
1. **Búsqueda y registro de ventas:** búsqueda por nombre/color, selección de productos y cantidades y creación de ventas.
2. **Dashboard de métricas:** visible para Administradores y Analistas; muestra total vendido por mes y productos más vendidos por unidades. El Analista solo puede consultar este dashboard.

Las interfaces consumirán las APIs de Django. El dashboard consumirá la API de Flask.

---

## 2. Historias de usuario

Cada historia identifica el rol, la necesidad, el propósito, los criterios de aceptación y su origen. Los números de preguntas se refieren a la entrevista y a la revisión del inventario existente.

### US-01 — Administrar productos y variantes

**Rol:** Administrador.  
**Necesito:** crear, consultar, editar y eliminar lógicamente productos con su nombre, color o variante, unidad de medida, existencias y precio.  
**Para:** mantener actualizado el catálogo de la papelería-fotocopiadora.

**Criterios de aceptación:**
- Desde la interfaz de Administración en React, el Administrador puede listar, crear y editar productos mediante la API de Django.
- Se distinguen las variantes de un mismo producto según los atributos definidos, como nombre, color y unidad.
- No se permiten duplicados de la misma combinación de atributos que identifica un producto.
- El Administrador puede eliminar lógicamente un producto mediante `soft_delete`; los registros asociados a ventas y movimientos no se borran físicamente.
- Los productos eliminados lógicamente dejan de aparecer en las búsquedas para nuevas ventas.
- El Vendedor no puede crear, editar ni eliminar productos.

**Origen:** entrevista P1-P4 y revisión del Excel.  
**Issues relacionadas:** ISS-02, ISS-04, ISS-08, ISS-15, ISS-19.

### US-02 — Modificar existencias y registrar movimientos automáticamente

**Rol:** Administrador.  
**Necesito:** modificar la cantidad disponible de un producto desde la gestión de productos en Administración.  
**Para:** mantener actualizadas las existencias de la papelería-fotocopiadora.

**Criterios de aceptación:**
- El Administrador puede modificar las existencias desde la interfaz de Administración.
- Django valida que la cantidad resultante no sea negativa.
- Cada cambio de existencias genera automáticamente un movimiento con producto, tipo de operación, saldo anterior, variación, saldo resultante, fecha/hora y usuario responsable.
- La actualización de existencias y el registro del movimiento se confirman o revierten juntos.
- El Vendedor no puede modificar directamente las existencias.

**Origen:** entrevista P5-P6, P8 y P10.  
**Issues relacionadas:** ISS-04, ISS-05, ISS-08, ISS-15, ISS-19, ISS-20.

### US-03 — Consultar historial de movimientos

**Rol:** Administrador y Auditor, con permisos diferenciados.  
**Necesito:** consultar los movimientos que modificaron las existencias y filtrar el historial por un rango de fechas.  
**Para:** conocer cuándo cambió el inventario, qué operación se realizó y quién fue responsable.

**Criterios de aceptación:**
- El Administrador y el Auditor consultan el historial desde una vista propia de React en el subdominio de Administración. El Auditor solo puede consultar el historial y no puede utilizar las demás funciones administrativas.
- El historial incluye cambios de existencias realizados desde la gestión de productos y movimientos generados por la creación, edición o eliminación lógica de ventas.
- Cada registro muestra producto, tipo de operación, saldo anterior, variación firmada, saldo resultante, fecha/hora y usuario responsable.
- El usuario puede seleccionar fecha inicial y fecha final; Django valida el rango y filtra en el servidor los movimientos comprendidos entre ambas fechas.
- Los movimientos se generan automáticamente desde Django y se conservan aunque la venta o el producto relacionado se elimine lógicamente.
- Administradores y Auditores pueden consultar el historial; Django rechaza solicitudes de Vendedores y Analistas aunque llamen directamente al endpoint.

**Origen:** entrevista P8 y P15.  
**Issues relacionadas:** ISS-05, ISS-06, ISS-08, ISS-18, ISS-19, ISS-20.

### US-04 — Asignar el precio inicial durante la primera venta

**Rol:** Vendedor y Administrador.  
**Necesito:** introducir un precio cuando un producto todavía no tiene uno.  
**Para:** poder registrar su primera venta y dejar establecido un precio vigente.

**Criterios de aceptación:**
- React solicita el precio únicamente cuando el producto no tiene un precio asignado.
- Django valida y asigna ese precio solo si el producto continúa sin uno al confirmar la venta.
- La asignación del precio inicial, el registro de la venta, la actualización de existencias y la creación de movimientos se realizan dentro de la misma transacción.
- Las ventas posteriores reutilizan el precio vigente y el Vendedor no puede modificar un precio ya asignado.
- Si otro proceso asignó el precio antes de confirmar la venta, Django vuelve a validar el estado y no sobrescribe el precio existente sin autorización.

**Origen:** entrevista P11 y P15.  
**Issues relacionadas:** ISS-09, ISS-10, ISS-17, ISS-19.

### US-05 — Modificar el precio vigente de un producto

**Rol:** Administrador.  
**Necesito:** cambiar el precio vigente de un producto.  
**Para:** mantener los precios del catálogo actualizados sin alterar los precios históricos de las ventas.

**Criterios de aceptación:**
- El Administrador modifica el precio desde la interfaz de Administración mediante la API de Django.
- Solo usuarios con rol Administrador pueden modificar el precio vigente.
- Las nuevas ventas utilizan el precio vigente actualizado.
- Los detalles de ventas conservan el precio unitario utilizado cuando fueron registrados.
- El Vendedor no puede modificar un precio que ya fue asignado.

**Origen:** entrevista P9 y P13.  
**Issues relacionadas:** ISS-04, ISS-08, ISS-15, ISS-19.

### US-06 — Gestionar ventas presenciales

**Rol:** Administrador y Vendedor, con permisos diferenciados.  
**Necesito:** registrar una venta presencial; como Administrador, también editarla o eliminarla lógicamente.  
**Para:** mantener un registro correcto de las ventas realizadas en mostrador y las existencias.

**Criterios de aceptación:**
- El Vendedor puede seleccionar uno o varios productos y especificar las cantidades desde la interfaz de Tienda.
- El Administrador puede crear ventas desde Administración y también utilizar la interfaz de Tienda para registrar ventas.
- React envía la operación a Django para validación y registro.
- Django calcula el total en el backend usando los precios correspondientes y las cantidades; no confía en un total enviado por React.
- No se permite vender más unidades de las existencias disponibles.
- El Administrador puede editar y eliminar lógicamente ventas desde la interfaz de Administración.
- El Vendedor puede crear ventas, pero no editarlas ni eliminarlas lógicamente.
- Al editar una venta, Django ajusta las existencias según la diferencia entre la venta anterior y la nueva, y registra los movimientos compensatorios dentro de una misma transacción.
- Al eliminar lógicamente una venta, Django revierte el descuento de existencias y registra el movimiento correspondiente, sin borrar físicamente la venta ni su historial.
- Cada detalle conserva el precio unitario histórico utilizado en la venta.
- No se manejan descuentos ni pagos en línea.

**Origen:** entrevista P7 y P9-P11.  
**Issues relacionadas:** ISS-02, ISS-08, ISS-09, ISS-10, ISS-16, ISS-17, ISS-19, ISS-20.

### US-07 — Consultar métricas de ventas

**Rol:** Administrador y Analista, con permisos diferenciados.  
**Necesito:** consultar el total vendido por mes y los productos más vendidos.  
**Para:** conocer el comportamiento de las ventas del negocio.

**Criterios de aceptación:**
- El Administrador consulta las métricas desde el dashboard de React en el subdominio de Tienda.
- React obtiene los datos mediante la API de Flask.
- Se muestra el total vendido por mes y el ranking de productos más vendidos por unidades.
- No se calculan ganancias porque no se dispone de datos de costos de adquisición.
- Administradores y Analistas pueden consultar las métricas; Flask verifica ambos roles en el backend. El Analista solo puede consultar métricas.
- Las ventas eliminadas lógicamente no se consideran en las métricas.
- Vendedores y Auditores no pueden acceder a los datos de métricas ni directamente a los endpoints de Flask.

**Origen:** entrevista P12 y P14-P15.  
**Issues relacionadas:** ISS-08, ISS-11, ISS-14, ISS-17, ISS-19, ISS-20.

### US-08 — Buscar y consultar productos

**Rol:** Administrador y Vendedor.  
**Necesito:** buscar productos por nombre y filtrar por color.  
**Para:** encontrar rápidamente los artículos que necesito administrar o registrar en una venta.

**Criterios de aceptación:**
- React consulta el catálogo mediante la API de Django.
- El Administrador puede buscar productos desde Administración y el Vendedor desde Tienda.
- El Administrador también puede utilizar la búsqueda desde Tienda.
- Se puede buscar por nombre y filtrar por color.
- Los resultados muestran los datos necesarios para identificar el producto, su precio vigente y sus existencias.
- Los productos eliminados lógicamente no aparecen como disponibles para nuevas ventas.
- La búsqueda, los filtros, la paginación y el ordenamiento se ejecutan en el servidor.
- Solo se permiten campos de ordenamiento definidos por el backend.

**Origen:** entrevista P15-P16 y revisión del Excel.  
**Issues relacionadas:** ISS-04, ISS-12, ISS-15, ISS-17, ISS-21.

### US-09 — Iniciar sesión y acceder según el rol

**Rol:** Administrador, Vendedor, Analista y Auditor.  
**Necesito:** iniciar sesión con mi cuenta y tener acceso únicamente a las funciones permitidas para mi rol.  
**Para:** proteger la información y las operaciones del sistema.

**Criterios de aceptación:**
- Auth0 permite iniciar sesión mediante usuario/contraseña, Google y GitHub.
- Los cuatro roles (Administrador, Vendedor, Analista y Auditor) se crean y asignan mediante Auth0 RBAC.
- Los roles de Auth0 agrupan los permisos definidos para la API; los permisos asignados al usuario aparecen en el claim `permissions` de su access token.
- Ambas interfaces React utilizan Auth0 Universal Login y obtienen un access token destinado a las APIs del sistema.
- React envía el access token a Django o Flask según la operación.
- Django y Flask validan firma, emisor, audiencia y expiración del access token, y comprueban los permisos requeridos en cada endpoint.
- El claim `sub` identifica la identidad autenticada y se utiliza para registrar al responsable de las operaciones auditables.
- Administración permite el acceso a Administradores y Auditores; el Auditor solo puede consultar el historial.
- Tienda permite el acceso a Administradores, Vendedores y Analistas; el Analista solo puede consultar las métricas y el Vendedor solo puede buscar productos y crear ventas. El Administrador puede utilizar todas las funciones de ambas interfaces.
- React utiliza los permisos del usuario para presentar las funciones permitidas, sin sustituir la autorización obligatoria de los backends.
- El cierre de sesión limpia el estado de autenticación y los datos del usuario anterior en ambas interfaces.
- Las credenciales y secretos no se guardan en el repositorio.

**Origen:** entrevista P14-P15 y P17; requisito adicional de la rúbrica.  
**Issues relacionadas:** ISS-01, ISS-07, ISS-08, ISS-13, ISS-22, ISS-23.

### US-10 — Utilizar el sistema desde computadora y celular

**Rol:** Administrador, Vendedor, Analista y Auditor.  
**Necesito:** utilizar las funciones correspondientes a mi rol desde distintos tamaños de pantalla y recibir información clara cuando una operación esté cargando o falle.  
**Para:** trabajar sin depender de un único dispositivo y evitar errores de uso.

**Criterios de aceptación:**
- Las interfaces de Administración y Tienda se adaptan a computadora y celular.
- Las consultas muestran estados de carga, ausencia de resultados y error, con posibilidad de reintentar.
- Los formularios conservan los datos ingresados si ocurre un error recuperable.
- Las tareas principales pueden utilizarse con teclado.
- Las búsquedas rápidas no muestran resultados obsoletos de solicitudes anteriores.
- Al cerrar sesión y entrar con otro usuario o rol se limpia el estado de la sesión anterior.

**Origen:** entrevista P17 y rúbrica.  
**Issues relacionadas:** ISS-13, ISS-14, ISS-15, ISS-16, ISS-17, ISS-18, ISS-22, ISS-23.

### US-11 — Importar el inventario inicial desde Excel

**Rol:** Administrador.  
**Necesito:** importar el inventario existente desde el archivo Excel.  
**Para:** cargar los productos iniciales sin registrarlos uno por uno.

**Criterios de aceptación:**
- Existe un comando o script reproducible de importación que utiliza la estructura definida por Django.
- Se conservan los nombres, colores, unidades, cantidades y precios que estén disponibles en el Excel.
- Los precios vacíos permanecen sin asignar; no se inventan valores.
- Las variantes se identifican correctamente y se detectan filas duplicadas o inconsistentes.
- Se informa qué filas fueron importadas y cuáles necesitan revisión.

**Origen:** entrevista P1-P2 y revisión del Excel.  
**Issues relacionadas:** ISS-02, ISS-03, ISS-24.

---

## 3. Resumen de issues y relación con historias de usuario

Las fechas son propuestas para organizar el trabajo y deben reflejarse en los campos **Start date** y **Due date** de GitHub Projects. Los cuatro roles definidos son Administrador, Vendedor, Analista y Auditor.

| ID | Título | Historias relacionadas | Inicio | Fecha límite |
|---|---|---|---|---|
| ISS-01 | Preparar repositorio, Docker Compose y los dos subdominios de frontend | US-09, US-10 | 06/12 | 07/12 |
| ISS-02 | Definir el esquema completo y las migraciones exclusivas de Django | US-01, US-02, US-03, US-06, US-11 | 06/12 | 07/12 |
| ISS-03 | Crear importador reproducible del inventario Excel | US-11 | 07/12 | 08/12 |
| ISS-04 | Implementar API Django para gestión de productos, existencias y precios | US-01, US-02, US-05, US-08 | 07/12 | 09/12 |
| ISS-05 | Implementar registro automático de movimientos de inventario en Django | US-02, US-03, US-06 | 08/12 | 10/12 |
| ISS-06 | Implementar API Django para consultar el historial con filtro por rango de fechas | US-03 | 09/12 | 10/12 |
| ISS-07 | Integrar Auth0 para autenticación compartida | US-09 | 06/12 | 09/12 |
| ISS-08 | Aplicar autorización por rol en Django y Flask | US-01 a US-09 | 08/12 | 10/12 |
| ISS-09 | Implementar API Django para gestionar y buscar ventas | US-04, US-06 | 09/12 | 11/12 |
| ISS-10 | Asegurar atomicidad de ventas, existencias y movimientos | US-02, US-03, US-04, US-06 | 10/12 | 11/12 |
| ISS-11 | Implementar API Flask de solo lectura para métricas de ventas | US-07 | 10/12 | 12/12 |
| ISS-12 | Implementar búsqueda, filtros y paginación de productos en API Django | US-08 | 09/12 | 10/12 |
| ISS-13 | Integrar Auth0 en React y navegación según rol y subdominio | US-09, US-10 | 08/12 | 10/12 |
| ISS-14 | Crear dashboard de métricas para Administradores y Analistas en Tienda | US-07, US-09, US-10 | 11/12 | 13/12 |
| ISS-15 | Crear interfaz administrativa de productos e inventario en React | US-01, US-02, US-05, US-08, US-09, US-10 | 10/12 | 13/12 |
| ISS-16 | Crear interfaz administrativa de gestión y búsqueda de ventas en React | US-06, US-09, US-10 | 11/12 | 14/12 |
| ISS-17 | Crear interfaz de Tienda para búsqueda y registro de ventas en React | US-04, US-06, US-07, US-08, US-10 | 11/12 | 14/12 |
| ISS-18 | Crear vista de historial para Administradores y Auditores en React | US-03, US-09, US-10 | 12/12 | 14/12 |
| ISS-19 | Implementar pruebas automatizadas de reglas, permisos y operaciones de ventas | US-01 a US-09 | 12/12 | 15/12 |
| ISS-20 | Verificar trazabilidad automática de movimientos y consistencia de métricas | US-02, US-03, US-06, US-07 | 12/12 | 15/12 |
| ISS-21 | Generar datos sintéticos y completar listas del lado del servidor | US-08, US-11 | 13/12 | 15/12 |
| ISS-22 | Completar estados de interfaz, responsive y accesibilidad por teclado | US-10 | 14/12 | 15/12 |
| ISS-23 | Desplegar las dos interfaces y las APIs con HTTPS | US-09, US-10 | 15/12 | 16/12 |
| ISS-24 | Completar documentación, trazabilidad e informes | US-01 a US-11 | 06/12 | 17/12 |

**Nota sobre ISS-16:** la antigua propuesta de ISS-16 como una vista separada para entradas y ajustes de inventario queda descartada. La ISS-16 de este plan tiene una responsabilidad nueva y distinta: la interfaz administrativa para gestionar y buscar ventas. No es necesario crear una pantalla independiente de entradas y ajustes; los cambios de existencias se realizan desde la gestión de productos en ISS-15 y Django registra los movimientos automáticamente.

---

## 4. Issues listas para copiar en GitHub

Cada bloque contiene título, historias de usuario relacionadas, descripción, criterios de aceptación, dependencias y trazabilidad. Los identificadores ISS-01 a ISS-24 se conservan para evitar renumerar el tablero existente. La ISS-16 se utiliza ahora para la interfaz administrativa de ventas; si una issue antigua ISS-16 ya fue creada con el propósito de entradas y ajustes de inventario, edita su título y cuerpo en lugar de crear un duplicado.

### ISS-01 — Preparar repositorio, Docker Compose y los dos subdominios de frontend

**Historias de usuario relacionadas:** US-09, US-10.

**Descripción**  
Preparar la estructura del repositorio y Docker Compose para ejecutar React, Django, Flask y PostgreSQL. React debe proporcionar dos interfaces de frontend: Administración y Tienda, desplegadas bajo dos subdominios. Pueden compartir código y componentes, pero cada subdominio mostrará las funciones correspondientes a sus roles.

**Criterios de aceptación**
- [ ] El repositorio contiene la estructura inicial para React, Django y Flask.
- [ ] La solución React puede servir la interfaz de Administración y la interfaz de Tienda bajo hosts diferentes.
- [ ] Docker Compose levanta los servicios necesarios con un solo comando.
- [ ] Django y Flask se conectan a la misma base PostgreSQL mediante la red interna de Docker.
- [ ] Las interfaces pueden comunicarse con las APIs sin exponer PostgreSQL públicamente.
- [ ] Los secretos se administran mediante variables de entorno y no se suben al repositorio.
- [ ] Se documentan los comandos para levantar, detener y revisar los servicios.

**Dependencias:** ninguna.  
**Fechas propuestas:** inicio 06/12/2026 — límite 07/12/2026.  
**Origen:** rúbrica de Docker Compose y PostgreSQL; decisión de dos subdominios.

### ISS-02 — Definir el esquema completo y las migraciones exclusivas de Django

**Historias de usuario relacionadas:** US-01, US-02, US-03, US-06, US-11.

**Descripción**  
Definir en Django los modelos y el esquema de todas las tablas del dominio que utilizarán ambos backends. Django será el único responsable de generar y ejecutar migraciones. El esquema incluirá productos, variantes, existencias, movimientos, ventas y detalles de venta. La administración de identidades, roles y permisos se realizará en Auth0 y no requerirá tablas locales de usuarios o roles.

**Criterios de aceptación**
- [ ] Los modelos de Django representan todas las tablas de negocio necesarias para el sistema, incluidas las de productos, existencias, movimientos, ventas y detalles de venta.
- [ ] No se crean tablas locales para administrar usuarios, roles o permisos; Auth0 es responsable de esa administración.
- [ ] Los movimientos pueden conservar el `sub` de Auth0 del usuario responsable para auditoría.
- [ ] Se define cómo se implementará `soft_delete` para productos y ventas sin borrar físicamente sus registros.
- [ ] Las migraciones se generan y ejecutan exclusivamente mediante Django.
- [ ] Se documenta el comando oficial para crear y aplicar migraciones.
- [ ] Flask se conecta al mismo esquema y consulta las tablas necesarias para las métricas sin modificar datos operativos.
- [ ] Flask no utiliza `db.create_all()`, Flask-Migrate ni comandos equivalentes para modificar el esquema.
- [ ] Se documentan nombres de tablas, columnas, relaciones, tipos y restricciones que debe respetar Flask.
- [ ] Las restricciones importantes, como identificadores únicos y relaciones, están definidas en PostgreSQL mediante migraciones de Django.
- [ ] El modelo conserva las relaciones necesarias para consultar ventas y movimientos históricos aunque un producto o venta se elimine lógicamente.

**Dependencias:** ISS-01.  
**Fechas propuestas:** inicio 06/12/2026 — límite 07/12/2026.  
**Origen:** arquitectura acordada y rúbrica de PostgreSQL, Docker y arquitectura por capas.

### ISS-03 — Crear importador reproducible del inventario Excel

**Historias de usuario relacionadas:** US-11.

**Descripción**  
Crear un comando o script reproducible para importar el inventario existente desde Excel utilizando los modelos y el esquema gestionados por Django.

**Criterios de aceptación**
- [ ] El archivo se puede importar mediante un comando documentado.
- [ ] Se conservan nombre, color, unidad, cantidad y precio cuando esos datos existan.
- [ ] Los precios vacíos permanecen sin asignar; no se inventan valores.
- [ ] Se identifican duplicados, variantes ambiguas y filas incompletas.
- [ ] La importación informa cuántos registros se crearon y cuáles requieren revisión.
- [ ] Ejecutar el proceso más de una vez no duplica registros sin control.
- [ ] La importación utiliza los modelos y servicios de Django y no crea tablas por fuera de las migraciones.

**Dependencias:** ISS-02.  
**Fechas propuestas:** inicio 07/12/2026 — límite 08/12/2026.  
**Origen:** entrevista P1-P2 y revisión del Excel.

### ISS-04 — Implementar API Django para gestión de productos, existencias y precios

**Historias de usuario relacionadas:** US-01, US-02, US-05, US-08.

**Descripción**  
Implementar por capas los endpoints de Django que React utilizará para consultar, crear, editar y eliminar lógicamente productos y variantes, así como modificar sus precios y existencias. Esta API será el punto de acceso para la gestión del catálogo; no se utilizará Django Admin como interfaz del negocio.

**Criterios de aceptación**
- [ ] Existen endpoints para listar, consultar, crear y editar productos.
- [ ] Existe un endpoint para eliminar productos mediante `soft_delete`, sin borrar físicamente registros relacionados con ventas o movimientos.
- [ ] Existen endpoints protegidos para modificar el precio vigente y las existencias.
- [ ] Cada cambio de existencias pasa por la lógica de negocio de Django que genera el movimiento correspondiente.
- [ ] Se valida la combinación de atributos que identifica una variante y se rechazan duplicados.
- [ ] Se impide que las existencias resultantes sean negativas.
- [ ] Los endpoints validan los datos recibidos y devuelven errores consistentes.
- [ ] Solo Administradores pueden crear, editar, eliminar lógicamente productos y modificar precios o existencias.
- [ ] La API devuelve los campos necesarios para las vistas administrativas y la búsqueda de Administración y Tienda.
- [ ] Los productos eliminados lógicamente no se ofrecen para nuevas ventas.
- [ ] La lógica de negocio no está concentrada directamente en las vistas/controladores; se separan las responsabilidades por capas.

**Dependencias:** ISS-02, ISS-07, ISS-08.  
**Fechas propuestas:** inicio 07/12/2026 — límite 09/12/2026.  
**Origen:** entrevista P2-P6 y P10/P13; RN-01, RN-02 y RN-06.

### ISS-05 — Implementar registro automático de movimientos de inventario en Django

**Historias de usuario relacionadas:** US-02, US-03, US-06.

**Descripción**  
Implementar en la capa de servicios de Django la lógica que genera automáticamente un movimiento cada vez que una operación modifica las existencias de un producto. Se incluyen los cambios de existencias realizados desde Administración y los efectos de crear, editar o eliminar lógicamente una venta. No se construirá una pantalla independiente para registrar entradas y ajustes: las modificaciones de existencias se harán desde la gestión de productos y los movimientos se crearán automáticamente.

**Criterios de aceptación**
- [ ] Al aumentar o disminuir las existencias de un producto desde su edición, Django registra automáticamente un movimiento.
- [ ] Al crear una venta, Django registra los movimientos de salida correspondientes.
- [ ] Al editar una venta, Django registra los movimientos compensatorios que reflejan el cambio entre la venta anterior y la nueva.
- [ ] Al eliminar lógicamente una venta, Django registra los movimientos de reversión de las existencias.
- [ ] Cada movimiento guarda producto, tipo de operación, saldo anterior, variación firmada, saldo resultante, fecha/hora y usuario responsable.
- [ ] El cambio de existencias y la creación del movimiento se confirman o revierten juntos.
- [ ] Los movimientos anteriores no se modifican ni se eliminan al editar o eliminar lógicamente una venta.
- [ ] Las existencias nunca quedan negativas.
- [ ] Solo Django escribe en la estructura de movimientos; Flask no la modifica.

**Dependencias:** ISS-02, ISS-07.  
**Fechas propuestas:** inicio 08/12/2026 — límite 10/12/2026.  
**Origen:** entrevista P5-P8 y P10; RN-02 y RN-03; decisión de registro automático.

### ISS-06 — Implementar API Django para consultar el historial con filtro por rango de fechas

**Historias de usuario relacionadas:** US-03.

**Descripción**  
Implementar endpoints de lectura en Django para que React muestre el historial generado automáticamente. La consulta estará disponible para Administradores y Auditores y permitirá filtrar por fecha inicial y fecha final.

**Criterios de aceptación**
- [ ] Existe un endpoint para consultar el historial de movimientos.
- [ ] La respuesta incluye producto, tipo de operación, saldo anterior, variación, saldo resultante, fecha/hora y usuario responsable.
- [ ] Se pueden identificar movimientos asociados a una venta y movimientos originados por la modificación de existencias de un producto.
- [ ] El historial puede filtrarse por fecha inicial y fecha final; el filtro se ejecuta en Django/SQL.
- [ ] Se valida que la fecha inicial no sea posterior a la fecha final.
- [ ] Los resultados se paginan en el servidor.
- [ ] Los movimientos relacionados con productos o ventas eliminados lógicamente siguen siendo consultables.
- [ ] Administradores y Auditores pueden consultar el historial; Vendedores y Analistas reciben acceso denegado.

**Dependencias:** ISS-02, ISS-05, ISS-07, ISS-08.  
**Fechas propuestas:** inicio 09/12/2026 — límite 10/12/2026.  
**Origen:** entrevista P8 y P15; RN-03.

### ISS-07 — Integrar Auth0 para autenticación compartida

**Historias de usuario relacionadas:** US-09.

**Descripción**  
Configurar Auth0 como proveedor centralizado de autenticación para las interfaces de Administración y Tienda. Deben estar disponibles los tres métodos exigidos: usuario/contraseña, Google y GitHub. Django y Flask validarán los access tokens de Auth0.

**Criterios de aceptación**
- [ ] Auth0 tiene habilitada una conexión de base de datos para usuario/contraseña.
- [ ] Auth0 tiene habilitada la conexión social de Google.
- [ ] Auth0 tiene habilitada la conexión social de GitHub.
- [ ] Se define una API/audience para los access tokens que consumen Django y Flask.
- [ ] El claim `sub` del access token identifica de forma estable la identidad autenticada y puede utilizarse para la trazabilidad de las operaciones.
- [ ] Se configuran callback, logout y allowed origins para los dos subdominios y para desarrollo local.
- [ ] Los secretos y credenciales de Auth0 se almacenan en variables de entorno.
- [ ] Django y Flask pueden validar firma, emisor, audiencia y expiración del access token.

**Dependencias:** ISS-01.  
**Fechas propuestas:** inicio 06/12/2026 — límite 09/12/2026.  
**Origen:** requisito de autenticación de la rúbrica y experiencia previa con Auth0.

### ISS-08 — Aplicar autorización por rol en Django y Flask

**Historias de usuario relacionadas:** US-01, US-02, US-03, US-04, US-05, US-06, US-07, US-08, US-09.

**Descripción**  
Configurar Auth0 RBAC para Administrador, Vendedor, Analista y Auditor, definir los permisos de la API y asignar los roles a los usuarios. Implementar en Django y Flask la comprobación de los permisos incluidos en el claim `permissions` del access token. La autorización se aplicará en cada endpoint, independientemente de la visibilidad de botones o rutas en React.

**Matriz de permisos de la API**

| Permiso | Administrador | Vendedor | Analista | Auditor |
|---|:---:|:---:|:---:|:---:|
| `products:read` | Sí | Sí | No | No |
| `products:create` | Sí | No | No | No |
| `products:update` | Sí | No | No | No |
| `products:delete` | Sí | No | No | No |
| `inventory:update` | Sí | No | No | No |
| `prices:update` | Sí | No | No | No |
| `sales:create` | Sí | Sí | No | No |
| `sales:read` | Sí | No | No | No |
| `sales:update` | Sí | No | No | No |
| `sales:delete` | Sí | No | No | No |
| `inventory-history:read` | Sí | No | No | Sí |
| `metrics:read` | Sí | No | Sí | No |

El Administrador tendrá todos los permisos de la API. Los otros roles recibirán exclusivamente los permisos indicados en la tabla.

**Criterios de aceptación**
- [ ] En Auth0 se habilita RBAC para la API de la aplicación.
- [ ] En Auth0 se habilita `Add Permissions in the Access Token` para incluir el claim `permissions`.
- [ ] Se crean los permisos de la API indicados en la matriz.
- [ ] Se crean los roles Administrador, Vendedor, Analista y Auditor en Auth0 y se les asignan los permisos de la matriz.
- [ ] Se asignan los roles de Auth0 a las cuentas correspondientes, sin deducirlos del proveedor de identidad ni del correo electrónico.
- [ ] Se asigna el rol Administrador a las cuentas de Sandro Ticona y Reynaldo Ticona; ambos reciben exactamente los mismos permisos.
- [ ] Los access tokens emitidos para la API contienen los permisos efectivos del usuario en el claim `permissions`.
- [ ] Django y Flask validan el access token antes de comprobar sus permisos.
- [ ] Los endpoints de creación, edición y `soft_delete` de productos solo permiten Administradores.
- [ ] Los endpoints de modificación de existencias y precios solo permiten Administradores.
- [ ] Los endpoints de búsqueda de productos permiten Administradores y Vendedores.
- [ ] Los endpoints de creación de ventas permiten Administradores y Vendedores.
- [ ] Los endpoints de edición y `soft_delete` de ventas solo permiten Administradores.
- [ ] La búsqueda de ventas y las operaciones de productos/ventas solo permiten Administradores, excepto crear ventas, que también permite Vendedores.
- [ ] El historial permite Administradores y Auditores; el Auditor no obtiene permisos adicionales.
- [ ] Las métricas Flask permiten Administradores y Analistas; el Analista no obtiene permisos adicionales.
- [ ] Las solicitudes no autenticadas se rechazan.
- [ ] Las solicitudes autenticadas pero sin el permiso requerido reciben HTTP `403 Forbidden`; las solicitudes sin token válido reciben HTTP `401 Unauthorized`.
- [ ] Django y Flask comprueban permisos concretos del claim `permissions`, no nombres de roles ni datos enviados por React.
- [ ] Se prueban solicitudes directas con los cuatro roles para comprobar que ocultar botones en React no sea la única protección.
- [ ] Se comprueba que Analistas no consulten productos, ventas ni historial.
- [ ] Se comprueba que Auditores no consulten métricas, productos ni ventas.

**Dependencias:** ISS-07.  
**Fechas propuestas:** inicio 08/12/2026 — límite 10/12/2026.  
**Origen:** historias US-01 a US-09 y requisito de autorización por rol en ambos backends.

### ISS-09 — Implementar API Django para gestionar y buscar ventas

**Historias de usuario relacionadas:** US-04, US-06.

**Descripción**  
Implementar por capas los endpoints de Django para crear, consultar, editar y eliminar lógicamente ventas presenciales. Los Vendedores y Administradores podrán crear ventas; solo los Administradores podrán editarlas, eliminarlas lógicamente y consultar el listado administrativo con filtros por producto y fechas.

**Criterios de aceptación**
- [ ] Existe un endpoint para crear una venta con uno o varios productos y sus cantidades.
- [ ] Django calcula el total en el backend usando el precio vigente y las cantidades; no confía en un total enviado por React.
- [ ] Si un producto no tiene precio, se acepta un precio inicial conforme a la regla de primera venta.
- [ ] Cada detalle de venta conserva el precio unitario utilizado en esa venta.
- [ ] Existe un endpoint para consultar ventas y sus detalles.
- [ ] Existe un endpoint para editar una venta, protegido para Administradores.
- [ ] Existe un endpoint para eliminar lógicamente una venta, protegido para Administradores.
- [ ] Existe búsqueda administrativa de ventas por producto y por rango de fechas, con filtros y paginación en servidor.
- [ ] Los Vendedores pueden crear ventas, pero no editar, eliminar ni consultar el listado administrativo de ventas.
- [ ] La lógica se implementa por capas y no se concentra directamente en las vistas/controladores.

**Dependencias:** ISS-02, ISS-07, ISS-08.  
**Fechas propuestas:** inicio 09/12/2026 — límite 11/12/2026.  
**Origen:** entrevista P7, P9-P11 y decisión de centralizar ventas en Django.

### ISS-10 — Asegurar atomicidad de ventas, existencias y movimientos

**Historias de usuario relacionadas:** US-02, US-03, US-04, US-06.

**Descripción**  
Asegurar que la creación, edición y eliminación lógica de una venta, sus detalles, la asignación del precio inicial cuando corresponda, la actualización de existencias y la creación de movimientos se ejecuten de forma atómica en PostgreSQL desde Django.

**Criterios de aceptación**
- [ ] No se permite vender más unidades de las disponibles.
- [ ] Se controla la concurrencia para evitar que dos ventas consuman las mismas existencias por encima del saldo disponible.
- [ ] La creación de venta, detalles, descuento de existencias y movimientos se confirman juntos.
- [ ] Al editar una venta, la diferencia de existencias entre la venta anterior y la nueva se aplica dentro de una misma transacción.
- [ ] Al eliminar lógicamente una venta, se revierten sus efectos sobre las existencias y se registra el movimiento correspondiente dentro de la misma transacción.
- [ ] Si falla una validación o escritura, no queda una venta parcial ni una modificación parcial de existencias o movimientos.
- [ ] La asignación de un primer precio solo ocurre si el producto sigue sin precio al confirmar la transacción.
- [ ] Los movimientos existentes no se sobrescriben; los cambios se representan con nuevos movimientos compensatorios.
- [ ] Las ventas y sus detalles eliminados lógicamente se conservan para auditoría.

**Dependencias:** ISS-02, ISS-05, ISS-09.  
**Fechas propuestas:** inicio 10/12/2026 — límite 11/12/2026.  
**Origen:** entrevista P7-P11; RN-02, RN-03, RN-07, RN-08 y RN-09.

### ISS-11 — Implementar API Flask de solo lectura para métricas de ventas

**Historias de usuario relacionadas:** US-07.

**Descripción**  
Implementar servicios y endpoints Flask para calcular y devolver las métricas que React mostrará en el dashboard del subdominio de Tienda. Flask consultará las ventas administradas por Django y no realizará escrituras sobre los datos del negocio.

**Criterios de aceptación**
- [ ] Se calcula el total vendido agrupado por mes.
- [ ] Se obtiene el ranking de productos más vendidos por unidades.
- [ ] Las métricas se calculan en Flask consultando PostgreSQL.
- [ ] Las ventas eliminadas lógicamente se excluyen de los cálculos.
- [ ] No se calculan ganancias ni márgenes.
- [ ] Los endpoints están protegidos para que solo Administradores y Analistas consulten las métricas.
- [ ] Flask utiliza acceso de solo lectura a las tablas de negocio y no modifica ventas, existencias ni movimientos.
- [ ] Los resultados admiten filtros de período cuando corresponda y se documentan sus parámetros.

**Dependencias:** ISS-02, ISS-07, ISS-08, ISS-09.  
**Fechas propuestas:** inicio 10/12/2026 — límite 12/12/2026.  
**Origen:** entrevista P12 y P14-P15; RN-10 y RN-11.

### ISS-12 — Implementar búsqueda, filtros y paginación de productos en API Django

**Historias de usuario relacionadas:** US-08.

**Descripción**  
Implementar endpoints Django para que las interfaces de Administración y Tienda consulten productos. La búsqueda por nombre, los filtros por color, la paginación y el ordenamiento se ejecutarán en el servidor.

**Criterios de aceptación**
- [ ] Se puede buscar por nombre.
- [ ] Se puede filtrar por color y por otros campos definidos para el catálogo.
- [ ] La respuesta incluye los datos necesarios para identificar el producto, su precio vigente y sus existencias.
- [ ] Los productos eliminados lógicamente no aparecen como disponibles para nuevas ventas.
- [ ] Administración y Tienda consumen una estructura de respuesta consistente.
- [ ] La paginación se ejecuta en PostgreSQL/backend, no descargando todos los registros a React.
- [ ] El ordenamiento se limita a una lista permitida de campos y direcciones.
- [ ] Los parámetros inválidos producen errores controlados.

**Dependencias:** ISS-02, ISS-04, ISS-07.  
**Fechas propuestas:** inicio 09/12/2026 — límite 10/12/2026.  
**Origen:** entrevista P15-P16 y rúbrica de listas del lado del servidor.

### ISS-13 — Integrar Auth0 en React y navegación según rol y subdominio

**Historias de usuario relacionadas:** US-09, US-10.

**Descripción**  
Integrar el SDK de Auth0 en las interfaces React de Administración y Tienda, utilizar Universal Login y construir los flujos de inicio/cierre de sesión y navegación según los permisos efectivos del usuario y el subdominio. React solicitará el access token para las APIs y lo enviará a Django o Flask según la funcionalidad.

**Criterios de aceptación**
- [ ] Ambas interfaces redirigen a Auth0 Universal Login para iniciar sesión.
- [ ] Se pueden seleccionar los métodos habilitados en Auth0: usuario/contraseña, Google y GitHub.
- [ ] React obtiene y adjunta el access token en las solicitudes a Django y Flask.
- [ ] Un Vendedor no puede utilizar la interfaz de Administración.
- [ ] Administradores y Vendedores pueden utilizar la interfaz de Tienda.
- [ ] La navegación presenta únicamente las funciones correspondientes a los permisos del usuario incluidos en el claim `permissions` del access token.
- [ ] La opción de métricas se muestra a Administradores y Analistas dentro de Tienda; el Analista solo puede consultar este dashboard.
- [ ] El cierre de sesión limpia token, datos y estado de la sesión en la interfaz activa.
- [ ] Al iniciar sesión con otra cuenta no se conservan datos del usuario anterior.
- [ ] Las rutas protegidas no muestran contenido privado a usuarios no autorizados.
- [ ] La protección de React complementa, pero no sustituye, la autorización de los backends.

**Dependencias:** ISS-07.  
**Fechas propuestas:** inicio 08/12/2026 — límite 10/12/2026.  
**Origen:** entrevista P14-P15 y P17; requisito de autenticación y navegación por rol.

### ISS-14 — Crear dashboard de métricas para Administradores y Analistas en Tienda

**Historias de usuario relacionadas:** US-07, US-09, US-10.

**Descripción**  
Diseñar e implementar en React un dashboard de métricas dentro del subdominio de Tienda. Aunque se encuentre en esa interfaz, será accesible para Administradores y Analistas. Los datos serán calculados y proporcionados por Flask.

**Criterios de aceptación**
- [ ] El dashboard se encuentra dentro de la interfaz de Tienda.
- [ ] El dashboard muestra el total vendido por mes.
- [ ] El dashboard muestra los productos más vendidos por unidades.
- [ ] React obtiene los resultados desde la API de Flask.
- [ ] La vista tiene diseño propio y no depende del Django Admin predeterminado.
- [ ] Administradores y Analistas pueden acceder a la vista. El Analista no puede acceder a otras vistas o endpoints del sistema.
- [ ] Flask rechaza las solicitudes de métricas de Vendedores y Auditores.
- [ ] Se muestran estados de carga, error y ausencia de datos.

**Dependencias:** ISS-11, ISS-13.  
**Fechas propuestas:** inicio 11/12/2026 — límite 13/12/2026.  
**Origen:** entrevista P12 y P14-P15; RN-10 y RN-11; requisito de panel propio.

### ISS-15 — Crear interfaz administrativa de productos e inventario en React

**Historias de usuario relacionadas:** US-01, US-02, US-05, US-08, US-09, US-10.

**Descripción**  
Diseñar e implementar la sección de productos de la interfaz de Administración. El Administrador podrá consultar y buscar productos, crear y editar sus datos, modificar existencias y precios, y eliminarlos lógicamente. No se construirá una pantalla separada para entradas y ajustes de inventario: el cambio de existencias se realizará desde la gestión del producto y Django registrará el movimiento automáticamente.

**Criterios de aceptación**
- [ ] Existe un listado paginado de productos.
- [ ] El Administrador puede buscar productos por nombre y color.
- [ ] Existe un formulario propio para crear productos y variantes.
- [ ] Existe un formulario propio para editar datos de productos.
- [ ] El Administrador puede modificar las existencias y el precio vigente desde la gestión del producto.
- [ ] El Administrador puede ejecutar `soft_delete` de un producto con confirmación de la acción.
- [ ] La interfaz informa que el cambio de existencias genera un movimiento en el historial.
- [ ] Los formularios validan campos requeridos y muestran errores de backend.
- [ ] La vista consume la API de Django.
- [ ] Solo Administradores pueden acceder y realizar modificaciones; el Auditor únicamente puede consultar el historial.
- [ ] Los productos eliminados lógicamente no se ofrecen en la búsqueda para nuevas ventas.

**Dependencias:** ISS-04, ISS-08, ISS-12, ISS-13.  
**Fechas propuestas:** inicio 10/12/2026 — límite 13/12/2026.  
**Origen:** entrevista P2-P6 y P13; US-01, US-02 y US-05; requisito de panel administrativo propio.

### ISS-16 — Crear interfaz administrativa de gestión y búsqueda de ventas en React

**Historias de usuario relacionadas:** US-06, US-09, US-10.

**Descripción**  
Diseñar e implementar en el subdominio de Administración la interfaz para consultar, crear, editar y eliminar lógicamente ventas. Esta issue reemplaza el propósito anterior de una vista separada de entradas y ajustes de inventario; no debe duplicar la gestión de existencias de ISS-15.

**Criterios de aceptación**
- [ ] Existe un listado paginado de ventas.
- [ ] El Administrador puede buscar ventas por producto.
- [ ] El Administrador puede filtrar ventas por fecha o rango de fechas.
- [ ] El Administrador puede crear una venta desde la interfaz de Administración.
- [ ] El Administrador puede editar una venta existente.
- [ ] El Administrador puede eliminar lógicamente una venta mediante `soft_delete`, con confirmación de la acción.
- [ ] Las ediciones y eliminaciones muestran claramente que las existencias se ajustarán y que el historial registrará los movimientos correspondientes.
- [ ] React consume la API de Django y no modifica la base de datos directamente.
- [ ] Solo Administradores pueden acceder a esta interfaz y ejecutar sus operaciones; los demás roles no pueden gestionar ventas.
- [ ] Se muestran estados de carga, error y ausencia de resultados.

**Dependencias:** ISS-08, ISS-09, ISS-10, ISS-13.  
**Fechas propuestas:** inicio 11/12/2026 — límite 14/12/2026.  
**Origen:** alcance funcional acordado para Administración; US-06; requisito de panel propio.

### ISS-17 — Crear interfaz de Tienda para búsqueda y registro de ventas en React

**Historias de usuario relacionadas:** US-04, US-06, US-07, US-08, US-10.

**Descripción**  
Diseñar e implementar la interfaz de Tienda para que Vendedores y Administradores puedan buscar productos y registrar ventas presenciales. Los Administradores y Analistas tendrán acceso al dashboard de métricas; el Analista solo podrá consultar esa vista, mientras que los Vendedores no podrán ver ni consultar esa información.

**Criterios de aceptación**
- [ ] El Vendedor puede buscar productos por nombre y filtrar por color.
- [ ] React muestra resultados paginados provenientes de Django.
- [ ] El usuario puede seleccionar varios productos y especificar cantidades.
- [ ] Si un producto no tiene precio, React solicita el precio inicial.
- [ ] React envía la venta a Django y muestra el resultado de la operación.
- [ ] El Administrador puede utilizar las mismas funciones de búsqueda y creación de ventas.
- [ ] Los errores de existencias insuficientes o datos inválidos se muestran claramente.
- [ ] El Vendedor no ve controles para gestionar productos ni para editar o eliminar ventas.
- [ ] El acceso al dashboard de métricas se ofrece a Administradores y Analistas; el backend vuelve a comprobar el rol.
- [ ] Los errores de Django se presentan sin perder los datos del formulario cuando el error sea recuperable.

**Dependencias:** ISS-08, ISS-09, ISS-10, ISS-12, ISS-13, ISS-14.  
**Fechas propuestas:** inicio 11/12/2026 — límite 14/12/2026.  
**Origen:** entrevista P7, P10-P11 y P15-P16; alcance de los subdominios.

### ISS-18 — Crear vista de historial para Administradores y Auditores en React

**Historias de usuario relacionadas:** US-03, US-09, US-10.

**Descripción**  
Diseñar e implementar una vista propia de React dentro del subdominio de Administración para que Administradores y Auditores consulten el historial generado automáticamente por Django. El Auditor solo tendrá acceso a esta vista. La consulta incluirá filtros por fecha inicial y fecha final.

**Criterios de aceptación**
- [ ] Se muestran cambios de existencias hechos desde la gestión de productos y movimientos generados por operaciones de venta.
- [ ] Se presenta producto, tipo de operación, saldo anterior, variación, saldo resultante, fecha/hora y usuario responsable.
- [ ] React obtiene los datos mediante la API de Django.
- [ ] La vista permite navegar por los resultados paginados.
- [ ] El usuario puede seleccionar fecha inicial y fecha final para filtrar los movimientos.
- [ ] El rango se valida y el filtro se ejecuta en el servidor.
- [ ] Los movimientos permanecen visibles aunque el producto o la venta relacionada se elimine lógicamente.
- [ ] Administradores y Auditores pueden acceder a la vista; el Auditor no puede acceder a otras vistas administrativas.
- [ ] La vista se cuenta como una de las vistas administrativas propias exigidas por la rúbrica.

**Dependencias:** ISS-05, ISS-06, ISS-08, ISS-13.  
**Fechas propuestas:** inicio 12/12/2026 — límite 14/12/2026.  
**Origen:** entrevista P8 y P15; RN-03; requisito de panel administrativo propio.

### ISS-19 — Implementar pruebas automatizadas de reglas y permisos

**Historias de usuario relacionadas:** US-01, US-02, US-03, US-04, US-05, US-06, US-07, US-08, US-09.

**Descripción**  
Implementar pruebas unitarias, de servicios y de integración para las reglas de negocio, los endpoints de Django y Flask y los permisos. Las pruebas verificarán que Django sea el único responsable de las escrituras de productos, ventas, existencias y movimientos, mientras Flask consulta los datos para generar métricas.

**Criterios de aceptación**
- [ ] Cada regla de negocio definida en `REGLAS.md` tiene al menos una prueba automatizada.
- [ ] Las reglas críticas incluyen casos válidos e inválidos.
- [ ] Se prueba que las existencias nunca queden negativas.
- [ ] Se prueba que crear, editar y eliminar lógicamente una venta actualice existencias y movimientos de forma atómica.
- [ ] Se prueba que modificar las existencias desde la gestión de productos genere automáticamente un movimiento.
- [ ] Se prueba que una primera venta pueda asignar precio solo si todavía no existe.
- [ ] Se prueba que los detalles de venta conserven los precios unitarios históricos utilizados.
- [ ] Se prueba que `soft_delete` de productos y ventas no borre movimientos ni relaciones históricas necesarias.
- [ ] Se prueban los permisos de los cuatro roles en Django y Flask.
- [ ] Se prueba que Vendedores no puedan editar ni eliminar lógicamente ventas.
- [ ] Se prueba que Vendedores y Analistas no puedan consultar historial.
- [ ] Se prueba que Vendedores y Auditores no puedan consultar métricas.
- [ ] Se prueba que Analistas solo consulten métricas y Auditores solo el historial.
- [ ] Se prueban rangos de fechas válidos e inválidos para el historial.
- [ ] Se prueba que Flask excluya las ventas eliminadas lógicamente de las métricas y no modifique tablas de negocio.
- [ ] Se documentan los comandos para ejecutar las pruebas.

**Dependencias:** ISS-04 a ISS-12.  
**Fechas propuestas:** inicio 12/12/2026 — límite 15/12/2026.  
**Origen:** reglas RN-01 a RN-12 y rúbrica de pruebas automáticas.

### ISS-20 — Verificar trazabilidad automática de movimientos y consistencia de métricas

**Historias de usuario relacionadas:** US-02, US-03, US-06, US-07.

**Descripción**  
Verificar que las operaciones de Django que modifican existencias mantengan un historial consistente y consultable, y que Flask calcule métricas coherentes a partir de las ventas activas. Django registra los movimientos; Flask solo lee los datos para calcular las métricas.

**Criterios de aceptación**
- [ ] Modificar las existencias de un producto crea un movimiento visible en el historial.
- [ ] Crear una venta crea los movimientos de salida correspondientes.
- [ ] Editar una venta crea movimientos compensatorios que reflejan la reversión del efecto anterior y la aplicación del nuevo efecto.
- [ ] Eliminar lógicamente una venta crea movimientos que revierten el efecto de esa venta sobre las existencias.
- [ ] Todos los tipos de operación utilizan la misma estructura y significado de campos en el historial.
- [ ] Los saldos anterior, variación y resultante coinciden con las existencias reales del producto.
- [ ] Los usuarios y fechas se registran correctamente.
- [ ] Los movimientos históricos permanecen disponibles después de un `soft_delete`.
- [ ] Las métricas de Flask excluyen ventas eliminadas lógicamente y reflejan las ventas activas.
- [ ] Se verifica que Flask no modifique ventas, existencias ni movimientos al consultar métricas.
- [ ] Se prueba la consistencia con operaciones concurrentes y errores de transacción en los casos críticos.

**Dependencias:** ISS-05, ISS-06, ISS-09, ISS-10, ISS-11.  
**Fechas propuestas:** inicio 12/12/2026 — límite 15/12/2026.  
**Origen:** entrevista P8/P15; RN-02, RN-03 y RN-09; separación de responsabilidades Django/Flask.

### ISS-21 — Generar datos sintéticos y completar listas del lado del servidor

**Historias de usuario relacionadas:** US-08, US-11.

**Descripción**  
Crear un script reproducible para generar datos sintéticos, coherentes y relacionados con el dominio. Verificar que las listas de productos, ventas e historial utilicen filtros, ordenamiento y paginación ejecutados en el servidor.

**Criterios de aceptación**
- [ ] Existe un comando documentado para cargar los datos sintéticos.
- [ ] La generación es reproducible y respeta las relaciones entre productos, movimientos, ventas y detalles.
- [ ] Se alcanza el mínimo de 100.000 registros por tabla de dominio aplicable, conforme a la rúbrica.
- [ ] Las tablas consideradas catálogos fijos se identifican y su excepción se justifica en la documentación, si corresponde.
- [ ] Las listas principales no descargan todos los registros al navegador.
- [ ] Los filtros, paginación y ordenamiento se ejecutan en el backend/SQL.
- [ ] Se comprueba que los resultados y las relaciones generadas sean coherentes.

**Dependencias:** ISS-02, ISS-03, ISS-04, ISS-09, ISS-12.  
**Fechas propuestas:** inicio 13/12/2026 — límite 15/12/2026.  
**Origen:** rúbrica de volumen de datos y listas del lado del servidor.

### ISS-22 — Completar estados de interfaz, responsive y accesibilidad por teclado

**Historias de usuario relacionadas:** US-10.

**Descripción**  
Completar los estados de interfaz y la experiencia de uso en React para los subdominios de Administración y Tienda, tanto para Administradores como para Vendedores.

**Criterios de aceptación**
- [ ] Las consultas muestran estados de carga, ausencia de resultados y error.
- [ ] Los errores recuperables ofrecen una opción de reintento.
- [ ] Los formularios conservan la información ingresada cuando ocurre un error recuperable.
- [ ] Las dos interfaces se adaptan a computadora y celular.
- [ ] Los elementos principales se pueden utilizar mediante teclado y muestran un foco visible.
- [ ] Las búsquedas rápidas cancelan o ignoran respuestas antiguas para evitar resultados obsoletos.
- [ ] Cambiar de usuario limpia los datos que pertenecían a la sesión anterior.
- [ ] Un Vendedor no puede conservar en pantalla datos de historial o métricas después de cerrar sesión y cambiar de cuenta.

**Dependencias:** ISS-13 a ISS-18.  
**Fechas propuestas:** inicio 14/12/2026 — límite 15/12/2026.  
**Origen:** entrevista P17 y rúbrica de jornada completa de uso.

### ISS-23 — Desplegar las dos interfaces y las APIs con HTTPS

**Historias de usuario relacionadas:** US-09, US-10.

**Descripción**  
Desplegar las interfaces React de Administración y Tienda en dos subdominios distintos, junto con las APIs de Django y Flask y PostgreSQL, en un entorno de producción con HTTPS. La base de datos solo debe ser accesible desde la red interna de los servicios.

**Criterios de aceptación**
- [ ] La interfaz de Administración es accesible desde su subdominio mediante HTTPS.
- [ ] La interfaz de Tienda es accesible desde su subdominio mediante HTTPS.
- [ ] Las APIs de Django y Flask son accesibles desde ambas interfaces mediante HTTPS o rutas seguras del reverse proxy.
- [ ] Los servicios se comunican correctamente en producción.
- [ ] PostgreSQL no está expuesto públicamente.
- [ ] Las variables de entorno y secretos de producción no están en el repositorio.
- [ ] Auth0 funciona desde ambos subdominios con usuario/contraseña, Google y GitHub.
- [ ] Los access tokens son aceptados por Django y Flask tras validar firma, emisor, audiencia y expiración.
- [ ] Se prueban los permisos de los cuatro roles en el entorno desplegado.
- [ ] Se verifica que solo Administradores y Analistas accedan a métricas en Tienda.
- [ ] Se verifica que solo Administradores y Auditores accedan al historial en Administración.

**Dependencias:** ISS-01, ISS-07, ISS-13, ISS-14, ISS-15, ISS-16, ISS-17, ISS-18, ISS-22.  
**Fechas propuestas:** inicio 15/12/2026 — límite 16/12/2026.  
**Origen:** rúbrica de despliegue y HTTPS; decisión de dos subdominios.

### ISS-24 — Completar documentación, trazabilidad e informes

**Historias de usuario relacionadas:** US-01 a US-11.

**Descripción**  
Completar la documentación técnica y los entregables del proyecto. La trazabilidad debe conectar las entrevistas con las historias de usuario, reglas de negocio, issues, endpoints y pruebas.

**Criterios de aceptación**
- [ ] Se documentan la arquitectura y las responsabilidades de React, Django, Flask, PostgreSQL y Auth0.
- [ ] Se documentan los dos subdominios y las funciones disponibles en Administración y Tienda.
- [ ] Se documenta que Django es el único responsable de las migraciones y de las escrituras de productos, ventas, existencias y movimientos.
- [ ] Se documenta que Flask consulta los datos de ventas en modo de solo lectura para calcular las métricas.
- [ ] Se documentan las historias de usuario y sus criterios de aceptación.
- [ ] `REGLAS.md` relaciona cada regla con la entrevista, la historia, el endpoint y las pruebas correspondientes.
- [ ] Se documentan roles y permisos, decisiones técnicas, modelo de datos y contratos de API.
- [ ] Se documenta el comportamiento de `soft_delete` para productos y ventas y su efecto sobre existencias, historial y métricas.
- [ ] Se incluyen diagramas de arquitectura, modelo de datos y flujos principales.
- [ ] Se documentan la ejecución local, la carga de datos, las pruebas y el despliegue.
- [ ] Se entrega el informe final y el informe de problemas/errores.
- [ ] Se documentan los cuatro roles, sus permisos exclusivos y las pruebas de autorización en ambos backends.
- [ ] Se documenta el filtro del historial por fecha inicial y fecha final.

**Dependencias:** se inicia en paralelo; debe consolidarse con el resto de issues.  
**Fechas propuestas:** inicio 06/12/2026 — límite 17/12/2026.  
**Origen:** entrevistas P1-P17 y rúbrica de documentación y trazabilidad.

---

## 5. Organización del tablero GitHub Projects

Crear un Project vinculado al repositorio y agregar las issues activas ISS-01 a ISS-24. Los identificadores se conservan; si ISS-16 ya existía con la descripción antigua de una vista independiente para entradas y ajustes, se debe editar para utilizar el nuevo alcance de gestión administrativa de ventas.

Campos sugeridos:

- **Status:** Backlog, Ready, In progress, In review, Done.
- **Start date:** fecha de inicio propuesta.
- **Due date:** fecha límite propuesta.
- **Historia de usuario:** US-01 a US-11.
- **Prioridad:** Crítica, Alta o Media.

### Flujo de trabajo

1. Cada issue debe tener una historia de usuario relacionada, descripción y criterios de aceptación.
2. El trabajo se realiza en una rama asociada a la issue.
3. Se abre un Pull Request que referencia la issue mediante `Closes #<número>`.
4. La issue se cierra únicamente cuando los criterios de aceptación se verificaron y las pruebas correspondientes pasan.
5. Si una issue se divide, las nuevas issues deben conservar la relación con la historia de usuario original.

---

## 6. Hitos de control

| Fecha | Resultado esperado |
|---|---|
| 07/12 | Repositorio, Compose, conexión compartida y esquema inicial gestionado por Django; estructura de los dos subdominios. |
| 08/12 | Importación inicial y primeros endpoints de productos. |
| 09/12 | Auth0 encaminado; APIs de productos, ventas y consultas en desarrollo. |
| 10/12 | Gestión de productos, movimientos automáticos, búsqueda y permisos principales. |
| 11/12 | API de ventas de Django con control de existencias y movimientos; autenticación integrada en React. |
| 12/12 | Métricas Flask de solo lectura y primeras vistas de Administración y Tienda. |
| 13/12 | Gestión de productos, dashboard y vistas principales integradas en React. |
| 14/12 | Gestión administrativa de ventas e historial integrados; pruebas y revisión de interfaz. |
| 15/12 | Pruebas principales, volumen de datos y versión candidata. |
| 16/12 | Despliegue de ambos subdominios con HTTPS y corrección de errores críticos. |
| 17/12 | Documentación, trazabilidad e informes de entrega. |

Las fechas son objetivos de planificación, no una garantía de finalización. Conviene priorizar primero los flujos completos y verticales antes de ampliar funcionalidades secundarias.

---

## 7. Orden recomendado de ejecución

1. **Infraestructura y esquema:** Docker Compose, PostgreSQL compartida, estructura React de Administración y Tienda, modelos de Django y política de migraciones únicas.
2. **Seguridad:** configurar Auth0 para ambos subdominios, integrar Universal Login, habilitar RBAC y los permisos de la API, validar sus access tokens e implementar la comprobación de permisos en Django y Flask.
3. **Productos e inventario:** API Django para productos, precios, existencias, búsqueda y generación automática de movimientos.
4. **Ventas:** API Django para crear, editar y eliminar lógicamente ventas, asignar el primer precio y actualizar existencias/movimientos de forma atómica.
5. **Métricas:** API Flask de solo lectura para total vendido por mes y productos más vendidos; dashboard visible para Administradores y Analistas en Tienda; el Analista solo puede consultar métricas.
6. **Interfaces React:** gestión de productos, gestión/búsqueda de ventas, historial en Administración y búsqueda/registro de ventas en Tienda.
7. **Verificación de rúbrica:** pruebas automatizadas, volumen de datos, listas paginadas en servidor, estados de interfaz y accesibilidad.
8. **Entrega:** despliegue HTTPS de ambos subdominios, documentación e informes.

---

## 8. Riesgos y puntos que no deben darse por cumplidos anticipadamente

- **Cuatro roles:** se definen Administrador, Vendedor, Analista y Auditor. Para cumplir la rúbrica, cada rol debe tener permisos distintos implementados y probados en React, Django y Flask.
- **Autenticación y autorización:** Auth0 gestiona usuario/contraseña, Google, GitHub, roles y permisos mediante RBAC. Los access tokens destinados a la API incluyen el claim `permissions`; Django y Flask validan el token y comprueban el permiso requerido en cada endpoint. Ambas interfaces deben tener configuradas sus URLs permitidas.
- **Autorización:** Auth0 administra los roles y permisos mediante RBAC. Django y Flask deben comprobar los permisos concretos del claim `permissions` en cada endpoint. Administrador tiene acceso completo; Vendedor busca productos y crea ventas; Analista consulta solo métricas; Auditor consulta solo el historial. Las respuestas serán HTTP `401` para autenticación inválida y HTTP `403` para falta de permiso.
- **Volumen de datos:** se debe comprobar el mínimo de 100.000 registros por tabla de dominio aplicable y justificar por escrito cualquier excepción permitida para catálogos fijos.
- **Panel propio:** las interfaces de Administración y Tienda deben estar diseñadas en React. Django Admin predeterminado no se utilizará como sustituto del requisito de panel administrativo propio.
- **Migraciones:** solo Django modifica el esquema. Flask no debe ejecutar migraciones ni crear tablas; cualquier cambio estructural debe pasar por una migración de Django.
- **Consistencia entre servicios:** Django realiza las escrituras de productos, ventas, existencias y movimientos. Flask consulta los datos para las métricas sin modificarlos; se debe comprobar que sus cálculos excluyan ventas eliminadas lógicamente.
- **Movimientos de inventario:** Django genera automáticamente movimientos cuando se modifica la cantidad de un producto y cuando se crea, edita o elimina lógicamente una venta. Administrador y Auditor pueden consultar el historial; el Auditor solo tiene ese permiso. El historial debe poder filtrarse por rango de fechas. Los movimientos anteriores no deben borrarse ni sobrescribirse.
- **Edición y eliminación de ventas:** estas acciones afectan las existencias. Deben ejecutarse dentro de transacciones, con los movimientos compensatorios correspondientes y sin permitir existencias negativas.
- **`soft_delete`:** no debe borrar físicamente productos, ventas, detalles ni movimientos históricos que sean necesarios para auditoría. Los productos eliminados dejan de estar disponibles para nuevas ventas y las ventas eliminadas se excluyen de las métricas.
- **Primer precio:** Django asigna un precio inicial solo cuando todavía no existe y dentro de la transacción de primera venta. Los cambios posteriores del precio vigente corresponden al Administrador.
- **Dos subdominios:** debe probarse que cada interfaz solo muestre las funciones previstas para el rol y que ambas puedan consumir las APIs desplegadas mediante HTTPS.
