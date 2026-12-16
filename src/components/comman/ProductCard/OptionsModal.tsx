import { useState } from 'react';
import { Modal } from 'react-bootstrap';
import { ShoppingCart } from 'lucide-react';

export interface OptionSource {
  colors?: { name: string; filter?: string; images?: string[] }[];
  variants?: { label: string; options: string[] }[];
}

export const getOptionGroups = ({ colors, variants }: OptionSource) => [
  ...(colors?.length ? [{ label: 'Colour', options: colors.map(color => color.name) }] : []),
  ...(variants ?? []),
].filter(group => group.options.length);

interface Props extends OptionSource {
  title: string;
  image?: string;
  initial?: Record<string, string>;
  onHide: () => void;
  onConfirm: (options: string) => void;
}

// Mount this only while the popup is open, so the selection starts fresh each time
export default function OptionsModal({ title, image, colors, variants, initial = {}, onHide, onConfirm }: Props) {
  const [selected, setSelected] = useState<Record<string, string>>(initial);
  const groups = getOptionGroups({ colors, variants });
  const ready = groups.every(group => selected[group.label]);

  return (
    <Modal show onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h2" className="card-options-title">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {groups.map(group => (
          <div key={group.label} className="card-options-group">
            <p>{group.label}: <strong>{selected[group.label] ?? 'Select'}</strong></p>
            <div className="card-options-list">
              {group.options.map(option => {
                const color = group.label === 'Colour' ? colors?.find(item => item.name === option) : undefined;
                const src = color?.images?.[0] ?? image;
                return (
                  <button key={option} type="button" aria-pressed={selected[group.label] === option}
                    className={color ? 'card-options-item card-options-color' : 'card-options-item'}
                    onClick={() => setSelected(current => ({ ...current, [group.label]: option }))}>
                    {color && src && <img src={src} alt="" style={{ filter: color.filter }} />}
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button type="button" className="product-card-add-btn card-options-submit" disabled={!ready}
          onClick={() => onConfirm(groups.map(group => group.label + ': ' + selected[group.label]).join(', '))}>
          <ShoppingCart size={16} aria-hidden /> Add to Cart
        </button>
      </Modal.Body>
    </Modal>
  );
}
