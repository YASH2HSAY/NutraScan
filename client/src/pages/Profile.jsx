import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const CONDITIONS = [
  { id: 'diabetes', label: 'Diabetes' },
  { id: 'hypertension', label: 'High blood pressure' },
  { id: 'heart', label: 'Heart health' },
  { id: 'weightLoss', label: 'Weight loss' },
];

const ALLERGENS = [
  { id: 'en:milk', label: 'Milk' },
  { id: 'en:eggs', label: 'Eggs' },
  { id: 'en:peanuts', label: 'Peanuts' },
  { id: 'en:nuts', label: 'Tree nuts' },
  { id: 'en:soybeans', label: 'Soy' },
  { id: 'en:gluten', label: 'Gluten' },
  { id: 'en:fish', label: 'Fish' },
  { id: 'en:sesame-seeds', label: 'Sesame' },
];

export default function Profile() {
  const { token } = useAuth();
  const [conditions, setConditions] = useState([]);
  const [allergens, setAllergens] = useState([]);
  const [vegetarian, setVegetarian] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Load the saved profile once the page opens (and again if the token changes)
  useEffect(() => {
    api('/api/profile', { token })
      .then((data) => {
        setConditions(data.healthProfile.conditions);
        setAllergens(data.healthProfile.allergens);
        setVegetarian(data.healthProfile.vegetarian);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  // Add the id if it's missing, remove it if present, always as a NEW array
  function toggle(list, setList, id) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function save(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api('/api/profile', { method: 'PUT', token, body: { conditions, allergens, vegetarian } });
      setMessage('Saved. Your ratings are now personalised.');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p>Loading...</p>;

    return (
    <form onSubmit={save}>
      <h1>My health</h1>
      <p className="muted">Choose what applies to you. Ratings adjust and allergy alerts switch on.</p>

      <section className="card block">
        <h3>Health conditions</h3>
        <div className="chips">
          {CONDITIONS.map((c) => (
            <button type="button" key={c.id} aria-pressed={conditions.includes(c.id)}
                    className={`chip ${conditions.includes(c.id) ? 'on' : ''}`}
                    onClick={() => toggle(conditions, setConditions, c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card block">
        <h3>Allergies</h3>
        <div className="chips">
          {ALLERGENS.map((a) => (
            <button type="button" key={a.id} aria-pressed={allergens.includes(a.id)}
                    className={`chip ${allergens.includes(a.id) ? 'on' : ''}`}
                    onClick={() => toggle(allergens, setAllergens, a.id)}>
              {a.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card block">
        <h3>Diet</h3>
        <div className="chips">
          <button type="button" aria-pressed={vegetarian}
                  className={`chip ${vegetarian ? 'on' : ''}`}
                  onClick={() => setVegetarian(!vegetarian)}>
            Vegetarian
          </button>
        </div>
      </section>

      <button className="btn">Save profile</button>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
      <p className="fineprint">
        Ratings are an informational guide, not medical advice. Always check the label if you have allergies.
      </p>
    </form>
  );
}