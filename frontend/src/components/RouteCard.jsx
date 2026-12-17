export default function RouteCard({ route, selected, onClick, recommended }) {
  const risk = (route.dominant_risk || 'Unavailable').toLowerCase().replace(' ', '-');
  return <button type="button" className={`route-card ${selected ? 'selected' : ''}`} onClick={onClick}>
    <h3>{route.name} {recommended ? '★' : ''}</h3>
    <div className="route-meta">{route.distance_miles?.toFixed(1)} miles · {route.duration_text}</div>
    <span className={`risk-pill risk-${risk}`}>{route.dominant_risk || 'Unavailable'} risk</span>
    <div className="route-stats"><span>Severe <strong>{route.severe_miles?.toFixed(1)} mi</strong></span><span>High <strong>{route.high_miles?.toFixed(1)} mi</strong></span></div>
  </button>;
}
