from django.urls import path

from inventario.views import products, update_product, update_variant, delete_product, delete_variant

urlpatterns = [
    path("products/", products, name="products"),
    path("products/<int:product_id>/", update_product, name="update_product"),
    path("variants/<int:variant_id>/", update_variant, name="update_variant"),
    path("products/<int:product_id>/", delete_product, name="delete_product"),
    path("variants/<int:variant_id>/", delete_variant, name="delete_variant"),
]

