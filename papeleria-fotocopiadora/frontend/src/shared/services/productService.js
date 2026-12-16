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

    updateVariantPrice(variantId, salePrice) {
      return api.django.patch(`/variants/${variantId}/price/`, {
        sale_price: salePrice,
      });
    },

    updateVariantStock(variantId, quantity) {
      return api.django.patch(`/variants/${variantId}/stock/`, {
        quantity,
      });
    },

    addVariant(productId, variant) {
      return api.django.post(`/products/${productId}/variants/`, variant);
    },
  };
}