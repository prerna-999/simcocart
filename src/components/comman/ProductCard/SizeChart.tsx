import { useState } from 'react';
import { Modal, Table } from 'react-bootstrap';

// Sample measurements in inches: replace with each seller's real chart.
const CHARTS = {
  clothing: { head: ['Size', 'Chest', 'Waist', 'Hip'], rows: [['XS', 34, 28, 35], ['S', 36, 30, 37], ['M', 38, 32, 39], ['L', 40, 34, 41], ['XL', 42, 36, 43], ['XXL', 44, 38, 45]] },
  footwear: { head: ['UK size', 'Foot length'], rows: [['6', 9.6], ['7', 9.9], ['8', 10.2], ['9', 10.6]] },
  kids: { head: ['Age group', 'Height', 'Chest'], rows: [['2-4 Years', 40, 22], ['5-7 Years', 47, 25], ['8-10 Years', 54, 28]] },
};
export type ChartType = keyof typeof CHARTS;

export default function SizeChart({ type, selected }: { type: ChartType; selected?: string }) {
  const [open, setOpen] = useState(false);
  const [cm, setCm] = useState(false);
  const { head, rows } = CHARTS[type];
  return (
    <>
      <button type="button" className="product-size-chart-link" onClick={() => setOpen(true)}>Size Chart</button>
      <Modal show={open} onHide={() => setOpen(false)} centered scrollable>
        <Modal.Header closeButton><Modal.Title as="h5">Size Chart</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="btn-group btn-group-sm mb-3" role="group" aria-label="Unit">
            {[false, true].map((value) => (
              <button key={String(value)} type="button" aria-pressed={cm === value}
                className={'btn btn-outline-secondary' + (cm === value ? ' active' : '')} onClick={() => setCm(value)}>
                {value ? 'cm' : 'inches'}
              </button>
            ))}
          </div>
          <Table responsive bordered size="sm">
            <thead><tr>{head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead>
            <tbody>
              {rows.map(([size, ...values]) => (
                <tr key={size} className={size === selected ? 'table-primary fw-bold' : undefined} aria-current={size === selected || undefined}>
                  <td>{size}</td>
                  {values.map((value, i) => <td key={i}>{cm ? Math.round(Number(value) * 2.54) : value}</td>)}
                </tr>
              ))}
            </tbody>
          </Table>
          <p className="mb-0">Sample measurements. Fit can differ by brand.</p>
        </Modal.Body>
      </Modal>
    </>
  );
}
