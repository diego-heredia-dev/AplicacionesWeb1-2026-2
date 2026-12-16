# REGLAS.md — Papelería-Fotocopiadora Ticona

> Fuente principal: entrevista conjunta a Sandro Ticona y Reynaldo Ticona del 07/12/2026, más el plan de historias de usuario/issues. El documento de entrevista contiene una sesión conjunta con dos participantes; no se identifican tres entrevistas separadas.
>
> Estado de implementación contrastado contra el snapshot del código del proyecto revisado el 16/12/2026. "Respuesta actual" describe los endpoints que existen en ese snapshot; "pendiente" señala diferencias frente al requisito acordado. Los archivos fuente `.docx` y `.md` no se modificaron.

## Convenciones de API

- Los endpoints Django se publican bajo `/api/` y requieren `Authorization: Bearer <access_token>` salvo `/api/health`.
- Los endpoints Flask se publican bajo `/metrics/`; Nginx elimina el prefijo `/metrics/` al reenviar la petición a Flask. Requieren el mismo access token salvo `/metrics/health`.
- Auth0 emite el access token con el claim `permissions`. Los backends validan firma RS256 mediante JWKS, `issuer`, `audience` y expiración.
- Error común: `401` con `{"error":"Authentication required."}` si falta el Bearer token, o `{"error":"Invalid or expired access token."}` si no es válido. Error de autorización: `403` con `{"error":"Insufficient permissions."}`.
- Los importes se serializan como cadenas decimales, por ejemplo `"12.50"`.
- En el snapshot revisado, los archivos `tests.py` de Django solo contienen el esqueleto `TestCase` y no hay pruebas automatizadas de reglas implementadas. Por eso cada regla incluye una prueba recomendada, no una prueba que se afirme ya aprobada.

## Reglas de negocio

### RN-01 — Identidad única de una variante

**Regla.** Una variante se identifica por producto/nombre, color y unidad de medida. No se permite registrar dos variantes con la misma combinación.

**Origen de entrevista.** Preguntas 2–4: campos del Excel, variantes por color y unidad de medida. Revisión del inventario, sección 2.

**Historia / issue.** US-01 y US-08; ISS-02, ISS-04, ISS-12, ISS-15.

**Validación.** Django valida la combinación en `product_service` y PostgreSQL aplica `uq_variante_producto_color_unidad` sobre `(producto_id, color, unidad_medida)`. Se comprueban también duplicados dentro de la misma carga de variantes.

**API y respuesta actual.** `POST /api/products/` crea el producto con sus variantes; `POST /api/products/{product_id}/variants/` agrega una variante. Éxito: `201` y objeto con `id`, `nombre`/`producto_id` y `variantes`/atributos. Duplicado: `400` con `{"error":"Variant already exists."}` o mensaje de validación equivalente. En un `PATCH /api/variants/{id}/` que produzca identidad duplicada: `400` con `{"error":"Variant combination already exists."}`.

**Prueba automatizada recomendada.** Crear la misma combinación dos veces (incluido color vacío), y comprobar que la segunda operación falla sin insertar filas duplicadas. No está implementada en el snapshot.

### RN-02 — Existencias no negativas

**Regla.** La cantidad disponible nunca puede ser menor que cero.

**Origen de entrevista.** Preguntas 5, 6 y 9: cambios de existencias, entradas de mercadería y rechazo de ventas superiores al stock.

**Historia / issue.** US-02 y US-06; ISS-04, ISS-05, ISS-09, ISS-10, ISS-19.

**Validación.** Django valida cantidades enteras no negativas; la base de datos incluye `ck_variante_cantidad_no_negativa`. Al registrar ventas, Django bloquea las variantes (`select_for_update`) y compara cantidad solicitada con existencias disponibles, dentro de la transacción.

**API y respuesta actual.** `PATCH /api/variants/{id}/stock/` recibe `{"quantity": 8}`. Éxito: `200` con `{"id": 12, "quantity": 8}`. Cantidad inválida: `400`. `POST /api/sales/` devuelve `400` si la cantidad supera el stock, con `{"error":"Insufficient stock for variant <id>."}`. No se crea una venta parcial.

**Prueba automatizada recomendada.** Intentar cantidad negativa, venta igual al stock y venta mayor al stock; comprobar que la operación fallida no cambia cantidad ni genera movimiento. No está implementada.

### RN-03 — Registro automático y atómico del movimiento

**Regla.** Todo cambio de existencias genera un movimiento con variante/producto, tipo de operación, cantidad anterior, variación, cantidad resultante, fecha/hora y usuario responsable.

**Origen de entrevista.** Preguntas 5–8 y pregunta complementaria 20; sección 1 del alcance y sección 5 de reglas.

**Historia / issue.** US-02, US-03 y US-06; ISS-05, ISS-06, ISS-10, ISS-19, ISS-20.

