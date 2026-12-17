
import { useState } from 'react';
import { Search } from 'lucide-react';

export default function InputForm({ onSubmit, loading }) {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');

  const [departure, setDeparture] = useState(() => {
    const d = new Date(
      Date.now() - new Date().getTimezoneOffset() * 60000
    );
    return d.toISOString().slice(0, 16);
  });

  const [loadWeight, setLoadWeight] = useState('20000');
  const [interval, setInterval] = useState('25');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    setError('');

    // Check whether origin and destination are identical
    if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError('Origin and destination cannot be the same.');
      return;
    }

    // Check truck load
    if (
      loadWeight === '' ||
      Number(loadWeight) < 0 ||
      Number(loadWeight) > 100000
    ) {
      setError('Truck load must be between 0 and 100000 lb.');
      return;
    }

    onSubmit({
      origin: origin.trim(),
      destination: destination.trim(),
      departure_datetime: new Date(departure).toISOString(),
      load_weight_lb: Number(loadWeight),
      checkpoint_interval_miles: Number(interval)
    });
  }

  return (
    <form className="input-card" onSubmit={submit}>
      <h2>Journey details</h2>

      <div className="form-grid">
        <div className="field">
          <label>Origin</label>
          <input
            required
            value={origin}
            onChange={e => setOrigin(e.target.value)}
            placeholder="e.g. Coimbatore, India"
          />
        </div>

        <div className="field">
          <label>Destination</label>
          <input
            required
            value={destination}
            onChange={e => setDestination(e.target.value)}
            placeholder="e.g. Bengaluru, India"
          />
        </div>

        <div className="field">
          <label>Departure date & time</label>
          <input
            required
            type="datetime-local"
            value={departure}
            onChange={e => setDeparture(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Truck load (lb)</label>
          <input
            required
            type="number"
            min="0"
            max="100000"
            value={loadWeight}
            onChange={e => setLoadWeight(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Checkpoint interval</label>
          <select
            value={interval}
            onChange={e => setInterval(e.target.value)}
          >
            <option value="10">Every 10 miles</option>
            <option value="25">Every 25 miles</option>
            <option value="50">Every 50 miles</option>
          </select>
        </div>
      </div>

      {error && (
        <p style={{ color: 'red', marginTop: '12px' }}>
          {error}
        </p>
      )}

      <button className="primary-btn" disabled={loading}>
        <Search size={17} />
        {loading ? 'Analyzing routes…' : 'Find safest routes'}
      </button>
    </form>
  );
}
