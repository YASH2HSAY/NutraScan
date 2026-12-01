import { useState } from 'react';
import Scanner from '../Scanner';
import ResultCard from '../ResultCard';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function Scan() {
  const { token } = useAuth();
  const [scanning, setScanning] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // Called by the scanner when it reads a barcode
  async function handleDetect(code) {
    setScanning(false);                    // removes <Scanner>, which stops the camera
    setLoading(true);
    setError('');
    try {
      setResult(await api(`/api/product/${code}`, { token }));
    } catch (err) {
      setError(`${err.message} (barcode ${code})`);
    } finally {
      setLoading(false);
    }
  }

  function scanAgain() {
    setResult(null);
    setError('');
    setScanning(true);
  }

  return (
    <div>
      <h1>Scan a product</h1>
      {scanning && <Scanner onDetect={handleDetect} />}
      {loading && <p className="muted">Checking product...</p>}
      {error && <p className="error">{error}</p>}
      {result && <ResultCard result={result} />}
      {!scanning && !loading && (
        <p><button className="btn" onClick={scanAgain}>Scan another</button></p>
      )}
    </div>
  );
}