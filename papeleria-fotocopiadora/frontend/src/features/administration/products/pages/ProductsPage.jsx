import { useCallback, useEffect, useState } from "react";
import { useServices } from "../../../../shared/services/useServices";
import ProductForm from "../components/ProductForm";
import VariantForm from "../components/VariantForm";
import "../styles/products-page.css";


export default function ProductsPage() {
  const { productService } = useServices();

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [formProduct, setFormProduct] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [variantProduct, setVariantProduct] = useState(null);

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await productService.getProducts();
      setProducts(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }, [productService]);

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
  }, [productService]);

  const filteredProducts = products.filter((product) =>
    product.nombre.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleCreateProduct(data) {
    setIsSaving(true);

    try {
      await productService.createProduct(data);
      setIsCreating(false);
      await loadProducts();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddVariant(data) {
    setIsSaving(true);

    try {
      await productService.addVariant(variantProduct.id, data);
      setVariantProduct(null);
      await loadProducts();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdateProduct(data) {
    setIsSaving(true);

    try {
      await productService.updateProduct(formProduct.id, data);
      setFormProduct(null);
      await loadProducts();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteProduct(product) {
    const confirmed = window.confirm(
      `¿Estás seguro de eliminar el producto "${product.nombre}"?`,
    );

    if (!confirmed) return;

    try {
      await productService.deleteProduct(product.id);
      await loadProducts();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleEditVariant(variant) {
    const color = window.prompt("Color:", variant.color);

    if (color === null) return;

    const unit = window.prompt(
      "Unidad de medida:",
      variant.unidad_medida,
    );

    if (unit === null) return;

    try {
      await productService.updateVariant(variant.id, {
        color,
        unidad_medida: unit,
      });

      await loadProducts();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleUpdatePrice(variant) {
    const price = window.prompt(
      "Nuevo precio de venta:",
      variant.precio_venta ?? "",
    );

    if (price === null) return;

    if (price.trim() === "" || !Number.isFinite(Number(price)) || Number(price) < 0) {
      setError("Introduce un precio válido.");
      return;
    }

    try {
      await productService.updateVariantPrice(variant.id, price);
      await loadProducts();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleUpdateStock(variant) {
    const quantity = window.prompt(
      "Nueva cantidad de existencias:",
      variant.cantidad ?? "",
    );

    if (quantity === null) return;

    if (!/^\d+$/.test(quantity)) {
      setError("Introduce una cantidad entera válida.");
      return;
    }

    try {
      await productService.updateVariantStock(
        variant.id,
        Number(quantity),
      );

      await loadProducts();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleDeleteVariant(variant) {
    const confirmed = window.confirm(
      "¿Estás seguro de eliminar esta variante?",
    );

    if (!confirmed) return;

    try {
      await productService.deleteVariant(variant.id);
      await loadProducts();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (isLoading) {
    return <p className="products-page__message">Cargando productos...</p>;
  }

  return (
    <section className="products-page">
      <div className="products-page__header">
        <h2 className="products-page__title">Productos</h2>

        <button
          className="products-page__button products-page__button--primary"
          onClick={() => setIsCreating(true)}
        >
          Nuevo producto
        </button>
      </div>

      <input
        className="products-page__search"
        type="search"
        placeholder="Buscar producto..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {error && (
        <div className="products-page__error" role="alert">
          {error}
          <button onClick={() => setError("")}>Cerrar</button>
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <p className="products-page__message">
          No se encontraron productos.
        </p>
      ) : (
        <div className="products-page__list">
          {filteredProducts.map((product) => (
            <article className="products-page__card" key={product.id}>
              <div className="products-page__card-header">
                <h3 className="products-page__product-name">
                  {product.nombre}
                </h3>

                <div className="products-page__actions">
                  <button
                    className="products-page__button"
                    onClick={() => setVariantProduct(product)}
                  >
                    Agregar variante
                  </button>

                  <button
                    className="products-page__button"
                    onClick={() => setFormProduct(product)}
                  >
                    Editar
                  </button>

                  <button
                    className="products-page__button products-page__button--danger"
                    onClick={() => handleDeleteProduct(product)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>

              <div className="products-page__table-wrapper">
                <table className="products-page__table">
                  <thead>
                    <tr>
                      <th>Color</th>
                      <th>Unidad</th>
                      <th>Existencias</th>
                      <th>Precio</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {product.variantes.map((variant) => (
                      <tr key={variant.id}>
                        <td>{variant.color || "Sin color"}</td>
                        <td>{variant.unidad_medida}</td>
                        <td>
                          {variant.cantidad ?? "No definido"}
                        </td>
                        <td>
                          {variant.precio_venta !== null
                            ? `Bs. ${variant.precio_venta}`
                            : "No definido"}
                        </td>
                        <td>
                          <div className="products-page__variant-actions">
                            <button
                              onClick={() => handleEditVariant(variant)}
                            >
                              Editar variante
                            </button>

                            <button
                              onClick={() => handleUpdatePrice(variant)}
                            >
                              Precio
                            </button>

                            <button onClick={() => handleUpdateStock(variant)}>
                              Existencias
                            </button>

                            <button
                              className="products-page__text-button--danger"
                              onClick={() => handleDeleteVariant(variant)}
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ))}
        </div>
      )}

      {(isCreating || formProduct || variantProduct) && (
        <div className="products-page__modal-overlay">
          <div className="products-page__modal">
            {variantProduct ? (
              <VariantForm
                product={variantProduct}
                onSubmit={handleAddVariant}
                onCancel={() => setVariantProduct(null)}
                isSaving={isSaving}
              />
            ) : (
              <ProductForm
                product={formProduct}
                onSubmit={
                  isCreating
                    ? handleCreateProduct
                    : handleUpdateProduct
                }
                onCancel={() => {
                  setIsCreating(false);
                  setFormProduct(null);
                }}
                isSaving={isSaving}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}