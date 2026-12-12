import { Modal } from './Modal';

export function ConfirmDialog({
  title,
  detail,
  confirmLabel,
  keepLabel,
  onConfirm,
  onClose,
  busy,
  error,
}: {
  title: string;
  detail: string;
  confirmLabel: string;
  keepLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
  error?: string;
}) {
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <p className="text-sm leading-relaxed text-muted">{detail}</p>
      {error && (
        <p className="feedback mt-4" role="alert">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
          disabled={busy}
          data-dialog-focus
        >
          {keepLabel}
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
