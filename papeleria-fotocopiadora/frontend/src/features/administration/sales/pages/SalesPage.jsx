import { useEffect, useState } from "react";
import { useServices } from "../../../../shared/services/useServices";
import "../styles/sales-page.css";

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

  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isActive = true;

    salesService.getSales()
      .then((data) => {
        if (isActive) {
          setSales(data);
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
  }, [salesService, refreshKey]);

  function handleRefresh() {
    setError("");
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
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

        <button
          className="sales-page__button"
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
        >
          Actualizar
        </button>
      </header>

      {error && (
        <div className="sales-page__error" role="alert">
          {error}
        </div>
      )}

      {isLoading && (
        <p className="sales-page__message">
          Cargando ventas...
        </p>
      )}

      {!isLoading && !error && sales.length === 0 && (
        <p className="sales-page__message">
          Todavía no existen ventas registradas.
        </p>
      )}

      {!isLoading && sales.length > 0 && (
        <>
          <p className="sales-page__summary">
            {sales.length} ventas registradas.
          </p>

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
        </>
      )}
    </section>
  );
}