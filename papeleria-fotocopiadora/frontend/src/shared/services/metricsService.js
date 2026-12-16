export function createMetricsService(api) {
  return {
    getMonthlySales(year) {
      const params = new URLSearchParams({
        year: String(year),
      });

      return api.flask.get(`/sales/monthly/?${params.toString()}`);
    },

    getBestSellingProducts({ year, month, limit = 10 }) {
      const params = new URLSearchParams({
        year: String(year),
        limit: String(limit),
      });

      if (month !== undefined && month !== null) {
        params.set("month", String(month));
      }

      return api.flask.get(
        `/products/best-selling/?${params.toString()}`,
      );
    },
  };
}