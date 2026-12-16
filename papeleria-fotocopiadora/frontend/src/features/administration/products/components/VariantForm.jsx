import { useState } from "react";
import "./VariantForm.css";

export default function VariantForm({
  product,
  onSubmit,
  onCancel,
  isSaving,
}) {
  const [color, setColor] = useState("");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!unit.trim()) {
      setError("La unidad de medida es obligatoria.");
      return;
    }

    const data = {
      color: color.trim(),
      unidad_medida: unit.trim(),
      cantidad: quantity === "" ? null : Number(quantity),
      precio_venta: salePrice === "" ? null : salePrice,
    };

    try {
      await onSubmit(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <form className="variant-form" onSubmit={handleSubmit}>
      <h2 className="variant-form__title">Agregar variante</h2>

      <p className="variant-form__product">
        Producto: {product.nombre}
      </p>

      <label className="variant-form__field">
        Color
        <input
          className="variant-form__input"
          value={color}
          maxLength={50}
          onChange={(event) => setColor(event.target.value)}
        />
      </label>

      <label className="variant-form__field">
        Unidad de medida
        <input
          className="variant-form__input"
          value={unit}
          maxLength={30}
          onChange={(event) => setUnit(event.target.value)}
          required
        />
      </label>

      <label className="variant-form__field">
        Existencias
        <input
          className="variant-form__input"
          type="number"
          min="0"
          step="1"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
        />
      </label>

      <label className="variant-form__field">
        Precio de venta
        <input
          className="variant-form__input"
          type="number"
          min="0"
          step="0.01"
          value={salePrice}
          onChange={(event) => setSalePrice(event.target.value)}
        />
      </label>

      {error && (
        <p className="variant-form__error" role="alert">
          {error}
        </p>
      )}

      <div className="variant-form__actions">
        <button
          className="variant-form__button variant-form__button--primary"
          type="submit"
          disabled={isSaving}
        >
          {isSaving ? "Guardando..." : "Guardar"}
        </button>

        <button
          className="variant-form__button variant-form__button--secondary"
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