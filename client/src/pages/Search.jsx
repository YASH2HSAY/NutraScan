import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import ProductRow from '../ProductRow';

export default function Search() {
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();      // the "?q=..." part of the address
  const q = params.get('q') || '';
  const [text, setText] = useState(q);
  const [results, setResults] = useState([]);
  const [partial, setPartial] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (q.trim().length < 2) return;
    let ignore = false;                              // becomes true if a newer search replaces this one
    setLoading(true);
    setError('');
    api(`/api/browse/search?q=${encodeURIComponent(q)}`, { token })
      .then((d) => { if (!ignore) { setResults(d.results); setPartial(d.partial); } })
      .catch((err) => { if (!ignore) setError(err.message); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };                 // cleanup runs when q changes or the page closes
  }, [q, token]);

  function search(e) {
    e.preventDefault();
    if (text.trim().length >= 2) setParams({ q: text.trim() });
  }

  return (
    <div>
      <Link to="/" className="back">Back</Link>
      <form className="searchbar" onSubmit={search}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)}
               placeholder="Search a product" autoFocus />
        <button className="btn">Search</button>
      </form>

      {loading && <p className="muted">Searching...</p>}
      {error && <p className="error">{error}</p>}
      {partial && (
        <p className="note">The product database was slow, so some matches may be missing. Try again in a moment.</p>
      )}
      {!loading && !error && q && results.length === 0 && (
        <p className="muted">No products found for "{q}". Try a shorter name, or scan the barcode.</p>
      )}
      <div className="stack">{results.map((p) => <ProductRow key={p.barcode} item={p} />)}</div>
    </div>
  );
}