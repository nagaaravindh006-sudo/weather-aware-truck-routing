
import math
import time
from datetime import datetime, timedelta, timezone

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from .risk_calculator import classify_weather


NOMINATIM = 'https://nominatim.openstreetmap.org/search'
OSRM = 'https://router.project-osrm.org/route/v1/driving'
OPEN_METEO = 'https://api.open-meteo.com/v1/forecast'

HEADERS = {
    'User-Agent': 'WeatherAwareTruckRoutingDemo/1.0 (educational project)'
}


# Retry temporary weather API failures
retry_strategy = Retry(
    total=3,
    backoff_factor=1,
    status_forcelist=[429, 500, 502, 503, 504],
    allowed_methods=['GET'],
    respect_retry_after_header=True
)

weather_session = requests.Session()
weather_adapter = HTTPAdapter(max_retries=retry_strategy)

weather_session.mount('https://', weather_adapter)
weather_session.mount('http://', weather_adapter)


# 1. Convert a place name into latitude and longitude
def geocode(place):

    response = requests.get(
        NOMINATIM,
        params={
            'q': place,
            'format': 'jsonv2',
            'limit': 1
        },
        headers=HEADERS,
        timeout=20
    )

    response.raise_for_status()

    results = response.json()

    if not results:
        raise ValueError(f'Could not find location: {place}')

    time.sleep(1)

    return {
        'lat': float(results[0]['lat']),
        'lon': float(results[0]['lon']),
        'label': results[0].get('display_name', place)
    }


# 2. Get possible driving routes
def get_route_options(origin, destination):

    coords = (
        f"{origin['lon']},{origin['lat']};"
        f"{destination['lon']},{destination['lat']}"
    )

    response = requests.get(
        f'{OSRM}/{coords}',
        params={
            'alternatives': '3',
            'overview': 'full',
            'geometries': 'geojson',
            'steps': 'false'
        },
        timeout=45
    )

    response.raise_for_status()

    data = response.json()

    if data.get('code') != 'Ok' or not data.get('routes'):
        raise ValueError(
            'Routing service could not find a driving route '
            'for these locations.'
        )

    routes = []

    for i, route in enumerate(data['routes'][:3]):

        geometry = [
            [lat, lon]
            for lon, lat in route['geometry']['coordinates']
        ]

        routes.append({
            'id': f'route-{i + 1}',
            'name': f'Route {i + 1}',
            'distance_meters': route['distance'],
            'duration_seconds': route['duration'],
            'geometry': geometry
        })

    return routes


# 3. Calculate distance between two coordinates
def haversine_miles(a, b):

    lat1, lon1 = map(math.radians, a)
    lat2, lon2 = map(math.radians, b)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    h = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    return 3958.8 * 2 * math.asin(math.sqrt(h))


# 4. Select checkpoints along the route
def sample_geometry(points, interval_miles):

    if len(points) < 2:
        return []

    if interval_miles <= 0:
        raise ValueError(
            'Checkpoint interval must be greater than zero.'
        )

    cumulative = [0.0]

    for i in range(1, len(points)):

        distance = haversine_miles(
            points[i - 1],
            points[i]
        )

        cumulative.append(cumulative[-1] + distance)

    total = cumulative[-1]

    targets = [0.0]
    distance = interval_miles

    while distance < total:
        targets.append(distance)
        distance += interval_miles

    if total > 0:
        targets.append(total)

    samples = []
    segment = 1

    for target in targets:

        while (
            segment < len(cumulative) - 1
            and cumulative[segment] < target
        ):
            segment += 1

        start = cumulative[segment - 1]
        end = cumulative[segment]

        ratio = (
            0
            if end == start
            else (target - start) / (end - start)
        )

        p1 = points[segment - 1]
        p2 = points[segment]

        point = [
            p1[0] + (p2[0] - p1[0]) * ratio,
            p1[1] + (p2[1] - p1[1]) * ratio
        ]

        samples.append((target, point))

    return samples


