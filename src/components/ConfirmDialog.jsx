import { useEffect, useId, useRef } from 'react';
import ErrorAlert from './ErrorAlert.jsx';

function isOutsideRect(event, el) {
  const rect = el.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
}

export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  danger = false,
  busy = false,
  error = null,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleCancel(e) {
    e.preventDefault();
    if (!busy) onClose?.();
  }

  function handlePointerDown(e) {
    const dialog = dialogRef.current;
    if (!dialog || busy) return;
    pressedOutsideRef.current = isOutsideRect(e, dialog);
  }

  function handlePointerUp(e) {
    const dialog = dialogRef.current;
    if (!dialog || busy || 'closedBy' in HTMLDialogElement.prototype) return;
    if (pressedOutsideRef.current && isOutsideRect(e, dialog)) onClose?.();
    pressedOutsideRef.current = false;
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby={busy ? 'none' : 'any'}
      onCancel={handleCancel}
      onClose={() => {
        if (open && !busy) onClose?.();
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="modal-dialog"
    >
      <div className="space-y-4 p-5">
        <h2 id={titleId} className="text-xl text-ink">
          {title}
        </h2>
        <div className="space-y-3 text-ink-2">{children}</div>
        {error && <ErrorAlert error={error} />}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            autoFocus={danger}
            onClick={() => onClose?.()}
            className="key key-quiet w-full sm:w-auto"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            autoFocus={!danger}
            onClick={() => onConfirm?.()}
            className={`key w-full sm:w-auto ${danger ? 'key-danger' : 'key-primary'}`}
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
