import { useCallback, useEffect, useState } from 'react';

export type Route = 'home' | 'booth' | 'editor';

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  return h === 'booth' || h === 'editor' ? h : 'home';
}

/** Tiny hash router so the browser/Android back button moves between screens. */
export function useHashRoute() {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r: Route) => {
    const next = r === 'home' ? '#/' : `#/${r}`;
    if (window.location.hash !== next) window.location.hash = next;
    window.scrollTo({ top: 0 });
  }, []);
  return [route, go] as const;
}
