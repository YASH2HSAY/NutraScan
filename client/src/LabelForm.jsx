import { useState } from 'react';
import { api } from './api';
import { useAuth } from './AuthContext';
import PhotoReader from './PhotoReader';

const FIELDS = [
  { key: 'energyKcal', label: 'Energy (kcal)' },
  { key: 'sugars', label: 'Sugars (g)' },
  { key: 'saturatedFat', label: 'Saturated fat (g)' },
  { key: 'salt', label: 'Salt (g)' },
  { key: 'fiber', label: 'Fibre (g)' },
  { key: 'proteins', label: 'Protein (g)' },
];

// Turn parsed numbers into text for the input boxes (null becomes an empty box)
const toText = (n) =>
  Object.fromEntries(FIELDS.map((f) => [f.key, n && n[f.key] != null ? String(n[f.key]) : '']));

export default function LabelForm({ barcode, onResult }) {
  const { token } = useAuth();
  const [name, setName] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [isBeverage, setIsBeverage] = useState(false);
  const [values, setValues] = useState({});
  const [readInfo, setReadInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Called by the photo reader with everything it found so far
  function fillFromPhoto(parsed) {
    setValues(toText(parsed.nutrition));
    if (parsed.ingredientsText) setIngredients(parsed.ingredientsText);
    setReadInfo(
      parsed.foundCount === 0 && !parsed.ingredientsText
        ? 'We could not read any values from that photo. Try again with better light, or type them.'
        : `We read ${parsed.foundCount} nutrition value(s) from your photo. Check every box against the label.`
    );
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const nutrition = {};
    for (const f of FIELDS) {
      const v = values[f.key];
      nutrition[f.key] = v === undefined || v === '' ? null : Number(v);   // blank stays null
    }
    try {
      onResult(await api('/api/custom-rate', {
        method: 'POST', token,
        body: { barcode, name, ingredientsText: ingredients, isBeverage, nutrition },
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PhotoReader onParsed={fillFromPhoto} />
      {readInfo && <p className="note">{readInfo}</p>}

      <form className="card" onSubmit={submit}>
        <div className="field">
          <label htmlFor="pname">Product name</label>
          <input id="pname" className="input" value={name} maxLength={100}
                 onChange={(e) => setName(e.target.value)} required />
        </div>

        <h3>Nutrition, per 100 {isBeverage ? 'ml' : 'g'}</h3>
        <p className="fineprint">
          Use the <strong>per 100 g</strong> column, not per serving. Leave a box empty if the label
          doesn't show it. If the label shows sodium in mg, salt (g) = sodium (mg) ÷ 400.
        </p>
        <div className="grid2">
          {FIELDS.map((f) => (
            <div className="field" key={f.key}>
              <label htmlFor={f.key}>{f.label}</label>
              <input id={f.key} className="input" type="number" step="any" min="0" inputMode="decimal"
                     value={values[f.key] ?? ''}
                     onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            </div>
          ))}
        </div>

        <label className="check">
          <input type="checkbox" checked={isBeverage} onChange={(e) => setIsBeverage(e.target.checked)} />
          This is a drink
        </label>

        <div className="field">
          <label htmlFor="ingr">Ingredients (optional)</label>
          <textarea id="ingr" className="input" value={ingredients} maxLength={2000}
                    onChange={(e) => setIngredients(e.target.value)} />
        </div>

        <button className="btn" disabled={busy}>{busy ? 'Rating...' : 'Rate this product'}</button>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
}