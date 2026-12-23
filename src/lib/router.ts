import { useCallback, useEffect, useState } from 'react';

export interface ParsedRoute {
  raw: string;
  path: string;
  segments: string[];
  query: Record<string, string>;
}

export function parseHashRoute(hash: string): ParsedRoute {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = cleaned.split('?');
  const normalizedPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const path = normalizedPath.length > 1 ? normalizedPath.replace(/\/+$/, '') : '/';
  const segments = path === '/' ? [] : path.slice(1).split('/').map(decodeURIComponent);
  const query: Record<string, string> = {};
  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    params.forEach((value, key) => {
      query[key] = value;
    });
  }
  return { raw: path + (queryPart ? `?${queryPart}` : ''), path, segments, query };
}

export function navigateTo(path: string, replace = false): void {
  const target = path.startsWith('#') ? path : `#${path.startsWith('/') ? path : `/${path}`}`;
  if (replace) {
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function useHashRoute(): {
  route: ParsedRoute;
  navigate: (path: string, replace?: boolean) => void;
} {
  const [route, setRoute] = useState<ParsedRoute>(() => parseHashRoute(window.location.hash));

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((path: string, replace = false) => {
    navigateTo(path, replace);
  }, []);

  return { route, navigate };
}
