import { useId } from 'react';
import { Button, Modal } from 'react-bootstrap';

export default function DeleteReviewModal({ show, onKeep, onDelete }: { show: boolean; onKeep: () => void; onDelete: () => void }) {
  const id = useId();
  return (
    <Modal show={show} onHide={onKeep} centered className="product-detail-modal" aria-labelledby={id}>
      <Modal.Header closeButton><Modal.Title id={id}>Delete your review?</Modal.Title></Modal.Header>
      <Modal.Body>This will remove your rating from the summary. You can write a new review later.</Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onKeep}>Keep review</Button>
        <Button variant="danger" onClick={onDelete}>Delete review</Button>
      </Modal.Footer>
    </Modal>
  );
}
