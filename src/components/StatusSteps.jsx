import { STATUS_LABELS } from '../lib/format.js';
import { IconCheck } from './Icons.jsx';

export default function StatusSteps({ route = [], currentStatus, labels = STATUS_LABELS }) {
  if (!route.length) return null;
  const currentIndex = route.indexOf(currentStatus);

  return (
    <ol aria-label="Tahap pengerjaan cucian" className="grid gap-2 sm:grid-cols-5">
      {route.map((step, index) => {
        // The last step of the route is the handover: once reached, the nota is closed, not in progress.
        const finished = currentIndex === route.length - 1;
        const done = currentIndex > -1 && (index < currentIndex || finished);
        const current = step === currentStatus && !finished;
        const stepLabel = labels[step] ?? STATUS_LABELS[step] ?? step;
        const stateText = current ? 'Tahap sekarang' : done ? 'Selesai' : 'Menunggu';

        return (
          <li
            key={step}
            aria-current={current ? 'step' : undefined}
            className={`flex items-center gap-3 rounded-input border px-3 py-2.5 sm:flex-col sm:items-start sm:gap-1.5 ${
              current
                ? 'border-accent bg-accent-wash text-accent'
                : done
                  ? 'border-success bg-success-wash text-success-ink'
                  : 'border-rule bg-paper-2 text-muted'
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex size-7 shrink-0 items-center justify-center rounded-pill border font-display text-sm font-semibold num ${
                current
                  ? 'border-accent bg-accent text-accent-ink'
                  : done
                    ? 'border-success bg-success-ink text-accent-ink'
                    : 'border-rule-2 bg-key-face text-muted'
              }`}
            >
              {done ? <IconCheck size={15} /> : index + 1}
            </span>
            <div className="min-w-0">
              <p className={`font-display text-md font-semibold leading-tight ${current ? 'text-accent' : done ? 'text-success-ink' : 'text-ink-2'}`}>
                {stepLabel}
              </p>
              <p className={`text-sm ${current ? 'text-accent-deep' : done ? 'text-success-ink' : 'text-muted'}`}>
                {stateText}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
