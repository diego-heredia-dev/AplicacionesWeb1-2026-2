import { useEffect, useMemo, useState } from "react";
import { useServices } from "../../../shared/services/useServices";
import "../styles/metrics-page.css";

const MONTHS = [
  { value: 1, label: "Enero", short: "Ene" },
  { value: 2, label: "Febrero", short: "Feb" },
  { value: 3, label: "Marzo", short: "Mar" },
  { value: 4, label: "Abril", short: "Abr" },
  { value: 5, label: "Mayo", short: "May" },
  { value: 6, label: "Junio", short: "Jun" },
  { value: 7, label: "Julio", short: "Jul" },
  { value: 8, label: "Agosto", short: "Ago" },
  { value: 9, label: "Septiembre", short: "Sep" },
  { value: 10, label: "Octubre", short: "Oct" },
  { value: 11, label: "Noviembre", short: "Nov" },
  { value: 12, label: "Diciembre", short: "Dic" },
];

const CURRENT_YEAR = new Date().getFullYear();

function formatCurrency(value) {
  return `Bs. ${Number(value).toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactCurrency(value) {
  return `Bs. ${Number(value).toLocaleString("es-BO", {
    notation: "compact",
    maximumFractionDigits: 1,
  })}`;
}

export default function MetricsPage() {
  const { metricsService } = useServices();

  const [yearInput, setYearInput] = useState(String(CURRENT_YEAR));
  const [monthInput, setMonthInput] = useState("all");

  const [filters, setFilters] = useState({
    year: CURRENT_YEAR,
    month: null,
  });

  const [monthlySales, setMonthlySales] = useState([]);
  const [bestSellingProducts, setBestSellingProducts] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    Promise.all([
      metricsService.getMonthlySales(filters.year),
      metricsService.getBestSellingProducts({
        year: filters.year,
        month: filters.month,
        limit: 10,
      }),
    ])
      .then(([monthlyResponse, productsResponse]) => {
        if (!isActive) return;

        setMonthlySales(monthlyResponse.monthly_sales ?? []);
        setBestSellingProducts(productsResponse.products ?? []);
        setError("");
      })
      .catch((requestError) => {
        if (!isActive) return;

        setMonthlySales([]);
        setBestSellingProducts([]);
        setError(requestError.message);
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [metricsService, filters]);

  const annualTotal = useMemo(
    () =>
      monthlySales.reduce(
        (total, month) => total + Number(month.total_sales ?? 0),
        0,
      ),
    [monthlySales],
  );

  const annualSalesCount = useMemo(
    () =>
      monthlySales.reduce(
        (total, month) => total + Number(month.sales_count ?? 0),
        0,
      ),
    [monthlySales],
  );

  const maxMonthlyTotal = Math.max(
    0,
    ...monthlySales.map((month) => Number(month.total_sales ?? 0)),
  );

  const maxProductQuantity = Math.max(
    0,
    ...bestSellingProducts.map((product) =>
      Number(product.quantity_sold ?? 0),
    ),
  );

  function handleSearch(event) {
    event.preventDefault();

    const year = Number(yearInput);

    if (!Number.isInteger(year) || year < 2000 || year > CURRENT_YEAR) {
      setError(`Introduce un año entre 2000 y ${CURRENT_YEAR}.`);
      return;
    }

    setError("");
    setIsLoading(true);

    setFilters({
      year,
      month: monthInput === "all" ? null : Number(monthInput),
    });
  }

  return (
    <section className="metrics-page">
      <header className="metrics-page__header">
        <div>
          <h2 className="metrics-page__title">Métricas</h2>

          <p className="metrics-page__description">
            Resumen de ventas y productos más vendidos.
          </p>
        </div>
      </header>

      <form
        className="metrics-page__filters"
        onSubmit={handleSearch}
      >
        <label className="metrics-page__field">
          Año
          <input
            className="metrics-page__input"
            type="number"
            min="2000"
            max={CURRENT_YEAR}
            value={yearInput}
            onChange={(event) => setYearInput(event.target.value)}
            required
          />
        </label>

        <label className="metrics-page__field">
          Mes para ranking
          <select
            className="metrics-page__input"
            value={monthInput}
            onChange={(event) => setMonthInput(event.target.value)}
          >
            <option value="all">Todos los meses</option>

            {MONTHS.map((month) => (
              <option key={month.value} value={month.value}>
                {month.label}
              </option>
            ))}
          </select>
        </label>

        <button
          className="metrics-page__button"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Consultando..." : "Consultar"}
        </button>
      </form>

      {error && (
        <div className="metrics-page__error" role="alert">
          {error}
        </div>
      )}

      {isLoading && (
        <p className="metrics-page__message">
          Cargando métricas...
        </p>
      )}

      {!isLoading && !error && (
        <>
          <section className="metrics-page__summary">
            <article className="metrics-page__card">
              <span className="metrics-page__card-label">
                Total vendido en {filters.year}
              </span>

              <strong className="metrics-page__card-value">
                {formatCurrency(annualTotal)}
              </strong>
            </article>

            <article className="metrics-page__card">
              <span className="metrics-page__card-label">
                Ventas registradas en {filters.year}
              </span>

              <strong className="metrics-page__card-value">
                {annualSalesCount}
              </strong>
            </article>
          </section>

          <div className="metrics-page__dashboard">
            <section className="metrics-page__panel">
              <header className="metrics-page__panel-header">
                <div>
                  <h3 className="metrics-page__panel-title">
                    Ventas mensuales
                  </h3>

                  <p className="metrics-page__panel-description">
                    Total vendido y cantidad de ventas por mes.
                  </p>
                </div>

                <span className="metrics-page__year">
                  {filters.year}
                </span>
              </header>

              <div className="metrics-page__chart">
                {monthlySales.map((month) => {
                  const amount = Number(month.total_sales ?? 0);

                  const height =
                    maxMonthlyTotal > 0
                      ? (amount / maxMonthlyTotal) * 100
                      : 0;

                  const monthName =
                    MONTHS[Number(month.month) - 1]?.label;

                  const monthShort =
                    MONTHS[Number(month.month) - 1]?.short;

                  return (
                    <div
                      className="metrics-page__month"
                      key={month.month}
                      title={`${monthName}: ${formatCurrency(amount)} · ${month.sales_count} ventas`}
                    >
                      <span className="metrics-page__bar-value">
                        {formatCompactCurrency(amount)}
                      </span>

                      <div className="metrics-page__bar-track">
                        <div
                          className="metrics-page__bar"
                          style={{ height: `${height}%` }}
                        />
                      </div>

                      <span className="metrics-page__month-name">
                        {monthShort}
                      </span>

                      <span className="metrics-page__month-count">
                        {month.sales_count} ventas
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="metrics-page__panel">
              <header className="metrics-page__panel-header">
                <div>
                  <h3 className="metrics-page__panel-title">
                    Productos más vendidos
                  </h3>

                  <p className="metrics-page__panel-description">
                    Unidades vendidas durante{" "}
                    {filters.month
                      ? MONTHS[filters.month - 1].label
                      : filters.year}
                    .
                  </p>
                </div>
              </header>

              {bestSellingProducts.length === 0 ? (
                <p className="metrics-page__message">
                  No existen ventas registradas para este período.
                </p>
              ) : (
                <div className="metrics-page__ranking">
                  {bestSellingProducts.map((product, index) => {
                    const quantity = Number(product.quantity_sold);

                    const width =
                      maxProductQuantity > 0
                        ? (quantity / maxProductQuantity) * 100
                        : 0;

                    return (
                      <article
                        className="metrics-page__ranking-item"
                        key={product.product_id}
                      >
                        <div className="metrics-page__ranking-header">
                          <div className="metrics-page__ranking-name">
                            <span className="metrics-page__ranking-position">
                              {index + 1}
                            </span>

                            <strong>{product.product}</strong>
                          </div>

                          <span className="metrics-page__ranking-quantity">
                            {quantity} unidades
                          </span>
                        </div>

                        <div className="metrics-page__ranking-track">
                          <div
                            className="metrics-page__ranking-bar"
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}