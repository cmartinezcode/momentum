import { useCallback, useEffect, useMemo, useState } from 'react';

export type RouteName =
  | 'hoy'
  | 'tareas'
  | 'habitos'
  | 'metas'
  | 'meta'
  | 'calendario'
  | 'estadisticas'
  | 'bandeja'
  | 'ajustes'
  | 'unknown';

export interface Route {
  name: RouteName;
  id?: string;
  raw: string;
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');
  if (!clean) return { name: 'hoy', raw: 'hoy' };
  const [head, ...rest] = clean.split('/');
  const id = rest.length ? decodeURIComponent(rest.join('/')) : undefined;
  switch (head) {
    case 'hoy':
      return { name: 'hoy', raw: clean };
    case 'tareas':
      return { name: 'tareas', raw: clean };
    case 'habitos':
      return { name: 'habitos', raw: clean };
    case 'metas':
      return id ? { name: 'meta', id, raw: clean } : { name: 'metas', raw: clean };
    case 'calendario':
      return { name: 'calendario', raw: clean };
    case 'estadisticas':
      return { name: 'estadisticas', raw: clean };
    case 'bandeja':
      return { name: 'bandeja', raw: clean };
    case 'ajustes':
      return { name: 'ajustes', raw: clean };
    default:
      return { name: 'unknown', raw: clean };
  }
}

export function useHashRoute(): { route: Route; navigate: (path: string) => void } {
  const [hash, setHash] = useState<string>(() => (typeof window !== 'undefined' ? window.location.hash : ''));

  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const route = useMemo(() => parseHash(hash), [hash]);

  const navigate = useCallback((path: string) => {
    const target = path.startsWith('#') ? path : `#/${path.replace(/^\/+/, '')}`;
    if (window.location.hash === target) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else {
      window.location.hash = target;
    }
  }, []);

  return { route, navigate };
}
