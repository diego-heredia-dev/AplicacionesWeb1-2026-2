from django.urls import path

from historial.views import get_inventory_history

urlpatterns = [
    path("inventory-history/", get_inventory_history, name="inventory_history"),
]