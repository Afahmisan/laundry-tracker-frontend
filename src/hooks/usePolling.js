import { useEffect, useRef } from 'react';

// Panggil fn setiap `ms` milidetik, dan juga saat tab browser kembali aktif (FR-21).
export function usePolling(fn, ms = 30000) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    const tick = () => fnRef.current();
    const id = setInterval(tick, ms);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [ms]);
}
