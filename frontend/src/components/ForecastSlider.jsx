
import { useEffect, useState } from 'react';

export default function ForecastSlider({ value, onChange }) {
  const [draftValue, setDraftValue] = useState(value);

  useEffect(() => {
    setDraftValue(value);
  }, [value]);

  return (
    <div className="forecast-card">
      <div className="forecast-top">
        <h3>48-Hour Weather Forecast</h3>
        <strong>+{draftValue} hours</strong>
      </div>

      <input
        type="range"
        min="0"
        max="48"
        step="1"
        value={draftValue}
        onChange={(e) => setDraftValue(Number(e.target.value))}
        onPointerUp={() => onChange(draftValue)}
        onKeyUp={() => onChange(draftValue)}
      />

      <div className="forecast-labels">
        <span>Departure (0h)</span>
        <span>+24 hours</span>
        <span>+48 hours</span>
      </div>

      <p className="small-note">
        Release the slider to update weather conditions.
      </p>
    </div>
  );
}
