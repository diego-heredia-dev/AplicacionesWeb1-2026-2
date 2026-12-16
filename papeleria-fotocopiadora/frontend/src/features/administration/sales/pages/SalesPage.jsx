import { useState } from "react";
import { useServices } from "../../../../shared/services/useServices";
import "../styles/sales-page.css";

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

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Fecha no disponible";
  }

  return new Intl.DateTimeFormat("es-BO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/La_Paz",
  }).format(date);
}

function formatCurrency(value) {
  return `Bs. ${Number(value).toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function SalesPage() {
  const { salesService } = useServices();

  const [startDate, setStartDate] = useState(getInitialStartDate);
  const [endDate, setEndDate] = useState(getInitialEndDate);
  const [sales, setSales] = useState([]);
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
    setSales([]);

    try {
      const data = await salesService.getSales(
        startDate,
        endDate,
      );

      setSales(data);
    } catch (requestError) {
      setSales([]);
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleDateChange(setDate, value) {
    setDate(value);
    setSales([]);
    setHasSearched(false);
    setError("");
  }

  return (
    <section className="sales-page">
      <header className="sales-page__header">
        <div>
          <h2 className="sales-page__title">
            Ventas
          </h2>

          <p className="sales-page__description">
            Consulta las ventas presenciales registradas.
          </p>
        </div>
      </header>

      <form
        className="sales-page__filters"
        onSubmit={handleSearch}
      >
        <label className="sales-page__field">
          Desde
          <input
            className="sales-page__input"
            type="date"
            value={startDate}
            max={endDate}
            onChange={(event) =>
              handleDateChange(setStartDate, event.target.value)
            }
            required
          />
        </label>

        <label className="sales-page__field">
          Hasta
          <input
            className="sales-page__input"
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
          className="sales-page__button"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Consultando..." : "Consultar"}
        </button>
      </form>

      {error && (
        <div className="sales-page__error" role="alert">
          {error}
        </div>
      )}

      {isLoading && (
        <p className="sales-page__message">
          Consultando ventas...
        </p>
      )}

      {!isLoading && hasSearched && !error && sales.length > 0 && (
        <p className="sales-page__summary">
          {sales.length} ventas encontradas.
        </p>
      )}

      {!isLoading && hasSearched && !error && sales.length === 0 && (
        <p className="sales-page__message">
          No se encontraron ventas para el rango de fechas seleccionado.
        </p>
      )}

      {!hasSearched && (
        <p className="sales-page__message">
          Selecciona un rango de fechas y pulsa Consultar.
        </p>
      )}

      {!isLoading && sales.length > 0 && (
        <div className="sales-page__list">
          {sales.map((sale) => (
            <article
              className="sales-page__card"
              key={sale.id}
            >
              <header className="sales-page__card-header">
                <div>
                  <h3 className="sales-page__sale-title">
                    Venta #{sale.id}
                  </h3>

                  <p className="sales-page__date">
                    {formatDate(sale.fecha)}
                  </p>
                </div>

                <div className="sales-page__total">
                  <span className="sales-page__total-label">
                    Total
                  </span>

                  <strong>
                    {formatCurrency(sale.total)}
                  </strong>
                </div>
              </header>

              <div className="sales-page__details">
                <table className="sales-page__table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Color</th>
                      <th>Unidad</th>
                      <th>Cantidad</th>
                      <th>Precio unitario</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sale.detalles.map((detail) => (
                      <tr key={detail.id}>
                        <td>{detail.producto.nombre}</td>

                        <td>
                          {detail.variante.color || "Sin color"}
                        </td>

                        <td>
                          {detail.variante.unidad_medida}
                        </td>

                        <td>{detail.cantidad}</td>

                        <td>
                          {formatCurrency(detail.precio_unitario)}
                        </td>

                        <td>
                          {formatCurrency(detail.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <footer className="sales-page__card-footer">
                <span>Usuario (Auth0)</span>

                <span
                  className="sales-page__user"
                  title={sale.usuario_auth0_sub}
                >
                  {sale.usuario_auth0_sub}
                </span>
              </footer>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}