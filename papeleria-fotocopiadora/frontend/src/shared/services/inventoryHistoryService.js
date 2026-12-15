export function createInventoryHistoryService(api) {
  return {
    getInventoryHistory() {
      return api.django.get("/inventory-history/");
    },
  };
}