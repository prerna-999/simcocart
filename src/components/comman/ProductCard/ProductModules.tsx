import { useEffect, useState } from 'react';
import { Modal, Table } from 'react-bootstrap';
import { Lock, PackageCheck, RotateCcw, ShieldCheck, Trophy, Truck } from 'lucide-react';
import { DEFAULT_MODULES, type ProductModule } from '@/lib/productModules';

export const MODULE_ICONS = { return: RotateCcw, truck: Truck, trophy: Trophy, package: PackageCheck, lock: Lock, shield: ShieldCheck };

type PopupData = Pick<ProductModule, 'heading' | 'description' | 'rows' | 'note'>;

const SIZE_CHART: PopupData = {
  heading: 'Size Chart', description: 'IN Regular', note: '',
  rows: [['Brand Size', 'Waist (in)', 'Hip (in)', 'Length (in)'], ['S', '27 - 29', '38', '36'], ['M', '29 - 31', '40', '37'],
    ['L', '31 - 32', '42', '38'], ['XL', '32 - 34', '44', '39'], ['2XL', '34 - 36', '46', '40']],
};

function Popup({ data, onClose }: { data: PopupData | null; onClose: () => void }) {
  return (
    <Modal show={!!data} onHide={onClose} centered scrollable>
      <Modal.Header closeButton><Modal.Title as="h5">{data?.heading}</Modal.Title></Modal.Header>
      <Modal.Body>
        {data?.description && <p>{data.description}</p>}
        {!!data?.rows.length && (
          <Table responsive bordered size="sm">
            <thead><tr>{data.rows[0].map((cell, i) => <th key={i}>{cell}</th>)}</tr></thead>
            <tbody>{data.rows.slice(1).map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
          </Table>
        )}
        {data?.note && <p className="mb-0">{data.note}</p>}
      </Modal.Body>
    </Modal>
  );
}

export function SizeChartLink() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="product-size-chart-link" onClick={() => setOpen(true)}>Size Chart</button>
      <Popup data={open ? SIZE_CHART : null} onClose={() => setOpen(false)} />
    </>
  );
}

export default function ProductModules() {
  const [modules, setModules] = useState(DEFAULT_MODULES);
  const [active, setActive] = useState<ProductModule | null>(null);

  useEffect(() => {
    const load = () => fetch('/api/product-modules', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(setModules)
      .catch(() => {});
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  return (
    <div className="product-module-row">
      {modules.map(item => {
        const Icon = MODULE_ICONS[item.icon as keyof typeof MODULE_ICONS] ?? ShieldCheck;
        return (
          <button key={item.id} type="button" className="product-module-item" onClick={() => setActive(item)}>
            {/^(\/|https:)/.test(item.icon)
              ? <img src={item.icon} alt="" className="product-module-image" />
              : <Icon size={22} strokeWidth={1.5} aria-hidden />}
            <span>{item.title}</span>
          </button>
        );
      })}
      <Popup data={active} onClose={() => setActive(null)} />
    </div>
  );
}
