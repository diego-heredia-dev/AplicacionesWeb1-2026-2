import { useState } from "react";
import "./ProductForm.css";

function createEmptyVariant() {
  return {
    color: "",
    unidad_medida: "",
    cantidad: "",
    precio_venta: "",
  };
}

export default function ProductForm({
  product,
  onSubmit,
  onCancel,
  isSaving,
}) {
  const [name, setName] = useState(product?.nombre ?? "");
  const [variants, setVariants] = useState(
    product?.variantes?.length
      ? product.variantes.map((variant) => ({
          color: variant.color,
          unidad_medida: variant.unidad_medida,
          cantidad: variant.cantidad ?? "",
          precio_venta: variant.precio_venta ?? "",
        }))
      : [createEmptyVariant()],
  );
  const [error, setError] = useState("");

  function updateVariant(index, field, value) {
    setVariants((current) =>
      current.map((variant, currentIndex) =>
        currentIndex === index
          ? { ...variant, [field]: value }
          : variant,
      ),
    );
  }

  function addVariant() {
    setVariants((current) => [...current, createEmptyVariant()]);
  }

  function removeVariant(index) {
    setVariants((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("El nombre del producto es obligatorio.");
      return;
    }

    if (!product && variants.length === 0) {
      setError("El producto debe tener al menos una variante.");
      return;
    }

    const data = product
      ? { nombre: name.trim() }
      : {
          nombre: name.trim(),
          variantes: variants.map((variant) => ({
            color: variant.color.trim(),
            unidad_medida: variant.unidad_medida.trim(),
            cantidad:
              variant.cantidad === "" ? null : Number(variant.cantidad),
            precio_venta:
              variant.precio_venta === ""
                ? null
                : variant.precio_venta,
          })),
        };

    try {
      await onSubmit(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <form className="product-form" onSubmit={handleSubmit}>
      <h2 className="product-form__title">
        {product ? "Editar producto" : "Nuevo producto"}
      </h2>

      <label className="product-form__field">
        Nombre del producto
        <input
          className="product-form__input"
          type="text"
          value={name}
          maxLength={150}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </label>

      {!product && (
        <section className="product-form__variants">
          <div className="product-form__section-header">
            <h3>Variantes</h3>

            <button
              className="product-form__button product-form__button--secondary"
              type="button"
              onClick={addVariant}
            >
              Agregar variante
            </button>
          </div>

          {variants.map((variant, index) => (
            <div className="product-form__variant" key={index}>
              <label className="product-form__field">
                Color
                <input
                  className="product-form__input"
                  value={variant.color}
                  maxLength={50}
                  onChange={(event) =>
                    updateVariant(index, "color", event.target.value)
                  }
                />
              </label>

              <label className="product-form__field">
                Unidad de medida
                <input
                  className="product-form__input"
                  value={variant.unidad_medida}
                  maxLength={30}
                  onChange={(event) =>
                    updateVariant(index, "unidad_medida", event.target.value)
                  }
                  required
                />
              </label>

              <label className="product-form__field">
                Existencias
                <input
                  className="product-form__input"
                  type="number"
                  min="0"
                  step="1"
                  value={variant.cantidad}
                  onChange={(event) =>
                    updateVariant(index, "cantidad", event.target.value)
                  }
                />
              </label>

              <label className="product-form__field">
                Precio de venta
                <input
                  className="product-form__input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={variant.precio_venta}
                  onChange={(event) =>
                    updateVariant(index, "precio_venta", event.target.value)
                  }
                />
              </label>

              {variants.length > 1 && (
                <button
                  className="product-form__remove"
                  type="button"
                  onClick={() => removeVariant(index)}
                >
                  Eliminar variante
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {error && <p className="product-form__error">{error}</p>}

      <div className="product-form__actions">
        <button
          className="product-form__button product-form__button--primary"
          type="submit"
          disabled={isSaving}
        >
          {isSaving ? "Guardando..." : "Guardar"}
        </button>

        <button
          className="product-form__button product-form__button--secondary"
          type="button"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}