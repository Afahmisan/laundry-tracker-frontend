import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import {
  HANDOVER_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_TYPE_LABELS,
  STATUS_LABELS,
  UNIT_LABELS,
} from '../lib/format.js';

let cachedOptions = null;

function toLabelMap(list, fallback) {
  const map = { ...fallback };
  for (const item of list ?? []) {
    if (item?.value && item?.label) map[item.value] = item.label;
  }
  return map;
}

// Loads dropdown choices from GET /options once per session and exposes lookup helpers.
export function useOptions() {
  const [options, setOptions] = useState(cachedOptions);
  const [loading, setLoading] = useState(!cachedOptions);
  const [error, setError] = useState(null);

  const load = useCallback(async ({ force = false } = {}) => {
    if (cachedOptions && !force) {
      setOptions(cachedOptions);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api('/options');
      cachedOptions = data;
      setOptions(data);
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const labels = {
    orderStatus: toLabelMap(options?.orderStatuses, STATUS_LABELS),
    paymentStatus: toLabelMap(options?.paymentStatuses, PAYMENT_STATUS_LABELS),
    paymentType: toLabelMap(options?.paymentTypes, PAYMENT_TYPE_LABELS),
    handoverMethod: toLabelMap(options?.handoverMethods, HANDOVER_LABELS),
    unit: toLabelMap(options?.units, UNIT_LABELS),
  };

  return { options, labels, loading, error, reload: () => load({ force: true }) };
}
