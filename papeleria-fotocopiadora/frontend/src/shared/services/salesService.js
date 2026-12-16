export function createSalesService(api) {
  return {
    getSales(startDate, endDate) {
      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
      });

      return api.django.get(`/sales/?${params.toString()}`);
    },

    createSale(detalles) {
      return api.django.post("/sales/", { detalles });
    },
  };
}