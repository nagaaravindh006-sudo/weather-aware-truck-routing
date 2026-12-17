# Weather-Aware Truck Routing

A full-stack web application built using **React and Django** that helps truck drivers identify safer driving routes based on weather conditions, truck load weight and estimated travel time.

The application compares up to three driving routes, analyzes weather conditions at checkpoints and recommends a suitable route based on weather risk.

## Features

- Generate up to three alternative driving routes.
- Display routes on an interactive map.
- Support checkpoint intervals of 10, 25 and 50 miles.
- Retrieve hourly weather forecasts along routes.
- Analyze wind, rain and snowfall conditions.
- Calculate weather risk levels at each checkpoint.
- Apply truck load-based safety rules.
- Recommend a route based on weather risk and travel time.
- Interactive 48-hour forecast slider.
- Display checkpoint weather information and estimated arrival times.
- Validate user inputs and handle API failures.

## Technologies Used

**Frontend**
- React.js
- Vite
- JavaScript
- CSS
- React Leaflet
- Leaflet
- Axios
- Lucide React

**Backend**
- Python
- Django
- Django REST Framework
- Requests

**External APIs**
- OpenStreetMap Nominatim – Location geocoding.
- OSRM – Route generation and alternatives.
- Open-Meteo – Weather forecast data.

## Weather Risk Classification

The application classifies weather conditions into five risk levels.

| Risk level | Description |
|---|---|
| Low | Normal weather conditions |
| Moderate | Weather-related caution |
| High | Increased travel risk |
| Severe | Dangerous travel conditions |
| No Travel | Conditions unsuitable for travel |

Missing weather information is classified as **Unavailable**, not Low.

The application also applies additional truck load-based wind safety rules.

## Project Structure

```text
weather-aware-truck-routing/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── InputForm.jsx
│   │   │   ├── RouteCard.jsx
│   │   │   ├── RouteMap.jsx
│   │   │   ├── WeatherPanel.jsx
│   │   │   └── ForecastSlider.jsx
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   │
│   └── package.json
│
├── backend/
│   ├── config/
│   ├── routing/
│   ├── weather/
│   │   ├── risk_calculator.py
│   │   └── weather_service.py
│   ├── recommendations/
│   ├── manage.py
│   └── requirements.txt
│
└── README.md
```

## Requirements

- Node.js 18 or later.
- Python 3.10 or later.
- Internet connection.
- Visual Studio Code (recommended).

## Installation and Setup

### 1. Clone the repository

```powershell
git clone YOUR_GITHUB_REPOSITORY_URL
cd weather-aware-truck-routing
```

### 2. Backend Setup

Open a terminal:

```powershell
cd backend

python -m venv venv

.\venv\Scripts\Activate.ps1

python -m pip install -r requirements.txt

python manage.py migrate

python manage.py runserver
```

Backend URL:

http://127.0.0.1:8000/

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend

npm install

npm run dev
```

Frontend URL:

http://localhost:5173/

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health/` | Check backend status |
| POST | `/api/routes/` | Generate and analyze routes |
| POST | `/api/forecast/` | Update route weather for a selected forecast hour |

## Application Workflow

1. User enters origin and destination.
2. User selects departure date and time.
3. User enters truck load weight.
4. User selects checkpoint interval.
5. Backend generates available driving routes.
6. Weather information is retrieved for route checkpoints.
7. Risk levels are calculated using weather and load conditions.
8. Routes are evaluated and a recommendation is displayed.
9. User can explore weather conditions using the 48-hour forecast slider.

## Testing

The application has been manually tested for:

- Route generation with different checkpoint intervals.
- Forecast slider updates.
- Rain and snow risk calculations.
- Truck load-based safety rules.
- Missing weather data handling.
- Invalid input validation.
- Future departure dates.
- Backend failure and recovery.

## Limitations and Safety

- Nominatim, OSRM and Open-Meteo public services have usage limitations.
- Weather forecasts depend on external API availability and forecast coverage.
- Weather data may be unavailable for some checkpoints or forecast times.
- The routing service is a general driving router and does not guarantee truck-specific road restrictions.
- The application is a planning aid, not a substitute for official weather warnings, road closures, fleet safety policies or driver judgment.
- The application is currently an educational prototype and requires further validation before real-world fleet use.

## Author

Developed as a Weather-Aware Truck Routing project using React and Django.
