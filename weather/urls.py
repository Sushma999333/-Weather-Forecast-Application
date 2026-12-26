from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('weather/', views.get_weather, name='get_weather'),
    path('forecast/', views.get_forecast, name='get_forecast'),
    path('suggestions/', views.location_suggestions, name='location_suggestions'),
]