
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  useMap
} from 'react-leaflet';

import { useEffect } from 'react';

const routeColors = [
  '#168674',
  '#3678c8',
  '#d28a25'
];

// Weather risk colors
function riskColor(risk) {
  const colors = {
    Low: '#1b9b68',
    Moderate: '#e0a126',
    High: '#e77a24',
    Severe: '#d94a4a',
    'No Travel': '#8f1d32',
    Unavailable: '#8993a2'
  };

  return colors[risk] || '#8993a2';
}

// Risk priority for assigning a conservative segment color
const riskOrder = {
  Low: 0,
  Moderate: 1,
  High: 2,
  Severe: 3,
  'No Travel': 4,
  Unavailable: -1
};

// Find the nearest geometry point to a checkpoint
function nearestGeometryIndex(geometry, checkpoint) {
  let nearestIndex = 0;
  let shortestDistance = Infinity;

  geometry.forEach((point, index) => {
    const distance =
      Math.pow(point[0] - checkpoint.latitude, 2) +
      Math.pow(point[1] - checkpoint.longitude, 2);

    if (distance < shortestDistance) {
      shortestDistance = distance;
      nearestIndex = index;
    }
  });

  return nearestIndex;
}

// Build colored route sections between checkpoints
function getRiskSegments(route) {
  const geometry = route.geometry || [];
  const checkpoints = route.checkpoints || [];

  if (geometry.length < 2 || checkpoints.length < 2) {
    return [];
  }

  const segments = [];

  for (let i = 0; i < checkpoints.length - 1; i++) {
    const start = checkpoints[i];
    const end = checkpoints[i + 1];

    const startIndex = nearestGeometryIndex(geometry, start);
    const endIndex = nearestGeometryIndex(geometry, end);

    const firstIndex = Math.min(startIndex, endIndex);
    const lastIndex = Math.max(startIndex, endIndex);

    const positions = [
      [start.latitude, start.longitude],
      ...geometry.slice(firstIndex + 1, lastIndex),
      [end.latitude, end.longitude]
    ];

    const startRisk = start.risk;
    const endRisk = end.risk;

    // Use the worse available risk between the two checkpoints.
    const risk =
      startRisk === 'Unavailable' ||
      endRisk === 'Unavailable'
        ? 'Unavailable'
        : (riskOrder[startRisk] >= riskOrder[endRisk]
            ? startRisk
            : endRisk);

    segments.push({
      id: i,
      positions,
      risk
    });
  }

  return segments;
}

// Automatically fit map to available routes
function FitRoutes({ routes }) {
  const map = useMap();

  useEffect(() => {
    const points = routes.flatMap(
      route => route.geometry || []
    );

    if (points.length > 0) {
      map.fitBounds(points, {
        padding: [30, 30]
      });
    }
  }, [routes, map]);

  return null;
}

// Map legend
function MapLegend() {
  const items = [
    { label: 'Low', color: '#1b9b68' },
    { label: 'Moderate', color: '#e0a126' },
    { label: 'High', color: '#e77a24' },
    { label: 'Severe', color: '#d94a4a' },
    { label: 'No Travel', color: '#8f1d32' },
    { label: 'Unavailable', color: '#8993a2' }
  ];

  return (
    <div className="map-legend">
      <strong>Weather Risk</strong>

      {items.map(item => (
        <div key={item.label} className="legend-item">
          <span
            className="legend-dot"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </div>
      ))}
    </div>
  );
}

// Main route map
export default function RouteMap({
  routes = [],
  selectedIndex = 0,
  forecastHour = 0
}) {
  const selected = routes[selectedIndex];

  const center =
    selected?.geometry?.[0] ||
    routes[0]?.geometry?.[0] ||
    [11.0168, 76.9558];

  const startPoint = selected?.geometry?.[0];

  const endPoint =
    selected?.geometry?.[
      selected.geometry.length - 1
    ];

  if (!routes.length) {
    return (
      <div className="map-card">
        <p>No routes available to display.</p>
      </div>
    );
  }

  const riskSegments = selected
    ? getRiskSegments(selected)
    : [];

  return (
    <div className="map-card">

      <MapContainer
        className="route-map"
        center={center}
        zoom={7}
        scrollWheelZoom={true}
      >

        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <FitRoutes routes={routes} />

        {/* Display alternative routes */}
        {routes.map((route, index) => {
          if (index === selectedIndex) return null;

          return (
            <Polyline
              key={route.id}
              positions={route.geometry || []}
              pathOptions={{
                color: routeColors[index % routeColors.length],
                weight: 4,
                opacity: 0.45
              }}
            >
              <Popup>
                <strong>{route.name}</strong>
                <br />
                Distance: {route.distance_miles?.toFixed(1)} miles
                <br />
                Travel time: {route.duration_text}
                <br />
                Overall risk: {route.dominant_risk}
              </Popup>
            </Polyline>
          );
        })}

        {/* Selected route colored by checkpoint risk */}
        {selected && riskSegments.length > 0 ? (
          riskSegments.map(segment => (
            <Polyline
              key={`risk-${segment.id}`}
              positions={segment.positions}
              pathOptions={{
                color: riskColor(segment.risk),
                weight: 7,
                opacity: 1,
                lineCap: 'round',
                lineJoin: 'round'
              }}
            >
              <Popup>
                <strong>Route section {segment.id + 1}</strong>
                <br />
                Weather risk: {segment.risk}
                <br />
                Forecast: +{forecastHour} hours
              </Popup>
            </Polyline>
          ))
        ) : selected ? (
          <Polyline
            positions={selected.geometry || []}
            pathOptions={{
              color: routeColors[selectedIndex % routeColors.length],
              weight: 7,
              opacity: 1
            }}
          />
        ) : null}

        {/* Start marker */}
        {startPoint && (
          <CircleMarker
            center={startPoint}
            radius={9}
            pathOptions={{
              color: '#ffffff',
              weight: 2,
              fillColor: '#168674',
              fillOpacity: 1
            }}
          >
            <Popup>
              <strong>Starting Point</strong>
            </Popup>
          </CircleMarker>
        )}

        {/* Destination marker */}
        {endPoint && (
          <CircleMarker
            center={endPoint}
            radius={9}
            pathOptions={{
              color: '#ffffff',
              weight: 2,
              fillColor: '#d94a4a',
              fillOpacity: 1
            }}
          >
            <Popup>
              <strong>Destination</strong>
            </Popup>
          </CircleMarker>
        )}

        {/* Weather checkpoints */}
        {(selected?.checkpoints || []).map((point, index) => (
          <CircleMarker
            key={index}
            center={[
              point.latitude,
              point.longitude
            ]}
            radius={7}
            pathOptions={{
              color: '#ffffff',
              weight: 2,
              fillColor: riskColor(point.risk),
              fillOpacity: 1
            }}
          >
            <Popup>
              <strong>Checkpoint {index + 1}</strong>
              <br />
              Distance: {point.distance_miles.toFixed(1)} miles
              <br />
              ETA: {new Date(point.eta).toLocaleString()}
              <br />
              Risk: {point.risk}
              <br />
              Wind: {point.wind_mph ?? 'N/A'} mph
              <br />
              Rain: {point.rain_in_hr ?? 'N/A'} in/hr
              <br />
              Snow: {point.snow_in_hr ?? 'N/A'} in/hr
              <br />
              Forecast offset: +{forecastHour} hours
            </Popup>
          </CircleMarker>
        ))}

      </MapContainer>

      <MapLegend />

    </div>
  );
}
