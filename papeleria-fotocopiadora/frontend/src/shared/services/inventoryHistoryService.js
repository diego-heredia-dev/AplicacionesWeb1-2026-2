export function createInventoryHistoryService(api) {
  return {
    getInventoryHistory(startDate, endDate) {
      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
      });

      return api.django.get(`/inventory-history/?${params.toString()}`);
    },
  };
}