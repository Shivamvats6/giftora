import { useCallback, useEffect, useState } from 'react';
import { errMsg } from '../../lib/api';

/** Tiny data hook: fn must return a promise of data. Re-runs when deps change. */
export function useFetch(fn, deps) {
  const [state, set] = useState({ data: null, loading: true, error: '' });
  const run = useCallback(() => {
    let alive = true;
    set(s => ({ ...s, loading: true, error: '' }));
    fn().then(d => alive && set({ data: d, loading: false, error: '' })).catch(e => alive && set({ data: null, loading: false, error: errMsg(e) }));
    return () => { alive = false; };
  }, deps); // eslint-disable-line
  useEffect(() => run(), [run]);
  return { ...state, reload: run };
}

export function useCooldown() {
  const [left, setLeft] = useState(0);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(t); }, [left]);
  return [left, setLeft];
}

export function usePageTitle(title) {
  useEffect(() => { if (!title) return; const prev = document.title; document.title = title; return () => { document.title = prev; }; }, [title]);
}
