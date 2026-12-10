import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import ProductRow from '../ProductRow';

export default function Home() {
  const { token, email } = useAuth();
  const navigate = useNavigate();                 // lets us change page from code
  const [text, setText] = useState('');
  const [top, setTop] = useState([]);
  const [picks, setPicks] = useState([]);

  // Load both lists when the page opens (and again if you log in or out)
  useEffect(() => {
    api('/api/browse/top', { token }).then((d) => setTop(d.results)).catch(() => {});
    api('/api/browse/picks', { token }).then((d) => setPicks(d.results)).catch(() => {});
  }, [token]);

  function search(e) {
    e.preventDefault();
    const q = text.trim();
    if (/^\d{8,14}$/.test(q)) navigate(`/product/${q}`);          // looks like a barcode
    else if (q.length >= 2) navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <div>
      <div className="home-head">
        <h1>{email ? `Hi, ${email.split('@')[0]}` : 'Welcome'}</h1>
        <p className="muted">Find out how a food product rates for you.</p>
      </div>

      <form className="searchbar" onSubmit={search}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)}
               placeholder="Search a product or barcode" />
        <button className="btn">Search</button>
      </form>

      <Link to="/scan" className="btn btn-big home-scan">Scan a product</Link>

      {top.length > 0 && (
        <section>
          <h2 className="section-title">Top scanned</h2>
          <div className="stack">{top.map((p) => <ProductRow key={p.barcode} item={p} />)}</div>
        </section>
      )}

      {picks.length > 0 && (
        <section>
          <h2 className="section-title">Healthy picks{token ? ' for you' : ''}</h2>
          <div className="stack">{picks.map((p) => <ProductRow key={p.barcode} item={p} />)}</div>
        </section>
      )}

      {top.length === 0 && picks.length === 0 && (
        <p className="muted">Scan or search a few products and suggestions will appear here.</p>
      )}
    </div>
  );
}