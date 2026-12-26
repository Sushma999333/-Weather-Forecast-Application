
import requests

from django.conf import settings
from django.core.cache import cache

from rest_framework.decorators import api_view
from rest_framework.response import Response


# --------------------------------------------------
# LOCATION SEARCH BY CITY / VILLAGE NAME
# --------------------------------------------------

def get_coordinates(city):
    city = city.strip()

    cache_key = f"weather_location_{city.lower()}"

    cached_location = cache.get(cache_key)

    if cached_location:
        return cached_location

    url = "https://nominatim.openstreetmap.org/search"

    params = {
        "q": city,
        "format": "jsonv2",
        "addressdetails": 1,
        "limit": 5
    }

    headers = {
        "User-Agent": "WeatherForecastApplication/1.0"
    }

    response = requests.get(
        url,
        params=params,
        headers=headers,
        timeout=15
    )

    response.raise_for_status()

    results = response.json()

    if not results:
        return None

    result = results[0]
    address = result.get("address", {})

    location_name = (
        address.get("village")
        or address.get("town")
        or address.get("city")
        or address.get("hamlet")
        or address.get("municipality")
        or result.get("name")
        or city
    )

    location = {
        "latitude": float(result["lat"]),
        "longitude": float(result["lon"]),
        "city": location_name,
        "country": address.get("country_code", "").upper()
    }

    cache.set(cache_key, location, 86400)

    return location


# --------------------------------------------------
# LOCATION AUTOCOMPLETE API
# --------------------------------------------------

@api_view(['GET'])
def location_suggestions(request):

    query = request.GET.get('q', '').strip()

    if len(query) < 3:
        return Response({
            "suggestions": []
        })

    cache_key = f"location_suggestions_{query.lower()}"

    cached_results = cache.get(cache_key)

    if cached_results is not None:
        return Response({
            "suggestions": cached_results
        })

    try:

        url = "https://nominatim.openstreetmap.org/search"

        params = {
            "q": query,
            "format": "jsonv2",
            "addressdetails": 1,
            "limit": 5
        }

        headers = {
            "User-Agent": "WeatherForecastApplication/1.0"
        }

        response = requests.get(
            url,
            params=params,
            headers=headers,
            timeout=15
        )

        response.raise_for_status()

        results = response.json()

        suggestions = []

        for result in results:

            address = result.get("address", {})

            location_name = (
                address.get("village")
                or address.get("town")
                or address.get("city")
                or address.get("hamlet")
                or address.get("municipality")
                or result.get("name")
                or query
            )

            suggestions.append({
                "name": location_name,
                "display_name": result.get("display_name", ""),
                "latitude": float(result["lat"]),
                "longitude": float(result["lon"]),
                "country": address.get(
                    "country_code", ""
                ).upper()
            })

        cache.set(cache_key, suggestions, 3600)

        return Response({
            "suggestions": suggestions
        })

    except requests.RequestException:

        return Response(
            {"error": "Unable to fetch location suggestions"},
            status=503
        )


# --------------------------------------------------
# LOCATION SEARCH BY GPS COORDINATES
# --------------------------------------------------

def get_location_from_coordinates(lat, lon):

    try:
        latitude = float(lat)
        longitude = float(lon)

        if not (-90 <= latitude <= 90):
            return None

        if not (-180 <= longitude <= 180):
            return None

        url = "https://nominatim.openstreetmap.org/reverse"

        params = {
            "lat": latitude,
            "lon": longitude,
            "format": "jsonv2",
            "addressdetails": 1
        }

        headers = {
            "User-Agent": "WeatherForecastApplication/1.0"
        }

        response = requests.get(
            url,
            params=params,
            headers=headers,
            timeout=15
        )

        response.raise_for_status()

        data = response.json()
        address = data.get("address", {})

        location_name = (
            address.get("village")
            or address.get("town")
            or address.get("city")
            or address.get("suburb")
            or address.get("hamlet")
            or "Current Location"
        )

        return {
            "latitude": latitude,
            "longitude": longitude,
            "city": location_name,
            "country": address.get("country_code", "").upper()
        }

    except (requests.RequestException, ValueError, TypeError):
        return None


