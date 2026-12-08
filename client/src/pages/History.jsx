import { formatRating } from '../score';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function History() {
  const { token } = useAuth();
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/history', { token })
      .then((data) => setScans(data.scans))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="error">{error}</p>;

    return (
    <div>
      <h1>History</h1>
      {scans.length === 0 && <p className="muted">No scans yet. Check a product on the home page.</p>}
      <div className="stack">
        {scans.map((s) => (
          <div key={s._id} className="card row">
            {s.imageUrl && <img className="thumb" src={s.imageUrl} alt="" />}
            <div className="grow">
              <strong>{s.name}</strong>
              <div className="muted small">{s.brand}</div>
              <div className="fineprint">
                {new Date(s.createdAt).toLocaleDateString()}
                {s.safetyLevel && s.safetyLevel !== 'ok' && ` · ${s.safetyLevel}`}
              </div>
            </div>
            <div className={`pill band-${(s.band || 'unknown').toLowerCase()}`}>
               {formatRating(s.score)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}