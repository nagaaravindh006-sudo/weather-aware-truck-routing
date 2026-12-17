
import { useState } from 'react';

import {
  Truck,
  CloudSun,
  Route,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

import InputForm from './components/InputForm';
import RouteCard from './components/RouteCard';
import RouteMap from './components/RouteMap';
import WeatherPanel from './components/WeatherPanel';
import ForecastSlider from './components/ForecastSlider';

import { getRoutes, getForecast } from './services/api';

import './App.css';

export default function App() {

  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(0);
  const [forecastHour, setForecastHour] = useState(0);

  const [requestData, setRequestData] = useState(null);

  const [loading, setLoading] = useState(false);
  const [forecastLoading, setForecastLoading] = useState(false);

  const [error, setError] = useState('');

  // Generate routes
  async function handleSearch(form) {

    setLoading(true);
    setError('');

    setResult(null);
    setForecastHour(0);
    setRequestData(form);

    try {

      const data = await getRoutes(form);

      setResult(data);

      setSelected(data.recommended_route_index ?? 0);

    } catch (e) {

      setError(
        e.response?.data?.error ||
        e.message ||
        'Unable to calculate routes. Please try again.'
      );

    } finally {

      setLoading(false);

    }
  }

  // Update weather when forecast slider changes
  async function handleForecastChange(hour) {

    if (!result || !requestData) return;

    setForecastHour(hour);
    setForecastLoading(true);
    setError('');

    try {

      const payload = {
        departure_datetime: requestData.departure_datetime,
        load_weight_lb: requestData.load_weight_lb,
        checkpoint_interval_miles:
          requestData.checkpoint_interval_miles,

        forecast_hour: hour,

        routes: result.routes.map(route => ({
          id: route.id,
          name: route.name,
          distance_miles: route.distance_miles,
          duration_seconds: route.duration_seconds,
          geometry: route.geometry
        }))
      };

      const data = await getForecast(payload);

      setResult(previous => ({
        ...previous,
        routes: data.routes
      }));

    } catch (e) {

      setError(
        e.response?.data?.error ||
        e.message ||
        'Unable to update forecast.'
      );

    } finally {

      setForecastLoading(false);

    }
  }

  const route = result?.routes?.[selected];

  return (
    <div className="app-shell">

      {/* Header */}
      <header className="topbar">

        <div className="brand">

          <span className="brand-icon">
            <Truck size={22} />
          </span>

          <div>
            <strong>RouteWeather</strong>
            <small>WEATHER-AWARE TRUCK ROUTING</small>
          </div>

        </div>

        <div className="top-status">
          <span className="live-dot" />
          Route safety planner
        </div>

      </header>

      <main className="main-content">

        {/* Hero section */}
        <section className="hero">

          <div>
            <div className="eyebrow">
              SMART FLEET PLANNING
            </div>

            <h1>Plan a safer journey.</h1>

            <p>
              Compare routes using forecast weather,
              truck load and estimated arrival times.
            </p>
          </div>

          <div className="hero-icon">
            <CloudSun size={42} />
          </div>

        </section>

        {/* Input form */}
        <InputForm
          onSubmit={handleSearch}
          loading={loading}
        />

        {/* Error message */}
        {error && (
          <div className="error-banner">
            <AlertTriangle size={18} />
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="loading-panel">
            Finding routes and checking checkpoint weather…
          </div>
        )}

        {/* Forecast loading */}
        {forecastLoading && (
          <div className="loading-panel">
            Updating weather forecast for all routes…
          </div>
        )}

        {/* Route results */}
        {result && (
          <>

            <section className="section-heading">

              <div>
                <span className="eyebrow">
                  ROUTE ANALYSIS
                </span>

                <h2>Route options</h2>
              </div>

              <span className="recommend-label">
                <ShieldCheck size={16} />

                {result.recommendation_message}
              </span>

            </section>

            {/* Route cards */}
            <div className="route-grid">

              {result.routes.map((r, i) => (

                <RouteCard
                  key={r.id}
                  route={r}
                  selected={selected === i}
                  onClick={() => setSelected(i)}
                  recommended={
                    i === result.recommended_route_index
                  }
                />

              ))}

            </div>

            {/* Map heading */}
            <section className="section-heading map-heading">

              <div>
                <span className="eyebrow">
                  TRIP OVERVIEW
                </span>

                <h2>Route map & checkpoints</h2>
              </div>

              <span className="muted">
                <Route size={15} />

                {route?.distance_miles?.toFixed(1)} miles
              </span>

            </section>

            {/* Route map */}
            <RouteMap
              routes={result.routes}
              selectedIndex={selected}
              forecastHour={forecastHour}
            />

            {/* Weather and summary */}
            <div className="detail-grid">

              <WeatherPanel route={route} />

              <div className="info-card">

                <h3>Selected route summary</h3>

                <div className="summary-row">
                  <span>Estimated travel time</span>
                  <strong>{route?.duration_text}</strong>
                </div>

                <div className="summary-row">
                  <span>Severe miles</span>
                  <strong>
                    {route?.severe_miles?.toFixed(1)} mi
                  </strong>
                </div>

                <div className="summary-row">
                  <span>High-risk miles</span>
                  <strong>
                    {route?.high_miles?.toFixed(1)} mi
                  </strong>
                </div>

                <div className="summary-row">
                  <span>Average risk score</span>
                  <strong>
                    {route?.average_risk?.toFixed(2) ?? 'N/A'}
                  </strong>
                </div>

                <p className="small-note">
                  Recommendation priority: fewest Severe miles,
                  fewest High miles, lowest average risk,
                  then shortest travel time.
                </p>

              </div>

            </div>

            {/* Forecast slider */}
            <ForecastSlider
              value={forecastHour}
              onChange={handleForecastChange}
            />

          </>
        )}

        {/* Empty state */}
        {!result && !loading && (

          <div className="empty-state">

            <div className="empty-icon">
              <Truck size={30} />
            </div>

            <h2>Your route analysis will appear here</h2>

            <p>
              Enter an origin, destination, departure time
              and load weight to compare available routes.
            </p>

          </div>

        )}

        {/* Footer */}
        <footer>
          Weather and routing estimates are informational.
          Always follow official road advisories and fleet
          safety procedures.
        </footer>

      </main>

    </div>
  );
}