# 5. Fetch weather for multiple checkpoints in ONE API request
def fetch_weather_batch(samples, etas):

    if not samples:
        return []

    latitudes = ','.join(
        f"{point[1][0]:.6f}" for point in samples
    )

    longitudes = ','.join(
        f"{point[1][1]:.6f}" for point in samples
    )

    params = {
        'latitude': latitudes,
        'longitude': longitudes,
        'hourly': (
            'wind_speed_10m,precipitation,rain,snowfall'
        ),
        'wind_speed_unit': 'mph',
        'precipitation_unit': 'inch',
        'timezone': 'UTC',
        'forecast_days': 7
    }

    try:

        response = weather_session.get(
            OPEN_METEO,
            params=params,
            headers=HEADERS,
            timeout=60
        )

        response.raise_for_status()

        data = response.json()

        # Multiple coordinates return a list.
        # A single coordinate returns one dictionary.
        if isinstance(data, dict):
            data = [data]

        if not isinstance(data, list):
            return [None] * len(samples)

        weather_results = []

        for i, eta in enumerate(etas):

            if i >= len(data):
                weather_results.append(None)
                continue

            location_data = data[i]
            hourly = location_data.get('hourly', {})
            times = hourly.get('time', [])

            if not times:
                weather_results.append(None)
                continue

            if eta.tzinfo is None:
                eta = eta.replace(tzinfo=timezone.utc)

            eta_utc = eta.astimezone(timezone.utc)

            forecast_times = [
                datetime.fromisoformat(t).replace(
                    tzinfo=timezone.utc
                )
                for t in times
            ]

            if (
                eta_utc < forecast_times[0]
                or eta_utc > forecast_times[-1]
            ):
                weather_results.append(None)
                continue

            nearest_index = min(
                range(len(forecast_times)),
                key=lambda j: abs(
                    (eta_utc - forecast_times[j]).total_seconds()
                )
            )

            def get_value(key):

                values = hourly.get(key) or []

                if (
                    nearest_index < len(values)
                    and values[nearest_index] is not None
                ):
                    return float(values[nearest_index])

                return None

            weather = {
                'wind_mph': get_value('wind_speed_10m'),
                'rain_in_hr': get_value('rain'),
                'snow_in_hr': get_value('snowfall')
            }

            if any(value is None for value in weather.values()):
                weather_results.append(None)
            else:
                weather_results.append(weather)

        return weather_results

    except (requests.RequestException, ValueError) as exc:

        print(f'Open-Meteo weather request failed: {exc}')

        # Keep route analysis working if weather is unavailable.
        return [None] * len(samples)


# 6. Add weather information to each route
def enrich_route_with_weather(
    route,
    departure,
    load_lb,
    interval,
    index
):

    geometry = route['geometry']

    samples = sample_geometry(
        geometry,
        interval
    )

    total_miles = (
        route['distance_meters'] / 1609.344
    )

    duration_seconds = route['duration_seconds']

    # Calculate ETA for every checkpoint first
    etas = []

    for distance, point in samples:

        fraction = (
            0
            if total_miles == 0
            else min(1, distance / total_miles)
        )

        eta = departure + timedelta(
            seconds=duration_seconds * fraction
        )

        etas.append(eta)

    # Fetch all checkpoint weather together
    weather_results = fetch_weather_batch(
        samples,
        etas
    )

    checkpoints = []

    for i, (distance, point) in enumerate(samples):

        eta = etas[i]
        weather = weather_results[i]

        if weather is None:

            weather = {
                'wind_mph': None,
                'rain_in_hr': None,
                'snow_in_hr': None
            }

            risk = 'Unavailable'

        else:

            risk = classify_weather(
                weather,
                load_lb
            )

        checkpoints.append({
            'latitude': point[0],
            'longitude': point[1],
            'distance_miles': distance,
            'eta': eta.isoformat(),
            **weather,
            'risk': risk
        })

    # 7. Calculate route risk statistics
    weights = {
        'Low': 0,
        'Moderate': 1,
        'High': 2,
        'Severe': 3,
        'No Travel': 4
    }

    valid = [
        p for p in checkpoints
        if p['risk'] in weights
    ]

    average_risk = (
        sum(
            weights[p['risk']]
            for p in valid
        ) / len(valid)
        if valid
        else None
    )

    severe_miles = sum(
        min(
            interval,
            max(
                0,
                total_miles - p['distance_miles']
            )
        )
        for p in checkpoints
        if p['risk'] in ('Severe', 'No Travel')
    )

    high_miles = sum(
        min(
            interval,
            max(
                0,
                total_miles - p['distance_miles']
            )
        )
        for p in checkpoints
        if p['risk'] == 'High'
    )

    dominant_risk = (
        max(
            (p['risk'] for p in valid),
            key=lambda r: weights[r]
        )
        if valid
        else 'Unavailable'
    )

    return {
        'id': route['id'],
        'name': route['name'],
        'distance_miles': total_miles,
        'duration_seconds': duration_seconds,

        'duration_text': (
            f"{int(duration_seconds // 3600)}h "
            f"{int((duration_seconds % 3600) // 60)}m"
        ),

        'geometry': geometry,
        'checkpoints': checkpoints,
        'severe_miles': severe_miles,
        'high_miles': high_miles,
        'average_risk': average_risk,
        'dominant_risk': dominant_risk
    }