**Validación.** Django ejecuta en una transacción la actualización de existencias y el registro de movimiento. El actor se toma de `sub` del access token; se conserva también el email cuando está disponible. La restricción `ck_mov_cantidad_resultante` valida `cantidad_resultante = cantidad_anterior + variacion` para movimientos no iniciales. La inicialización utiliza cantidades anterior/variación nulas.

**API y respuesta actual.** No existe un endpoint de escritura manual de movimientos. Los movimientos se producen al crear variantes con cantidad inicial, modificar stock o crear ventas. `PATCH /api/variants/{id}/stock/` responde `200` con id/cantidad; `POST /api/sales/` responde `201` con venta, detalles y total. La evidencia del movimiento se consulta posteriormente con `GET /api/inventory-history/?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` (respuesta `200`, arreglo de movimientos).

**Prueba automatizada recomendada.** Comprobar cada operación de stock crea exactamente un movimiento y provocar un fallo después de actualizar stock para verificar rollback completo. No está implementada.

### RN-04 — Cambio directo de existencias desde la gestión del producto

**Regla.** El cambio directo de cantidad se aplica una sola vez y genera un único movimiento correspondiente.

**Origen de entrevista.** Preguntas 5 y 6; el usuario solicitó aumentar cantidades recibidas y corregir diferencias del conteo físico. En el plan, esta función se resuelve desde la gestión de productos, no desde una pantalla separada de movimientos.

**Historia / issue.** US-02; ISS-04, ISS-05, ISS-15, ISS-19.

**Validación.** `update_variant_stock` bloquea la variante, obtiene el saldo anterior, calcula la diferencia y actualiza una vez. Si el saldo no cambia, retorna sin crear movimiento. Si el saldo anterior era nulo, crea un movimiento `inicializacion`; de lo contrario, clasifica aumento como `entrada` y disminución como `ajuste`.

**API y respuesta actual.** `PATCH /api/variants/{id}/stock/`, body `{"quantity": <entero>}`; devuelve `200` con `{"id": <id>, "quantity": <entero>}`. Cantidad inválida: `400`; variante inexistente: `404`.

**Prueba automatizada recomendada.** Enviar una modificación con diferencia positiva, negativa y cero; validar cantidad de movimientos en cada caso. No está implementada.

### RN-05 — Asignación del precio inicial en la primera venta

**Regla.** Si una variante no tiene precio, el Vendedor o Administrador ingresa el precio aplicado durante la primera venta; Django lo guarda como precio vigente dentro de esa transacción.

**Origen de entrevista.** Pregunta 10 y revisión del Excel: 308 filas de 693 carecían de precio.

**Historia / issue.** US-04; ISS-09, ISS-10, ISS-17, ISS-19.

**Validación requerida.** La API debe aceptar un precio inicial solo cuando `precio_venta` siga siendo nulo al confirmar la venta, y guardar precio, venta, detalle, stock y movimiento de forma atómica.

**API y respuesta del snapshot.** Esta regla **no está implementada por completo**. `POST /api/sales/` solo acepta `{"detalles":[{"variante_id":12,"cantidad":1}]}`; no acepta precio por detalle. Si `precio_venta` es nulo, Django rechaza la operación con `400` y `{"error":"A variant has no sale price."}`. La variante puede recibir un precio mediante el endpoint administrativo `PATCH /api/variants/{id}/price/`, pero eso no cumple el flujo solicitado de establecerlo durante la primera venta por Vendedor.

**Prueba automatizada recomendada.** Primera venta con precio nulo por Vendedor/Administrador, precio concurrente ya asignado y segunda venta que reutiliza el precio; debe comprobarse también atomicidad. No está implementada.

### RN-06 — Solo Administrador modifica un precio ya asignado

**Regla.** El precio vigente se mantiene en ventas posteriores; únicamente Administrador lo cambia desde Administración. El Vendedor no redefine el precio en cada venta.

**Origen de entrevista.** Pregunta 12; decisión explícita sobre conservar precios históricos.

**Historia / issue.** US-05; ISS-04, ISS-08, ISS-15, ISS-19.

**Validación.** El endpoint exige `prices:update`. Auth0 asigna ese permiso al Administrador, no al Vendedor. La validación es por permiso en Django, no por ocultar controles en React.

**API y respuesta actual.** `PATCH /api/variants/{variant_id}/price/`, body `{"sale_price":"3.50"}`. Éxito: `200` con `{"id":12,"sale_price":"3.50"}`. Precio inválido: `400`; variante inexistente: `404`; token con rol sin permiso: `403`.

**Prueba automatizada recomendada.** Repetir la misma petición con Administrador y Vendedor; solo el primero debe recibir `200`. No está implementada.

