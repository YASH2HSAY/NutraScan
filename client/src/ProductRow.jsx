import { Link } from 'react-router-dom';
import { formatRating } from './score';

// One product in a list: tap it to open the full result
export default function ProductRow({ item }) {
  return (
    <Link to={`/product/${item.barcode}`} className="card row link-row">
      {item.imageUrl && <img className="thumb" src={item.imageUrl} alt="" />}
      <div className="grow">
        <strong>{item.name}</strong>
        <div className="muted small">{item.brand}</div>
        {item.safetyLevel && item.safetyLevel !== 'ok' && (
          <div className="fineprint">
            {item.safetyLevel === 'avoid' ? 'Avoid for you' : 'Check the label'}
          </div>
        )}
      </div>
      <div className={`pill band-${(item.band || 'unknown').toLowerCase()}`}>
        {formatRating(item.score)}
      </div>
    </Link>
  );
}