import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import ResultCard from '../ResultCard';

export default function Product() {
  const { barcode } = useParams();                   // the ":barcode" part of the address
  const { token } = useAuth();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setResult(null);
    setError('');
    api(`/api/product/${barcode}`, { token })
      .then((d) => { if (!ignore) setResult(d); })
      .catch((err) => {
        if (!ignore) setError(err.status === 404 ? 'We could not find that product.' : err.message);
      });
    return () => { ignore = true; };
  }, [barcode, token]);

  return (
    <div>
      <Link to="/" className="back">Back</Link>
      {!result && !error && <p className="muted">Loading...</p>}
      {error && <p className="error">{error}</p>}
      {result && <ResultCard result={result} />}
    </div>
  );
}