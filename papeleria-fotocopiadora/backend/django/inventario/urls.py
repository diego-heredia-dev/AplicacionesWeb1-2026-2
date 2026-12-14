from django.urls import path

from inventario.views import products, update_product, update_variant, update_variant_price

urlpatterns = [
    path("products/", products, name="products"),
    path("products/<int:product_id>/", update_product, name="update_product"),
    path("variants/<int:variant_id>/", update_variant, name="update_variant"),
    path("variants/<int:variant_id>/price/", update_variant_price, name="update_variant_price"),
]

