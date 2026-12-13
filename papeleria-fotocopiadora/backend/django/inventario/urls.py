from django.urls import path

from inventario.views import products, update_product

urlpatterns = [
    path("products/", products, name="products"),
    path("products/<int:product_id>/", update_product, name="update_product"),
]