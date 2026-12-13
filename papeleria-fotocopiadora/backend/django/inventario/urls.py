from django.urls import path

from inventario.views import products, update_product, update_variant

urlpatterns = [
    path("products/", products, name="products"),
    path("products/<int:product_id>/", update_product, name="update_product"),
    path("variants/<int:variant_id>/", update_variant, name="update_variant"),
]