# --------------------------------------------------
# HOME API
# --------------------------------------------------

@api_view(['GET'])
def home(request):

    return Response({
        "message": "Welcome to Weather Forecast API",
        "status": "success"
    })


# --------------------------------------------------
# CURRENT WEATHER API
# --------------------------------------------------

@api_view(['GET'])
def get_weather(request):

    city = request.GET.get('city', '').strip()
    lat = request.GET.get('lat')
    lon = request.GET.get('lon')

    if not city and (lat is None or lon is None):
        return Response(
            {"error": "Please provide a city or location coordinates"},
            status=400
        )

    try:

        # Get location using GPS coordinates
        if lat is not None and lon is not None:
            location = get_location_from_coordinates(lat, lon)

        # Get location using city or village name
        else:
            location = get_coordinates(city)

        if not location:
            return Response(
                {"error": "Location not found"},
                status=404
            )

        url = "https://api.openweathermap.org/data/2.5/weather"

        params = {
            "lat": location["latitude"],
            "lon": location["longitude"],
            "appid": settings.OPENWEATHER_API_KEY,
            "units": "metric"
        }

        response = requests.get(
            url,
            params=params,
            timeout=10
        )

        data = response.json()

        if response.status_code != 200:
            return Response(
                {
                    "error": data.get(
                        "message",
                        "Unable to fetch weather"
                    )
                },
                status=response.status_code
            )

        weather_data = {
            "city": location["city"],
            "country": location["country"],
            "temperature": data["main"]["temp"],
            "feels_like": data["main"]["feels_like"],
            "humidity": data["main"]["humidity"],
            "wind_speed": data["wind"]["speed"],
            "description": data["weather"][0]["description"]
        }

        return Response(weather_data)

    except requests.RequestException:

        return Response(
            {"error": "Unable to connect to weather service"},
            status=503
        )


# --------------------------------------------------
# 5-DAY FORECAST API
# --------------------------------------------------

@api_view(['GET'])
def get_forecast(request):

    city = request.GET.get('city', '').strip()
    lat = request.GET.get('lat')
    lon = request.GET.get('lon')

    if not city and (lat is None or lon is None):
        return Response(
            {"error": "Please provide a city or location coordinates"},
            status=400
        )

    try:

        # Get location using GPS coordinates
        if lat is not None and lon is not None:
            location = get_location_from_coordinates(lat, lon)

        # Get location using city or village name
        else:
            location = get_coordinates(city)

        if not location:
            return Response(
                {"error": "Location not found"},
                status=404
            )

        url = "https://api.openweathermap.org/data/2.5/forecast"

        params = {
            "lat": location["latitude"],
            "lon": location["longitude"],
            "appid": settings.OPENWEATHER_API_KEY,
            "units": "metric"
        }

        response = requests.get(
            url,
            params=params,
            timeout=10
        )

        data = response.json()

        if response.status_code != 200:
            return Response(
                {
                    "error": data.get(
                        "message",
                        "Unable to fetch forecast"
                    )
                },
                status=response.status_code
            )

        daily_forecast = []

        for item in data["list"]:

            if "12:00:00" in item["dt_txt"]:

                daily_forecast.append({
                    "date": item["dt_txt"].split(" ")[0],
                    "temperature": item["main"]["temp"],
                    "description": item["weather"][0]["description"],
                    "humidity": item["main"]["humidity"],
                    "icon": item["weather"][0]["icon"]
                })

        return Response({
            "city": location["city"],
            "country": location["country"],
            "forecast": daily_forecast
        })

    except requests.RequestException:

        return Response(
            {"error": "Unable to connect to weather service"},
            status=503
        )
