import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

// Only look for grocery barcodes
const HINTS = new Map();
HINTS.set(DecodeHintType.POSSIBLE_FORMATS, [
  BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
]);

export default function Scanner({ onDetect }) {
  const boxRef = useRef(null);         // the container the video is placed in
  const found = useRef(false);         // so we report a barcode only once
  const [error, setError] = useState('');

  useEffect(() => {
    // Each run creates its OWN video element, so a cleanup can never blank another run
    const video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.muted = true;
    video.autoplay = true;
    boxRef.current.prepend(video);

    let controls;
    let cancelled = false;
    const reader = new BrowserMultiFormatReader(HINTS);

    reader
      .decodeFromConstraints(
        { video: { facingMode: 'environment' } },
        video,
        (result) => {
          if (result && !found.current) {
            found.current = true;
            onDetect(result.getText());
          }
        }
      )
      .then((c) => (cancelled ? c.stop() : (controls = c)))
      .catch((err) => {
        setError(
          err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access in your browser settings, or type the barcode instead.'
            : 'Could not start the camera. Type the barcode instead.'
        );
      });

    // Cleanup: stop the camera and remove this run's video element
    return () => {
      cancelled = true;
      if (controls) controls.stop();
      video.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <p className="note">{error}</p>;

  return (
    <div className="scanner" ref={boxRef}>
      <div className="scanner-frame" />
      <p className="scanner-hint">Point the camera at the barcode</p>
    </div>
  );
}