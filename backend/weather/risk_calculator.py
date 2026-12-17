
def classify_weather(weather, load_lb):
    """
    Calculate overall weather risk based on wind, rain, snow
    and truck load.

    Returns:
        Low, Moderate, High, Severe, No Travel or Unavailable
    """

    # Get weather values
    wind = weather.get('wind_mph')
    rain = weather.get('rain_in_hr')
    snow = weather.get('snow_in_hr')

    # Check for missing weather data
    if wind is None or rain is None or snow is None:
        return 'Unavailable'

    # Convert values to numbers safely
    try:
        wind = float(wind)
        rain = float(rain)
        snow = float(snow)
        load_lb = float(load_lb)
    except (TypeError, ValueError):
        return 'Unavailable'

    # Reject invalid or non-finite values
    import math

    if not all(math.isfinite(value) for value in
               [wind, rain, snow, load_lb]):
        return 'Unavailable'

    if min(wind, rain, snow, load_lb) < 0:
        return 'Unavailable'

    # Risk classification helper
    def category(value, thresholds):
        for limit, name in thresholds:
            if value < limit:
                return name
        return thresholds[-1][1]

    # Wind risk
    wind_risk = category(wind, [
        (25, 'Low'),
        (35, 'Moderate'),
        (45, 'High'),
        (55, 'Severe'),
        (float('inf'), 'No Travel')
    ])

    # Rain risk (inches per hour)
    rain_risk = category(rain, [
        (0.10, 'Low'),
        (0.25, 'Moderate'),
        (0.50, 'High'),
        (1.00, 'Severe'),
        (float('inf'), 'No Travel')
    ])

    # Snow risk (inches per hour)
    snow_risk = category(snow, [
        (0.5, 'Low'),
        (1.0, 'Moderate'),
        (2.0, 'High'),
        (3.0, 'Severe'),
        (float('inf'), 'No Travel')
    ])

    # Risk priority
    risk_order = [
        'Low',
        'Moderate',
        'High',
        'Severe',
        'No Travel'
    ]

    # Select the highest weather risk
    risk = max(
        [wind_risk, rain_risk, snow_risk],
        key=risk_order.index
    )

    # Truck load-based safety rules
    if wind >= 55:
        return 'No Travel'

    if 45 <= wind < 55 and load_lb > 30000:
        return 'No Travel'

    if 35 <= wind < 45 and load_lb > 40000:
        risk = max(
            [risk, 'Severe'],
            key=risk_order.index
        )

    return risk
