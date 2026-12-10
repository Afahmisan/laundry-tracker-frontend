import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

// Ambil data dari API: { data, loading, error, reload }.
// `query` dibandingkan lewat JSON supaya objek baru dengan isi sama tidak memicu fetch ulang.
export function useFetch(path, query) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const queryKey = JSON.stringify(query ?? {});

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        setData(await api(path, { query: JSON.parse(queryKey) }));
        setError(null);
      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    },
    [path, queryKey],
  );

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
