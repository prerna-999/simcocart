import { useRef, useState, type DragEvent } from 'react';

// Drop zone that is also a button. Thumbnails are rendered by PhotoViewer.
type Props = {
  id: string; count: number; busy: boolean; invalid: boolean; describedBy: string; onFiles: (files: File[]) => void;
  className?: string; hintClassName?: string; title?: string; inputLabel?: string;
};

export default function PhotoPicker({ id, count, busy, invalid, describedBy, onFiles, className = 'ret-drop', hintClassName = 'ret-hint',
  title = 'Add photos: drop here or browse', inputLabel = 'Choose return photos' }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const full = count >= 4;
  const drag = (e: DragEvent, active: boolean) => { e.preventDefault(); setOver(active); };
  return (
    <div onDragOver={e => drag(e, true)} onDragLeave={e => drag(e, false)}
      onDrop={e => { drag(e, false); if (!busy && !full) onFiles(Array.from(e.dataTransfer.files)); }}>
      <button type="button" className={over ? className + ' is-over' : className} disabled={busy || full} aria-labelledby={id + '-label ' + id + '-action'}
        aria-describedby={describedBy} data-invalid={invalid || undefined} onClick={() => input.current?.click()}>
        <strong id={id + '-action'}>{busy ? 'Compressing...' : full ? '4 photos added' : title}</strong>
        <span id={id + '-hint'} className={hintClassName}>Up to 4 photos, JPG/PNG/WebP, 5 MB each</span>
      </button>
      <input ref={input} type="file" hidden multiple aria-label={inputLabel} accept="image/jpeg,image/png,image/webp"
        onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ''; if (files.length) onFiles(files); }} />
      <span className="visually-hidden" role="status">{busy ? 'Compressing...' : ''}</span>
    </div>
  );
}
