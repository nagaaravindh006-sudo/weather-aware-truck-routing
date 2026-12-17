
from datetime import timedelta

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .serializers import (
    RouteRequestSerializer,
    ForecastRequestSerializer
)

from weather.weather_service import (
    geocode,
    get_route_options,
    enrich_route_with_weather
)

from recommendations.route_ranker import rank_routes


# Health check API
@api_view(['GET'])
def health_view(request):
    return Response({
        'status': 'ok',
        'service': 'weather-aware-truck-routing'
    })


# Generate and analyze routes
@api_view(['POST'])
def routes_view(request):

    # Step 1: Validate user input
    serializer = RouteRequestSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    data = serializer.validated_data

    try:
        # Step 2: Find origin and destination coordinates
        origin = geocode(data['origin'])
        destination = geocode(data['destination'])

        # Step 3: Generate alternative driving routes
        options = get_route_options(origin, destination)

        # Step 4: Analyze weather at route checkpoints
        routes = []

        for idx, route in enumerate(options[:3]):

            analyzed_route = enrich_route_with_weather(
                route,
                data['departure_datetime'],
                data['load_weight_lb'],
                data['checkpoint_interval_miles'],
                idx
            )

            routes.append(analyzed_route)

        # Step 5: Check whether routes are available
        if not routes:
            return Response(
                {
                    'error': (
                        'No route alternatives were returned '
                        'by the routing service.'
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY
            )

        # Step 6: Rank routes
        ranked = rank_routes(routes)

        # Step 7: Find the first safe route
        recommended_index = next(
            (
                index
                for index, route in enumerate(ranked)
                if route.get('is_safe', False)
            ),
            None
        )

        # Step 8: Prepare recommendation message
        if recommended_index is None:
            message = (
                'No safe route available. '
                'All routes contain No Travel checkpoints.'
            )
        else:
            message = (
                f"Recommended: "
                f"{ranked[recommended_index]['name']}"
            )

        return Response({
            'routes': ranked,
            'recommended_route_index': recommended_index,
            'recommendation_message': message,
            'has_safe_route': recommended_index is not None
        })

    except ValueError as exc:
        return Response(
            {'error': str(exc)},
            status=status.HTTP_400_BAD_REQUEST
        )

    except Exception as exc:
        return Response(
            {
                'error': (
                    'External routing/weather service error: '
                    f'{str(exc)}'
                )
            },
            status=status.HTTP_502_BAD_GATEWAY
        )


# Update weather based on forecast slider
@api_view(['POST'])
def forecast_view(request):

    # Step 1: Validate forecast request
    serializer = ForecastRequestSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    data = serializer.validated_data

    try:
        # Step 2: Adjust departure time
        departure = data['departure_datetime'] + timedelta(
            hours=data['forecast_hour']
        )

        updated_routes = []

        # Step 3: Recalculate weather for each route
        for route in data['routes']:

            route_data = {
                'id': route['id'],
                'name': route['name'],
                'distance_meters': (
                    route['distance_miles'] * 1609.344
                ),
                'duration_seconds': route['duration_seconds'],
                'geometry': route['geometry']
            }

            updated_route = enrich_route_with_weather(
                route_data,
                departure,
                data['load_weight_lb'],
                data['checkpoint_interval_miles'],
                0
            )

            updated_routes.append(updated_route)

        # Step 4: Return updated forecast information
        return Response({
            'forecast_hour': data['forecast_hour'],
            'routes': updated_routes
        })

    except ValueError as exc:
        return Response(
            {'error': str(exc)},
            status=status.HTTP_400_BAD_REQUEST
        )

    except Exception as exc:
        return Response(
            {
                'error': (
                    'Forecast service error: '
                    f'{str(exc)}'
                )
            },
            status=status.HTTP_502_BAD_GATEWAY
        )
