
from django.urls import path

from routing.views import (
    routes_view,
    health_view,
    forecast_view
)

urlpatterns = [
    path('api/health/', health_view),
    path('api/routes/', routes_view),
    path('api/forecast/', forecast_view),
]