### RN-07 — Una venta no supera el stock disponible

**Regla.** La cantidad de venta debe ser menor o igual a las existencias disponibles.

**Origen de entrevista.** Pregunta 9.

**Historia / issue.** US-06; ISS-09, ISS-10, ISS-19, ISS-20.

**Validación.** En `create_sale`, Django obtiene las variantes activas con bloqueo de fila, rechaza cantidades no positivas y compara cada cantidad con el saldo vigente antes de confirmar.

**API y respuesta actual.** `POST /api/sales/` con `{"detalles":[{"variante_id":12,"cantidad":99}]}`. Si excede existencias: `400` con mensaje de stock insuficiente. Variante desconocida/inactiva: `404`.

**Prueba automatizada recomendada.** Venta de stock exacto, venta superior al stock, variantes repetidas y dos ventas concurrentes contra el mismo saldo. No está implementada.

### RN-08 — Precio unitario histórico por detalle

**Regla.** Cada detalle conserva el precio unitario aplicado cuando se realizó la venta, aunque el Administrador cambie después el precio vigente.

**Origen de entrevista.** Preguntas 8 y 12.

**Historia / issue.** US-05 y US-06; ISS-02, ISS-04, ISS-09, ISS-10, ISS-19.

**Validación.** `DetalleVenta.precio_unitario` se guarda al confirmar la venta. La lectura histórica calcula subtotal usando ese campo, no el precio actual de `VarianteProducto`.

**API y respuesta actual.** `POST /api/sales/` responde `201` e incluye en cada detalle `precio_unitario` y `subtotal`; `GET /api/sales/` devuelve los mismos campos y el total derivado. Un cambio posterior por `PATCH /api/variants/{id}/price/` no actualiza detalles históricos.

**Prueba automatizada recomendada.** Crear venta, cambiar precio de catálogo y volver a consultar la venta; el detalle antiguo debe conservar el precio. No está implementada.

### RN-09 — Total calculado en backend y transacción de venta

**Regla.** El total se calcula en Django sumando cantidad × precio unitario. Venta, detalles, existencias y movimientos se confirman o revierten juntos.

**Origen de entrevista.** Preguntas 7–9; reglas del alcance: ventas presenciales, artículos y cantidades.

**Historia / issue.** US-06; ISS-09, ISS-10, ISS-19, ISS-20.

**Validación.** Django ignora cualquier total enviado (el contrato no lo acepta), calcula subtotales a partir del precio vigente, bloquea variantes y utiliza `transaction.atomic()`.

**API y respuesta actual.** `POST /api/sales/` recibe `{"detalles":[{"variante_id":12,"cantidad":2}]}`. Éxito: `201` con `{"id":...,"fecha":"...","detalles":[{"variante_id":12,"producto":"...","color":"...","unidad_medida":"...","cantidad":2,"precio_unitario":"...","subtotal":"..."}],"total":"..."}`. Datos inválidos: `400`; variante inexistente: `404`.

**Prueba automatizada recomendada.** Comparar total calculado con la suma de los detalles y probar rollback por fallo en uno de varios detalles. No está implementada.

### RN-10 — Métricas de ventas activas, sin ganancia

**Regla.** Las métricas consultan ventas activas y muestran total vendido por mes y artículos más vendidos por unidades. No se calcula ganancia por falta de costos de compra.

**Origen de entrevista.** Pregunta 11 y revisión del Excel, sección 2 (no contiene costo de compra).

**Historia / issue.** US-07; ISS-08, ISS-11, ISS-14, ISS-19, ISS-20.

**Validación.** Flask consulta PostgreSQL con modelos SQLAlchemy de lectura. Excluye `ventas.fecha_eliminacion IS NOT NULL`. El total mensual usa `detalles_venta.cantidad * detalles_venta.precio_unitario`; ranking agrega cantidades por producto, sumando variantes.

**API y respuesta actual.** `GET /metrics/sales/monthly/?year=2026` devuelve `200` con `{"year":2026,"monthly_sales":[{"month":1,"sales_count":0,"total_sales":"0.00"},...12 meses]}`. `GET /metrics/products/best-selling/?year=2026&month=12&limit=5` devuelve `200` con `{"year":2026,"month":12,"products":[{"product_id":1,"product":"...","quantity_sold":4}]}`. Año ausente/no entero, mes fuera de 1–12 o límite no positivo: `400` con `error`.

**Prueba automatizada recomendada.** Ventas activas vs soft-deleted, varios detalles y variantes del mismo producto; comprobar suma mensual y ranking. No está implementada.

### RN-11 — Solo Administrador y Analista consultan métricas

**Regla.** Los endpoints de métricas solo permiten Administrador y Analista. React puede ocultar rutas, pero Flask es la autoridad.

