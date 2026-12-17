
def rank_routes(routes):
    # A route is unsafe if any checkpoint has No Travel risk.
    for route in routes:
        checkpoints = route.get('checkpoints', [])

        route['is_safe'] = not any(
            checkpoint.get('risk') == 'No Travel'
            for checkpoint in checkpoints
        )

    # Sort safe routes first, then apply the assessment priorities.
    return sorted(
        routes,
        key=lambda route: (
            not route['is_safe'],

            route.get('severe_miles')
            if route.get('severe_miles') is not None
            else float('inf'),

            route.get('high_miles')
            if route.get('high_miles') is not None
            else float('inf'),

            route.get('average_risk')
            if route.get('average_risk') is not None
            else float('inf'),

            route.get('duration_seconds')
            if route.get('duration_seconds') is not None
            else float('inf')
        )
    )
