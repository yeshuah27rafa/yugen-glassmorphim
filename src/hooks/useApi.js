// hooks/useApi.js
// Cachea lecturas y conserva el último resultado mientras revalida datos caducados.
import { useCallback, useEffect, useState } from "react";
import { apiGet } from "../api/client.js";

const apiCache = new Map();
const CACHE_MAX_AGE = 30000;
const canCache = path => !path.startsWith("/admin/") && !path.startsWith("/cuenta/");
if (typeof window !== "undefined") window.addEventListener("yugen:catalog-updated", () => apiCache.clear());

function cachedState(path) {
  const cached = apiCache.get(path);
  if (cached === undefined) return { status: "loading", data: null, error: "", httpStatus: 0, stale: false };
  return { status: "ready", data: cached.data, error: "", httpStatus: 200, stale: Date.now() - cached.updatedAt >= CACHE_MAX_AGE };
}

export function useApi(path) {
  const [state, setState] = useState(() => cachedState(path));
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const cached = apiCache.get(path);
    const isFresh = cached !== undefined && Date.now() - cached.updatedAt < CACHE_MAX_AGE;

    if (cached !== undefined) {
      setState({ status: "ready", data: cached.data, error: "", httpStatus: 200, stale: isFresh === false });
    } else {
      setState({ status: "loading", data: null, error: "", httpStatus: 0, stale: false });
    }

    if (isFresh && version === 0) {
      return () => {
        active = false;
        controller.abort();
      };
    }

    apiGet(path, { signal: controller.signal })
      .then((data) => {
        if (canCache(path)) apiCache.set(path, { data, updatedAt: Date.now() });
        if (active) setState({ status: "ready", data, error: "", httpStatus: 200, stale: false });
      })
      .catch((error) => {
        if (error.name === "AbortError" || active === false) return;
        setState({
          status: "error",
          data: cached === undefined ? null : cached.data,
          error: error.message,
          httpStatus: error.status || 0,
          stale: cached !== undefined
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [path, version]);

  const reload = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  return Object.assign({}, state, { reload });
}
