from django.urls import path

from ventas.views import create_sale

urlpatterns = [
    path("sales/", create_sale, name="create_sale"),
]