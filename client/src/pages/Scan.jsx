import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Scanner from '../Scanner';
import LabelForm from '../LabelForm';
import ResultCard from '../ResultCard';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function Scan() {
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();   // reads the part of the URL after "?"
  const [mode, setMode] = useState('home');        // 'home', 'camera' or 'type'
  const [typed, setTyped] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [missing, setMissing] = useState(null);    // a barcode we could not find
  const [error, setError] = useState('');

  const showInput = !loading && !result && !missing;

  // The round bottom-bar button links to /?scan=1: open the camera, then tidy the URL
  useEffect(() => {
    if (params.get('scan')) {
      reset();
      setMode('camera');
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // Both the camera and the typed box end up here
  async function lookup(code) {
    setLoading(true);
    setError('');
    setMissing(null);
    setResult(null);
    try {
      setResult(await api(`/api/product/${code}`, { token }));
    } catch (err) {
      if (err.status === 404) setMissing(code);    // not found: offer the label form
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setResult(null);
    setMissing(null);
    setError('');
    setTyped('');
    setMode('home');
  }

  function submitTyped(e) {
    e.preventDefault();
    if (typed.trim()) lookup(typed.trim());
  }

  return (
    <div>
      {showInput && mode === 'home' && (
        <div className="hero">
          <h1>Check a product</h1>
          <p className="muted">Scan a barcode to see how it rates for you.</p>
          <button className="btn btn-big" onClick={() => setMode('camera')}>Scan a product</button>
          <button className="linkbtn" onClick={() => setMode('type')}>Or type the barcode</button>
        </div>
      )}

      {showInput && mode === 'camera' && (
        <>
          <h1>Scan a product</h1>
          <Scanner onDetect={lookup} />
          <div className="actions">
            <button className="linkbtn" onClick={() => setMode('type')}>Type the barcode instead</button>
            <button className="linkbtn muted" onClick={() => setMode('home')}>Cancel</button>
          </div>
        </>
      )}

      {showInput && mode === 'type' && (
        <>
          <h1>Type the barcode</h1>
          <form className="search" onSubmit={submitTyped}>
            <input className="input" inputMode="numeric" value={typed} autoFocus
                   onChange={(e) => setTyped(e.target.value)} placeholder="Barcode number" />
            <button className="btn">Check</button>
          </form>
          <div className="actions">
            <button className="linkbtn" onClick={() => setMode('camera')}>Use the camera instead</button>
            <button className="linkbtn muted" onClick={() => setMode('home')}>Back</button>
          </div>
        </>
      )}

      {loading && <p className="muted">Checking product...</p>}
      {error && <p className="error">{error}</p>}

      {missing && !result && (
        <>
          <p className="note">
            We could not find barcode {missing}. Enter what is printed on the label and we will rate it.
          </p>
          <LabelForm barcode={missing} onResult={setResult} />
        </>
      )}

      {result && <ResultCard result={result} />}

      {(result || missing || error) && (
        <p><button className="btn btn-ghost" onClick={reset}>Check another product</button></p>
      )}
    </div>
  );
}