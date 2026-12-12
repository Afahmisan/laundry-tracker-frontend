import { PAYMENT_STATUS_LABELS, STATUS_LABELS } from '../lib/format.js';
import { IconAlert, IconBag, IconBox, IconCheck, IconClock, IconIron, IconReceipt, IconTruck, IconWash } from './Icons.jsx';

// Waiting is plain, in progress is tinted navy, ready-to-hand-over is solid navy (it needs a
// person), handed over is green: the job is closed.
const WAITING = 'border-rule-2 bg-paper-2 text-ink-2';
const WORKING = 'border-accent-2 bg-accent-wash text-accent';
const READY = 'border-accent bg-accent text-accent-ink';
const FINISHED = 'border-success bg-success-wash text-success-ink';

const ORDER_STYLES = {
  DITERIMA: { classes: WAITING, Icon: IconReceipt },
  DICUCI: { classes: WORKING, Icon: IconWash },
  DISETRIKA: { classes: WORKING, Icon: IconIron },
  DIKEMAS: { classes: WORKING, Icon: IconBox },
  SELESAI: { classes: READY, Icon: IconCheck },
  DIAMBIL: { classes: FINISHED, Icon: IconBag },
  DIANTAR: { classes: FINISHED, Icon: IconTruck },
};

export function OrderStatusBadge({ status, label }) {
  const config = ORDER_STYLES[status] ?? { classes: 'border-rule-2 bg-paper-2 text-ink-2', Icon: IconClock };
  const Icon = config.Icon;
  const text = label ?? STATUS_LABELS[status] ?? status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-input border px-2.5 py-1 font-display text-sm font-medium ${config.classes}`}
    >
      <Icon size={16} />
      <span>{text}</span>
    </span>
  );
}

export function PaymentStatusBadge({ status, label, overdue = false }) {
  if (overdue) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-input border border-error bg-error-wash px-2.5 py-1 font-display text-sm font-medium text-error">
        <IconAlert size={16} />
        <span>Lewat tempo</span>
      </span>
    );
  }

  const paid = status === 'LUNAS';
  const text = label ?? PAYMENT_STATUS_LABELS[status] ?? status;
  const Icon = paid ? IconCheck : IconClock;
  const classes = paid
    ? 'border-success bg-success-wash text-success-ink'
    : 'border-warn bg-warn-wash text-warn-ink';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-input border px-2.5 py-1 font-display text-sm font-medium ${classes}`}>
      <Icon size={16} />
      <span>{text}</span>
    </span>
  );
}

export default OrderStatusBadge;
