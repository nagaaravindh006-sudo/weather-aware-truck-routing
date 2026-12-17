export default function WeatherPanel({ route }) {
  if (!route) return null;
  return <div className="info-card"><h3>Checkpoint weather & risk</h3><div className="checkpoint-list">
    {(route.checkpoints || []).map((p,i)=><div className="checkpoint" key={i}><div><strong>{p.distance_miles.toFixed(1)} mi</strong><small>{new Date(p.eta).toLocaleString()}</small><small>Wind {p.wind_mph ?? 'N/A'} mph · Rain {p.rain_in_hr ?? 'N/A'} in/hr · Snow {p.snow_in_hr ?? 'N/A'} in/hr</small></div><span className={`risk-pill risk-${(p.risk || 'unavailable').toLowerCase().replace(' ','-')}`}>{p.risk}</span></div>)}
  </div></div>;
}
