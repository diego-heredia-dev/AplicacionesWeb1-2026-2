export function createProductService(api) {
  return {
    getProducts() {
      return api.django.get("/products/");
    },

    createProduct(product) {
      return api.django.post("/products/", product);
    },

    updateProduct(productId, data) {
      return api.django.patch(`/products/${productId}/`, data);
    },

    deleteProduct(productId) {
      return api.django.delete(`/products/${productId}/`);
    },

    updateVariant(variantId, data) {
      return api.django.patch(`/variants/${variantId}/`, data);
    },

    deleteVariant(variantId) {
      return api.django.delete(`/variants/${variantId}/`);
    },

    updateVariantPrice(variantId, precioVenta) {
      return api.django.patch(`/variants/${variantId}/price/`, {
        precio_venta: precioVenta,
      });
    },

    updateVariantStock(variantId, cantidad) {
      return api.django.patch(`/variants/${variantId}/stock/`, {
        cantidad,
      });
    },
  };
}