**Origen de entrevista.** Preguntas complementarias 17, 18 y 21; tabla de roles y permisos.

**Historia / issue.** US-07 y US-09; ISS-08, ISS-11, ISS-13, ISS-14, ISS-19.

**Validación.** Cada ruta Flask exige `metrics:read` en el claim `permissions`. El rol se administra en Auth0 RBAC; backend no deduce permisos del correo ni del proveedor social.

**API y respuesta actual.** Ambos endpoints Flask: token Administrador/Analista → ejecución normal (`200`); Vendedor/Auditor → `403`; token ausente/inválido → `401`.

**Prueba automatizada recomendada.** Matriz de cuatro roles por ambos endpoints y casos sin token/token expirado. No está implementada.

### RN-12 — Historial filtrado por intervalo inclusivo

**Regla.** El historial admite fecha inicial y final; ambas fechas se incluyen.

**Origen de entrevista.** Preguntas complementarias 19 y 20, además del alcance de consulta del historial.

**Historia / issue.** US-03; ISS-05, ISS-06, ISS-08, ISS-18, ISS-19, ISS-20.

**Validación.** Django exige `start_date` y `end_date`, los interpreta como fechas ISO, rechaza formato inválido o inicio posterior al final y filtra desde el inicio del primer día hasta el inicio del día siguiente al final. Ordena por fecha descendente.

**API y respuesta actual.** `GET /api/inventory-history/?start_date=2026-12-01&end_date=2026-12-16` devuelve `200` con un arreglo de movimientos (`id`, `fecha`, `tipo_operacion`, `cantidad_anterior`, `variacion`, `cantidad_resultante`, `usuario_auth0_sub`, `usuario_email`, `producto`, `variante`, `venta_id`). Parámetros ausentes/inválidos o rango invertido: `400`. Sin permiso: `403`.

**Pendiente.** El endpoint del snapshot no pagina resultados, aunque la planificación menciona paginación del lado del servidor.

**Prueba automatizada recomendada.** Probar eventos al inicio y fin de ambos días, un día sin resultados, formato inválido y rango invertido. No está implementada.

## Roles y origen de entrevista

| Rol | Origen | Permiso Auth0 principal | Acceso funcional |
|---|---|---|---|
| Administrador | Preguntas 13–16; sección 4. Sandro y Reynaldo: mismos permisos. | Todos los permisos de la API | Administración completa, Tienda, historial y métricas. |
| Vendedor | Preguntas 13–16; sección 4. | `products:read`, `sales:create` | Buscar productos y registrar ventas presenciales; no modifica catálogo/precios/stock ni consulta historial/métricas. |
| Analista | Complementarias 17, 18 y 21; sección 4. | `metrics:read` | Solo dashboard de métricas. |
| Auditor | Complementarias 19–21; sección 4. | `inventory-history:read` | Solo consulta del historial con intervalo de fechas. |

## Estado de pruebas y discrepancias que deben conservarse visibles

1. En los tres archivos Django `inventario/tests.py`, `ventas/tests.py` e `historial/tests.py` del snapshot, solo existe el esqueleto de `TestCase`. No se afirma que RN-01 a RN-12 estén cubiertas por pruebas automatizadas.
2. RN-05/US-04 no está satisfecha por el contrato actual: `POST /api/sales/` no permite enviar precio inicial y rechaza variantes sin precio.
3. La entrevista y US-06 incluyen editar/eliminar ventas; el contexto de implementación aplazó ambas operaciones. En el snapshot solo existen `GET` y `POST /api/sales/`.
4. US-08/ISS-12 prometen búsqueda por nombre/color, filtros, ordenamiento y paginación; `GET /api/products/` en el snapshot devuelve el catálogo activo completo sin leer parámetros de búsqueda/paginación.
5. US-03/ISS-06 prometen paginación del historial; el endpoint actual devuelve el arreglo completo del intervalo.
6. US-06 menciona buscar ventas por producto o fechas; el endpoint actual implementa rango de fechas, no filtro por producto.
7. La carga real `importar_inventario.sql` es SQL directo, no un comando de importación ejecutado por servicios/modelos Django como se proponía en ISS-03. Inserta productos y variantes con `ON CONFLICT DO NOTHING`; no inserta movimientos de inicialización.
8. En el snapshot revisado, la configuración Flask se construye a partir de `POSTGRES_USER`/`POSTGRES_PASSWORD`. Los registros del proyecto mencionaron una cuenta `flask_reader` con conexión verificada, pero el código fuente por sí solo no muestra variables independientes de solo lectura; conviene dejar documentada y demostrada esa configuración en el despliegue.
9. La entrevista adjunta documenta una entrevista conjunta con dos propietarios y preguntas complementarias; no contiene evidencia de tres sesiones de entrevista distintas, requisito que debe verificarse contra la rúbrica de la materia.
