from django.urls import path

from inventario.views import products


urlpatterns = [
    path("products/", products, name="products"),
]