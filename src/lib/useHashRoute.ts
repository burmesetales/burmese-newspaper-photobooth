import { useCallback, useEffect, useState } from 'react';

export type Route = 'home' | 'booth' | 'editor' | 'privacy' | 'terms' | 'about';
export type DocRoute = 'privacy' | 'terms' | 'about';

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  return h === 'booth' || h === 'editor' || h === 'privacy' || h === 'terms' || h === 'about' ? h : 'home';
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
    // Update now rather than on the async hashchange, so state set alongside a
    // navigation (e.g. leaving the welcome notice) renders together with it and
    // no intermediate screen — such as the booth, which opens the camera — mounts.
    setRoute(r);
    window.scrollTo({ top: 0 });
  }, []);
  return [route, go] as const;
}
