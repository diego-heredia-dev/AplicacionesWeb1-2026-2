import { useEffect, useMemo, useState } from "react";
import { useServices } from "../../../shared/services/useServices";
import "../styles/store-page.css";

function formatCurrency(value) {
  return `Bs. ${Number(value).toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function StorePage() {
  const { productService, salesService } = useServices();

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [quantities, setQuantities] = useState({});
  const [cart, setCart] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let isActive = true;

    productService.getProducts()
      .then((data) => {
        if (isActive) {
          setProducts(data);
        }
      })
      .catch((requestError) => {
        if (isActive) {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [productService, refreshKey]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return products;
    }

    return products.filter((product) => {
      const matchesName = product.nombre
        .toLowerCase()
        .includes(normalizedSearch);

      const matchesVariant = product.variantes.some((variant) =>
        `${variant.color} ${variant.unidad_medida}`
          .toLowerCase()
          .includes(normalizedSearch),
      );

      return matchesName || matchesVariant;
    });
  }, [products, search]);

  const estimatedTotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0,
  );

  function getVariantAvailability(variant) {
    if (variant.cantidad === null) {
      return "Existencias no definidas";
    }

    if (variant.cantidad === 0) {
      return "Agotado";
    }

    return `${variant.cantidad} disponibles`;
  }

  function handleQuantityChange(variantId, value) {
    setQuantities((current) => ({
      ...current,
      [variantId]: value,
    }));
  }

  function handleAddToCart(product, variant) {
    setError("");
    setSuccess(null);

    if (variant.cantidad === null) {
      setError("Esta variante no tiene existencias iniciales definidas.");
      return;
    }

    if (variant.cantidad <= 0) {
      setError("Esta variante no tiene existencias disponibles.");
      return;
    }

    if (variant.precio_venta === null) {
      setError("Esta variante no tiene un precio de venta definido.");
      return;
    }

    const quantity = Number(quantities[variant.id] ?? 1);

    if (!Number.isInteger(quantity) || quantity < 1) {
      setError("Introduce una cantidad válida.");
      return;
    }

    const existingItem = cart.find(
      (item) => item.variantId === variant.id,
    );

    const currentQuantity = existingItem?.quantity ?? 0;

    if (currentQuantity + quantity > variant.cantidad) {
      setError(
        `Stock insuficiente para ${product.nombre}. Disponibles: ${variant.cantidad}.`,
      );
      return;
    }

    setCart((current) => {
      const existingIndex = current.findIndex(
        (item) => item.variantId === variant.id,
      );

      if (existingIndex !== -1) {
        return current.map((item, index) =>
          index === existingIndex
            ? {
                ...item,
                quantity: item.quantity + quantity,
              }
            : item,
        );
      }

      return [
        ...current,
        {
          variantId: variant.id,
          productName: product.nombre,
          color: variant.color,
          unit: variant.unidad_medida,
          price: variant.precio_venta,
          stock: variant.cantidad,
          quantity,
        },
      ];
    });

    setQuantities((current) => ({
      ...current,
      [variant.id]: "1",
    }));
  }

  function handleRemoveFromCart(variantId) {
    setCart((current) =>
      current.filter((item) => item.variantId !== variantId),
    );
  }

  function handleCartQuantityChange(variantId, variation) {
    setCart((current) =>
      current.map((item) => {
        if (item.variantId !== variantId) {
          return item;
        }

        const newQuantity = item.quantity + variation;

        if (newQuantity < 1 || newQuantity > item.stock) {
          return item;
        }

        return {
          ...item,
          quantity: newQuantity,
        };
      }),
    );
  }

  async function handleCreateSale() {
    if (cart.length === 0) {
      setError("Agrega al menos un producto a la venta.");
      return;
    }

    const confirmed = window.confirm(
      `¿Confirmar la venta por un total estimado de ${formatCurrency(estimatedTotal)}?`,
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const details = cart.map((item) => ({
        variante_id: item.variantId,
        cantidad: item.quantity,
      }));

      const result = await salesService.createSale(details);

      setSuccess(result);
      setCart([]);
      setQuantities({});
      setIsLoading(true);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <p className="store-page__message">
        Cargando catálogo...
      </p>
    );
  }

  return (
    <section className="store-page">
      <header className="store-page__header">
        <div>
          <h2 className="store-page__title">
            Catálogo de productos
          </h2>

          <p className="store-page__description">
            Busca productos y agrégalos a la venta.
          </p>
        </div>

        <input
          className="store-page__search"
          type="search"
          placeholder="Buscar producto o variante..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </header>

      {error && (
        <div className="store-page__error" role="alert">
          {error}
          <button
            type="button"
            onClick={() => setError("")}
          >
            Cerrar
          </button>
        </div>
      )}

      {success && (
        <div className="store-page__success" role="status">
          <div>
            Venta #{success.id} registrada correctamente.
          </div>

          <strong>
            Total confirmado: {formatCurrency(success.total)}
          </strong>

          <button
            type="button"
            onClick={() => setSuccess(null)}
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="store-page__content">
        <div className="store-page__catalog">
          {filteredProducts.length === 0 ? (
            <p className="store-page__message">
              No se encontraron productos.
            </p>
          ) : (
            filteredProducts.map((product) => (
              <article
                className="store-page__product-card"
                key={product.id}
              >
                <h3 className="store-page__product-name">
                  {product.nombre}
                </h3>

                <div className="store-page__table-wrapper">
                  <table className="store-page__table">
                    <thead>
                      <tr>
                        <th>Color</th>
                        <th>Unidad</th>
                        <th>Existencias</th>
                        <th>Precio</th>
                        <th>Cantidad</th>
                        <th>Acción</th>
                      </tr>
                    </thead>

                    <tbody>
                      {product.variantes.map((variant) => {
                        const unavailable =
                          variant.cantidad === null ||
                          variant.cantidad === 0 ||
                          variant.precio_venta === null;

                        return (
                          <tr key={variant.id}>
                            <td>
                              {variant.color || "Sin color"}
                            </td>

                            <td>{variant.unidad_medida}</td>

                            <td>
                              {getVariantAvailability(variant)}
                            </td>

                            <td>
                              {variant.precio_venta !== null
                                ? formatCurrency(variant.precio_venta)
                                : "No definido"}
                            </td>

                            <td>
                              <input
                                className="store-page__quantity-input"
                                type="number"
                                min="1"
                                max={variant.cantidad ?? undefined}
                                value={quantities[variant.id] ?? "1"}
                                disabled={unavailable}
                                onChange={(event) =>
                                  handleQuantityChange(
                                    variant.id,
                                    event.target.value,
                                  )
                                }
                              />
                            </td>

                            <td>
                              <button
                                className="store-page__add-button"
                                type="button"
                                disabled={unavailable}
                                onClick={() =>
                                  handleAddToCart(product, variant)
                                }
                              >
                                Agregar
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </article>
            ))
          )}
        </div>

        <aside className="store-page__cart">
          <h2 className="store-page__cart-title">
            Venta actual
          </h2>

          {cart.length === 0 ? (
            <p className="store-page__cart-empty">
              Todavía no has agregado productos.
            </p>
          ) : (
            <div className="store-page__cart-items">
              {cart.map((item) => (
                <article
                  className="store-page__cart-item"
                  key={item.variantId}
                >
                  <div className="store-page__cart-item-header">
                    <div>
                      <h3>{item.productName}</h3>

                      <p>
                        {item.color || "Sin color"} · {item.unit}
                      </p>
                    </div>

                    <button
                      className="store-page__remove-button"
                      type="button"
                      onClick={() =>
                        handleRemoveFromCart(item.variantId)
                      }
                    >
                      Eliminar
                    </button>
                  </div>

                  <p className="store-page__cart-price">
                    {formatCurrency(item.price)} por unidad
                  </p>

                  <div className="store-page__cart-item-footer">
                    <div className="store-page__quantity-control">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          handleCartQuantityChange(item.variantId, -1)
                        }
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        disabled={item.quantity >= item.stock}
                        onClick={() =>
                          handleCartQuantityChange(item.variantId, 1)
                        }
                      >
                        +
                      </button>
                    </div>

                    <strong>
                      {formatCurrency(
                        Number(item.price) * item.quantity,
                      )}
                    </strong>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="store-page__cart-total">
            <span>Total estimado</span>

            <strong>
              {formatCurrency(estimatedTotal)}
            </strong>
          </div>

          <button
            className="store-page__confirm-button"
            type="button"
            disabled={cart.length === 0 || isSubmitting}
            onClick={handleCreateSale}
          >
            {isSubmitting ? "Registrando..." : "Confirmar venta"}
          </button>
        </aside>
      </div>
    </section>
  );
}