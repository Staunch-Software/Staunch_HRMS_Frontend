// Loads data once (and again on reload). `load` must be stable (wrap it in useCallback).
import { useCallback, useEffect, useState } from "react";

const useLoader = (load, errorText = "Could not load the data.") => {
  const [state, setState] = useState({ data: null, loading: true, error: "" });

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    load()
      .then((data) => alive && setState({ data, loading: false, error: "" }))
      .catch((err) => alive && setState((s) => ({ ...s, loading: false, error: err.message || errorText })));
    return () => {
      alive = false;
    };
  }, [load, errorText]);

  const reload = useCallback(
    () =>
      load()
        .then((data) => setState({ data, loading: false, error: "" }))
        .catch((err) => setState((s) => ({ ...s, loading: false, error: err.message || errorText }))),
    [load, errorText]
  );
  const setData = useCallback((data) => setState((s) => ({ ...s, data })), []);

  return { ...state, reload, setData };
};

export default useLoader;
