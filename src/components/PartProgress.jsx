import { STATUS_LABELS } from '../lib/format.js';
import StatusSteps from './StatusSteps.jsx';

// A mixed nota is split into parts: items that share a route move together, so the ironed
// clothes and the packed shoes each show their own progress. The backend builds the parts.
export default function PartProgress({ parts = [], labels = STATUS_LABELS, renderAction }) {
  return (
    <ol className="space-y-5">
      {parts.map((part, index) => (
        // Public tracking omits the key, so the label (unique per nota) is the fallback.
        <li key={part.key ?? part.label} className={`space-y-3 ${index > 0 ? 'border-t border-rule pt-5' : ''}`}>
          <h3 className="font-display text-md font-semibold text-ink">{part.label}</h3>
          <StatusSteps
            route={part.route}
            currentStatus={part.status}
            labels={labels}
            ariaLabel={`Tahap pengerjaan ${part.label}`}
          />
          {renderAction?.(part)}
        </li>
      ))}
    </ol>
  );
}

// Parts whose "Lanjut" button should show: the nota still allows advancing and the part has a next stage.
export function advanceableParts(order) {
  if (!(order.allowedActions ?? []).includes('ADVANCE')) return [];
  return (order.parts ?? []).filter((part) => part.nextStatus);
}
