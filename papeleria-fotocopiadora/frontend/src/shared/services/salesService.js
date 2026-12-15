export function createSalesService(api) {
  return {
    getSales() {
      return api.django.get("/sales/");
    },

    createSale(detalles) {
      return api.django.post("/sales/", { detalles });
    },
  };
}