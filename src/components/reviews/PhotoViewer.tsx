import { useState } from 'react';
import { Modal } from 'react-bootstrap';

// Thumbnails plus a full-size viewer (Previous / Next, Escape closes).
type Props = { photos: string[]; onRemove?: (index: number) => void; label?: string; suffix?: string };

export default function PhotoThumbs({ photos, onRemove, label = 'Return photo', suffix = '' }: Props) {
  const [open, setOpen] = useState<number>();
  const total = photos.length;
  const current = open === undefined ? undefined : photos[open];
  const move = (by: number) => setOpen(n => n === undefined ? n : (n + by + total) % total);
  if (!total) return null;

  return (
    <>
      <ul className="ret-thumbs">
        {photos.map((src, i) => (
          <li key={i}>
            <button type="button" className="ret-thumb" onClick={() => setOpen(i)}>
              <img src={src} alt={`${label} ${i + 1} of ${total}${suffix}`} width={72} height={72} />
            </button>
            {onRemove && <button type="button" className="ret-remove" aria-label={`Remove photo ${i + 1}`} onClick={() => onRemove(i)}>×</button>}
          </li>
        ))}
      </ul>
      <Modal show={current !== undefined} onHide={() => setOpen(undefined)} centered size="lg" className="ret-modal" aria-labelledby="ret-view-title">
        <Modal.Header closeButton><Modal.Title id="ret-view-title">Photo {(open ?? 0) + 1} of {total}</Modal.Title></Modal.Header>
        <Modal.Body className="ret-view">{current && <img src={current} alt={`${label} ${(open ?? 0) + 1} of ${total}${suffix}`} />}</Modal.Body>
        <Modal.Footer>
          <button type="button" className="ret-btn ret-inline" onClick={() => move(-1)} disabled={total < 2}>Previous</button>
          <button type="button" className="ret-btn ret-inline" onClick={() => move(1)} disabled={total < 2}>Next</button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
