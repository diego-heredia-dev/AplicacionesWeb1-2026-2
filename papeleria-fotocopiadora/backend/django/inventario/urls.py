from django.urls import path

from inventario.views import products, update_product, update_variant, update_variant_price, update_variant_stock, add_variant

urlpatterns = [
    path("products/", products, name="products"),
    path("products/<int:product_id>/", update_product, name="update_product"),
    path("variants/<int:variant_id>/", update_variant, name="update_variant"),
    path("variants/<int:variant_id>/price/", update_variant_price, name="update_variant_price"),
    path("variants/<int:variant_id>/stock/", update_variant_stock, name="update_variant_stock"),
    path("products/<int:product_id>/variants/", add_variant, name="add_variant"),
]

