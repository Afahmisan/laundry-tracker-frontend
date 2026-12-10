import FieldError from './FieldError.jsx';
import { IconMinus, IconPlus } from './Icons.jsx';
import Rupiah from './Rupiah.jsx';
import { formatRupiah, UNIT_LABELS } from '../lib/format.js';

function partitionServices(services) {
  const regular = [];
  const carpet = [];
  for (const service of services) {
    if (/karpet/i.test(service.name)) carpet.push(service);
    else regular.push(service);
  }
  return { regular, carpet };
}

function parseQty(raw) {
  const normalized = String(raw ?? '').replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : 0;
}

export default function OrderItemsEditor({ items, services, onChange, error, idPrefix = 'item' }) {
  const serviceMap = new Map(services.map((s) => [String(s.id), s]));
  const { regular, carpet } = partitionServices(services);
  const selectedIds = new Set(items.map((row) => String(row.serviceId)).filter(Boolean));

  function updateRow(index, patch) {
    const next = items.map((row, i) => (i === index ? { ...row, ...patch } : row));
    onChange(next);
  }

  function stepQuantity(index, delta) {
    const row = items[index];
    const svc = serviceMap.get(String(row.serviceId));
    const step = svc?.unit === 'PCS' ? 1 : 0.5;
    const current = parseQty(row.quantity);
    const nextVal = Math.max(step, Math.round((current + delta * step) * 100) / 100);
    updateRow(index, { quantity: String(nextVal) });
  }

  function addRow() {
    const firstUnused = services.find((s) => !selectedIds.has(String(s.id)));
    onChange([
      ...items,
      {
        serviceId: firstUnused ? String(firstUnused.id) : '',
        quantity: firstUnused?.unit === 'PCS' ? '1' : '1',
      },
    ]);
  }

  function removeRow(index) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-4">
      <FieldError id={`${idPrefix}-list-error`} error={error} name="items" />

      {items.map((row, index) => {
        const svc = serviceMap.get(String(row.serviceId));
        const qtyNum = parseQty(row.quantity);
        const estimatedSubtotal = svc && qtyNum > 0 ? Math.round(svc.price * qtyNum) : 0;
        const unitText = svc ? (UNIT_LABELS[svc.unit] ?? svc.unit.toLowerCase()) : '';
        const svcErrKey = `items.${index}.serviceId`;
        const qtyErrKey = `items.${index}.quantity`;
        const hasSvcErr = Boolean(error?.fields?.[svcErrKey]);
        const hasQtyErr = Boolean(error?.fields?.[qtyErrKey]);

        return (
          <div key={index} className="space-y-3 rounded-input border border-rule-2 bg-paper-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display font-semibold text-ink">Item {index + 1}</p>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRow(index)}
                  className="key key-danger key-quiet"
                >
                  Hapus item
                </button>
              )}
            </div>

            <div>
              <label htmlFor={`${idPrefix}-${index}-service`} className="field-label">
                Layanan (wajib)
              </label>
              <select
                id={`${idPrefix}-${index}-service`}
                name={`items[${index}].serviceId`}
                className="field"
                value={row.serviceId}
                onChange={(e) => updateRow(index, { serviceId: e.target.value })}
                aria-invalid={hasSvcErr}
                aria-describedby={`${idPrefix}-${index}-service-error`}
              >
                <option value="">Pilih layanan</option>
                {regular.length > 0 && (
                  <optgroup label="Layanan umum">
                    {regular.map((service) => {
                      const usedElsewhere = selectedIds.has(String(service.id)) && String(row.serviceId) !== String(service.id);
                      return (
                        <option key={service.id} value={service.id} disabled={usedElsewhere}>
                          {service.name} ({formatRupiah(service.price)}/{UNIT_LABELS[service.unit] ?? service.unit})
                          {usedElsewhere ? ' - sudah dipilih' : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                )}
                {carpet.length > 0 && (
                  <optgroup label="Karpet">
                    {carpet.map((service) => {
                      const usedElsewhere = selectedIds.has(String(service.id)) && String(row.serviceId) !== String(service.id);
                      return (
                        <option key={service.id} value={service.id} disabled={usedElsewhere}>
                          {service.name} ({formatRupiah(service.price)}/{UNIT_LABELS[service.unit] ?? service.unit})
                          {usedElsewhere ? ' - sudah dipilih' : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                )}
              </select>
              <FieldError id={`${idPrefix}-${index}-service-error`} error={error} name={svcErrKey} />
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label htmlFor={`${idPrefix}-${index}-qty`} className="field-label">
                  {svc?.unit === 'PCS' ? 'Jumlah (pcs)' : 'Berat / jumlah'}
                </label>
                <div className="flex items-stretch gap-2">
                  <button
                    type="button"
                    aria-label={`Kurangi jumlah item ${index + 1}`}
                    onClick={() => stepQuantity(index, -1)}
                    className="key w-13 shrink-0 px-0"
                  >
                    <IconMinus size={20} />
                  </button>
                  <input
                    id={`${idPrefix}-${index}-qty`}
                    name={`items[${index}].quantity`}
                    type="text"
                    inputMode="decimal"
                    className="field num text-center"
                    value={row.quantity}
                    onChange={(e) => updateRow(index, { quantity: e.target.value.replace(/[^\d.,]/g, '') })}
                    placeholder={svc?.unit === 'PCS' ? '1' : '2.5'}
                    aria-invalid={hasQtyErr}
                    aria-describedby={`${idPrefix}-${index}-qty-error`}
                  />
                  <button
                    type="button"
                    aria-label={`Tambah jumlah item ${index + 1}`}
                    onClick={() => stepQuantity(index, 1)}
                    className="key w-13 shrink-0 px-0"
                  >
                    <IconPlus size={20} />
                  </button>
                </div>
                <FieldError id={`${idPrefix}-${index}-qty-error`} error={error} name={qtyErrKey} />
              </div>

              <div className="rounded-input border border-rule bg-key-face px-3.5 py-2.5 sm:min-w-40 sm:text-right">
                <p className="text-sm text-muted">
                  Perkiraan subtotal{unitText ? ` (${unitText})` : ''}
                </p>
                <p className="font-display text-lg font-semibold text-ink">
                  <Rupiah amount={estimatedSubtotal} />
                </p>
              </div>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={addRow}
        disabled={services.length > 0 && items.length >= services.length}
        className="key key-quiet w-full sm:w-auto"
      >
        <IconPlus size={18} />
        <span>Tambah item layanan</span>
      </button>
    </div>
  );
}
