import { useRef, useState } from 'react';
import { createWorker } from 'tesseract.js';
import { api } from './api';

// Shrink large phone photos (faster to read) and boost contrast a little
async function prepare(file, maxSide = 1600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.filter = 'grayscale(1) contrast(1.3)';        // ignored on browsers that do not support it
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export default function PhotoReader({ onParsed }) {
  const texts = useRef([]);                         // text of every photo so far
  const [photos, setPhotos] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(e) {
    const file = e.target.files[0];
    e.target.value = '';                            // lets the same file be chosen again
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      setStatus('Preparing photo...');
      const image = await prepare(file);

      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') setStatus(`Reading label... ${Math.round(m.progress * 100)}%`);
          else if (m.status.includes('loading')) setStatus('Loading reader (first time only)...');
        },
      });
      const { data } = await worker.recognize(image);
      await worker.terminate();

      texts.current.push(data.text);
      setPhotos(texts.current.length);
      setStatus('Finding the values...');
      const parsed = await api('/api/parse-label', {
        method: 'POST',
        body: { text: texts.current.join('\n').slice(0, 5000) },
      });
      onParsed(parsed);
    } catch (err) {
      setError('Could not read that photo. Check your internet connection and try again, or type the values.');
      console.error(err);
    } finally {
      setStatus('');
      setBusy(false);
    }
  }

  return (
    <div className="card block">
      <h3>Read it from a photo</h3>
      <p className="fineprint">
        The photo stays on your device and is read in your browser. For best results: good light,
        hold the pack flat, and fill the frame with the nutrition table or the ingredients.
      </p>
      <label className="btn btn-ghost">
        {busy ? status : photos > 0 ? 'Add another photo' : 'Take or choose a photo'}
        <input type="file" accept="image/*" capture="environment" hidden
               disabled={busy} onChange={handleFile} />
      </label>
      {error && <p className="error">{error}</p>}
    </div>
  );
}