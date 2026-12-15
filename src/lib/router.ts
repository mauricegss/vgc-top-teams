import { useEffect, useState } from 'react';

export type Route =
  | { page: 'home' }
  | { page: 'event'; slug: string; team?: number };

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const parts = clean.split('/').filter(Boolean);
  if (parts[0] === 'events' && parts[1]) {
    const team = parts[2] ? Number(parts[2]) : undefined;
    return {
      page: 'event',
      slug: decodeURIComponent(parts[1]),
      team: team && Number.isFinite(team) ? team : undefined,
    };
  }
  return { page: 'home' };
}

export function hrefFor(route: Route): string {
  if (route.page === 'home') return '#/';
  const base = `#/events/${encodeURIComponent(route.slug)}`;
  return route.team ? `${base}/${route.team}` : base;
}

export function navigate(route: Route): void {
  const href = hrefFor(route);
  if (window.location.hash === href) return;
  window.location.hash = href;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
