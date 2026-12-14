from django.urls import path

from ventas.views import sales_endpoint

urlpatterns = [
    path("sales/", sales_endpoint, name="sales"),
]