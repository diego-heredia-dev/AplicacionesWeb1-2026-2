import { useMemo } from "react";
import { useApi } from "./useApi";
import { createProductService } from "./productService";
import { createSalesService } from "./salesService";
import { createInventoryHistoryService } from "./inventoryHistoryService";
import { createMetricsService } from "./metricsService";

export function useServices() {
  const api = useApi();

  return useMemo(
    () => ({
      productService: createProductService(api),
      salesService: createSalesService(api),
      inventoryHistoryService: createInventoryHistoryService(api),
      metricsService: createMetricsService(api),
    }),
    [api],
  );
}