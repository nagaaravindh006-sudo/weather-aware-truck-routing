
from rest_framework import serializers


class RouteRequestSerializer(serializers.Serializer):
    origin = serializers.CharField(max_length=200)
    destination = serializers.CharField(max_length=200)
    departure_datetime = serializers.DateTimeField()
    load_weight_lb = serializers.FloatField(
        min_value=0,
        max_value=100000
    )
    checkpoint_interval_miles = serializers.ChoiceField(
        choices=[10, 25, 50],
        default=25
    )


class ForecastRouteSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    distance_miles = serializers.FloatField(min_value=0)
    duration_seconds = serializers.FloatField(min_value=0)
    geometry = serializers.ListField(
        child=serializers.ListField(
            child=serializers.FloatField(),
            min_length=2,
            max_length=2
        ),
        min_length=2
    )


class ForecastRequestSerializer(serializers.Serializer):
    departure_datetime = serializers.DateTimeField()
    load_weight_lb = serializers.FloatField(
        min_value=0,
        max_value=100000
    )
    checkpoint_interval_miles = serializers.ChoiceField(
        choices=[10, 25, 50]
    )
    forecast_hour = serializers.IntegerField(
        min_value=0,
        max_value=48
    )
    routes = ForecastRouteSerializer(many=True)
