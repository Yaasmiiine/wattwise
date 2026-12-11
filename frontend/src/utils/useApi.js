import { useCallback, useEffect, useRef, useState } from 'react';

/** Charge des données depuis l'API avec gestion du chargement, des erreurs et du rechargement. */
export function useApi(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const reqId = useRef(0);

  const load = useCallback(
    (silent = false) => {
      const id = ++reqId.current;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      return fetcher()
        .then((data) => {
          if (id === reqId.current) setState({ data, error: null, loading: false });
          return data;
        })
        .catch((error) => {
          if (id === reqId.current) setState((s) => ({ data: silent ? s.data : null, error, loading: false }));
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  );

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load, setData: (data) => setState((s) => ({ ...s, data })) };
}
