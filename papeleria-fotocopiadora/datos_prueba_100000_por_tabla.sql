BEGIN;

SET LOCAL TIME ZONE 'America/La_Paz';

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM productos
        WHERE nombre LIKE 'DEMO_100K_PRODUCTO_%'
    ) OR EXISTS (
        SELECT 1
        FROM ventas
        WHERE usuario_auth0_sub LIKE 'demo|100k|%'
    ) THEN
        RAISE EXCEPTION 'Los datos DEMO_100K ya existen. Se cancela la carga para evitar duplicados.';
    END IF;
END;
$$;

CREATE TEMP TABLE _demo_productos (
    numero INTEGER PRIMARY KEY,
    producto_id BIGINT NOT NULL UNIQUE
) ON COMMIT DROP;

CREATE TEMP TABLE _demo_variantes (
    numero INTEGER PRIMARY KEY,
    variante_id BIGINT NOT NULL UNIQUE
) ON COMMIT DROP;

CREATE TEMP TABLE _demo_ventas_fuente (
    numero INTEGER PRIMARY KEY,
    fecha TIMESTAMPTZ NOT NULL UNIQUE,
    usuario_auth0_sub VARCHAR(255) NOT NULL,
    usuario_email VARCHAR(254) NOT NULL
) ON COMMIT DROP;

CREATE TEMP TABLE _demo_ventas (
    numero INTEGER PRIMARY KEY,
    venta_id BIGINT NOT NULL UNIQUE,
    fecha TIMESTAMPTZ NOT NULL,
    usuario_auth0_sub VARCHAR(255) NOT NULL,
    usuario_email VARCHAR(254) NOT NULL
) ON COMMIT DROP;

WITH insertados AS (
    INSERT INTO productos (nombre)
    SELECT 'DEMO_100K_PRODUCTO_' || LPAD(numero::TEXT, 6, '0')
    FROM GENERATE_SERIES(1, 100000) AS serie(numero)
    RETURNING id, nombre
)
INSERT INTO _demo_productos (numero, producto_id)
SELECT RIGHT(nombre, 6)::INTEGER, id
FROM insertados;

WITH insertadas AS (
    INSERT INTO variantes_producto (
        producto_id,
        color,
        unidad_medida,
        cantidad,
        precio_venta
    )
    SELECT
        producto_id,
        'DEMO_COLOR_' || LPAD((((numero - 1) % 12) + 1)::TEXT, 2, '0'),
        'Pzas.',
        100,
        (100 + (numero % 5000))::NUMERIC / 100
    FROM _demo_productos
    RETURNING id, producto_id
)
INSERT INTO _demo_variantes (numero, variante_id)
SELECT productos.numero, insertadas.id
FROM insertadas
INNER JOIN _demo_productos AS productos
    ON productos.producto_id = insertadas.producto_id;

INSERT INTO _demo_ventas_fuente (
    numero,
    fecha,
    usuario_auth0_sub,
    usuario_email
)
SELECT
    serie.numero,
    limites.inicio + (
        (limites.fin - limites.inicio)
        * ((serie.numero - 1)::DOUBLE PRECISION / 99999)
    ),
    'demo|100k|vendedor-' || LPAD((((serie.numero - 1) % 20) + 1)::TEXT, 2, '0'),
    'vendedor' || LPAD((((serie.numero - 1) % 20) + 1)::TEXT, 2, '0') || '@example.test'
FROM GENERATE_SERIES(1, 100000) AS serie(numero)
CROSS JOIN (
    SELECT
        TIMESTAMPTZ '2026-01-01 00:00:00-04' AS inicio,
        TIMESTAMPTZ '2026-12-16 23:59:59-04' AS fin
) AS limites;

WITH insertadas AS (
    INSERT INTO ventas (
        fecha,
        usuario_auth0_sub,
        usuario_email,
        fecha_eliminacion
    )
    SELECT
        fecha,
        usuario_auth0_sub,
        usuario_email,
        NULL
    FROM _demo_ventas_fuente
    RETURNING id, fecha
)
INSERT INTO _demo_ventas (
    numero,
    venta_id,
    fecha,
    usuario_auth0_sub,
    usuario_email
)
SELECT
    fuente.numero,
    insertadas.id,
    fuente.fecha,
    fuente.usuario_auth0_sub,
    fuente.usuario_email
FROM _demo_ventas_fuente AS fuente
INNER JOIN insertadas
    ON insertadas.fecha = fuente.fecha;

INSERT INTO detalles_venta (
    venta_id,
    variante_id,
    cantidad,
    precio_unitario
)
SELECT
    ventas.venta_id,
    variantes.variante_id,
    1 + ((ventas.numero - 1) % 5),
    variantes_producto.precio_venta
FROM _demo_ventas AS ventas
INNER JOIN _demo_variantes AS variantes
    ON variantes.numero = ventas.numero
INNER JOIN variantes_producto
    ON variantes_producto.id = variantes.variante_id;

UPDATE variantes_producto AS variante
SET cantidad = 100 - (1 + ((demo.numero - 1) % 5))
FROM _demo_variantes AS demo
WHERE variante.id = demo.variante_id;

INSERT INTO movimientos_inventario (
    variante_id,
    tipo_operacion,
    cantidad_anterior,
    variacion,
    cantidad_resultante,
    fecha,
    usuario_auth0_sub,
    usuario_email,
    venta_id
)
SELECT
    variantes.variante_id,
    'venta',
    100,
    -(1 + ((ventas.numero - 1) % 5)),
    100 - (1 + ((ventas.numero - 1) % 5)),
    ventas.fecha,
    ventas.usuario_auth0_sub,
    ventas.usuario_email,
    ventas.venta_id
FROM _demo_ventas AS ventas
INNER JOIN _demo_variantes AS variantes
    ON variantes.numero = ventas.numero;

DO $$
BEGIN
    IF (SELECT COUNT(*) FROM _demo_productos) <> 100000
       OR (SELECT COUNT(*) FROM _demo_variantes) <> 100000
       OR (SELECT COUNT(*) FROM _demo_ventas) <> 100000
       OR (SELECT COUNT(*) FROM detalles_venta AS detalle
           INNER JOIN _demo_ventas AS venta ON venta.venta_id = detalle.venta_id) <> 100000
       OR (SELECT COUNT(*) FROM movimientos_inventario AS movimiento
           INNER JOIN _demo_ventas AS venta ON venta.venta_id = movimiento.venta_id) <> 100000 THEN
        RAISE EXCEPTION 'La validacion de cantidades fallo. Se revierte toda la carga.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM _demo_ventas
        WHERE fecha::DATE > DATE '2026-12-16'
    ) THEN
        RAISE EXCEPTION 'Se detectaron ventas con fecha posterior al 16/12/2026. Se revierte toda la carga.';
    END IF;
END;
$$;

SELECT 'productos' AS tabla, COUNT(*) AS registros FROM _demo_productos
UNION ALL
SELECT 'variantes_producto', COUNT(*) FROM _demo_variantes
UNION ALL
SELECT 'ventas', COUNT(*) FROM _demo_ventas
UNION ALL
SELECT 'detalles_venta', COUNT(*)
FROM detalles_venta AS detalle
INNER JOIN _demo_ventas AS venta ON venta.venta_id = detalle.venta_id
UNION ALL
SELECT 'movimientos_inventario', COUNT(*)
FROM movimientos_inventario AS movimiento
INNER JOIN _demo_ventas AS venta ON venta.venta_id = movimiento.venta_id;

COMMIT;
