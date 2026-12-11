import { useCallback, useEffect, useState } from 'react';
import { api } from './api.ts';

/** Loads a GET endpoint and lets the page reload it after a change. */
export function useLoad<T>(path: string, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setData(await api<T>(path));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => void reload(), [reload]);
  return { data, loading, error, reload };
}
