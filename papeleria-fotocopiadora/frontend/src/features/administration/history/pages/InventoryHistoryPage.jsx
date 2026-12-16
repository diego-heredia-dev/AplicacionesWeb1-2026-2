import { useState } from "react";
import { useServices } from "../../../../shared/services/useServices";
import "../styles/inventory-history-page.css";

const OPERATION_LABELS = {
  entrada: "Entrada",
  ajuste: "Ajuste",
  venta: "Venta",
  reversion_venta: "Reversión de venta",
  inicializacion: "Inicialización",
};

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getInitialStartDate() {
  const today = new Date();

  return formatDateInput(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
}

function getInitialEndDate() {
  return formatDateInput(new Date());
}

function formatMovementDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatNullableValue(value) {
  return value === null || value === undefined
    ? "null"
    : value;
}

function formatVariation(value) {
  if (value === null || value === undefined) {
    return "null";
  }

  return value > 0 ? `+${value}` : value;
}

export default function InventoryHistoryPage() {
  const { inventoryHistoryService } = useServices();

  const [startDate, setStartDate] = useState(getInitialStartDate);
  const [endDate, setEndDate] = useState(getInitialEndDate);
  const [movements, setMovements] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");

  async function handleSearch(event) {
    event.preventDefault();

    setError("");

    if (!startDate || !endDate) {
      setError("Debes seleccionar ambas fechas.");
      return;
    }

    if (startDate > endDate) {
      setError("La fecha inicial no puede ser posterior a la fecha final.");
      return;
    }

    setIsLoading(true);
    setHasSearched(true);

    try {
      const data = await inventoryHistoryService.getInventoryHistory(
        startDate,
        endDate,
      );

      setMovements(data);
    } catch (requestError) {
      setMovements([]);
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleDateChange(setDate, value) {
    setDate(value);
    setMovements([]);
    setHasSearched(false);
    setError("");
  }

  return (
    <section className="inventory-history-page">
      <header className="inventory-history-page__header">
        <h2 className="inventory-history-page__title">
          Historial de inventario
        </h2>

        <p className="inventory-history-page__description">
          Consulta los movimientos de existencias registrados.
        </p>
      </header>

      <form
        className="inventory-history-page__filters"
        onSubmit={handleSearch}
      >
        <label className="inventory-history-page__field">
          Desde
          <input
            className="inventory-history-page__input"
            type="date"
            value={startDate}
            max={endDate}
            onChange={(event) =>
              handleDateChange(setStartDate, event.target.value)
            }
            required
          />
        </label>

        <label className="inventory-history-page__field">
          Hasta
          <input
            className="inventory-history-page__input"
            type="date"
            value={endDate}
            min={startDate}
            onChange={(event) =>
              handleDateChange(setEndDate, event.target.value)
            }
            required
          />
        </label>

        <button
          className="inventory-history-page__button"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Consultando..." : "Consultar"}
        </button>
      </form>

      {error && (
        <div className="inventory-history-page__error" role="alert">
          {error}
        </div>
      )}

      {isLoading && (
        <p className="inventory-history-page__message">
          Consultando movimientos...
        </p>
      )}

      {!isLoading && hasSearched && !error && movements.length > 0 && (
        <p className="inventory-history-page__summary">
          {movements.length} movimientos encontrados.
        </p>
      )}

      {!isLoading && hasSearched && !error && movements.length === 0 && (
        <p className="inventory-history-page__message">
          No se encontraron movimientos para el rango de fechas seleccionado.
        </p>
      )}

      {!hasSearched && (
        <p className="inventory-history-page__message">
          Selecciona un rango de fechas y pulsa Consultar.
        </p>
      )}

      {!isLoading && movements.length > 0 && (
        <div className="inventory-history-page__table-wrapper">
          <table className="inventory-history-page__table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Producto</th>
                <th>Color</th>
                <th>Unidad</th>
                <th>Operación</th>
                <th>Cant. anterior</th>
                <th>Variación</th>
                <th>Cant. resultante</th>
                <th>Venta</th>
                <th>Usuario</th>
              </tr>
            </thead>

            <tbody>
              {movements.map((movement) => (
                <tr key={movement.id}>
                  <td>{formatMovementDate(movement.fecha)}</td>

                  <td>{movement.producto.nombre}</td>

                  <td>
                    {movement.variante.color || "Sin color"}
                  </td>

                  <td>{movement.variante.unidad_medida}</td>

                  <td>
                    {OPERATION_LABELS[movement.tipo_operacion] ??
                      movement.tipo_operacion}
                  </td>

                  <td>
                    {formatNullableValue(movement.cantidad_anterior)}
                  </td>

                  <td>
                    {formatVariation(movement.variacion)}
                  </td>

                  <td>{movement.cantidad_resultante}</td>

                  <td>
                    {movement.venta_id !== null
                      ? `#${movement.venta_id}`
                      : "—"}
                  </td>

                  <td
                    className="inventory-history-page__user"
                    title={movement.usuario_auth0_sub}
                  >
                    {movement.usuario_auth0_sub}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}