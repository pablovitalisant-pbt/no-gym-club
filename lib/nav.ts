/** Destinos de la barra principal y las rutas anidadas que los activan. */
export const NAV_ACTIVE_PREFIXES: Record<string, string[]> = {
  '/dashboard': [],
  '/program': ['/program', '/exercises'],
  '/progress': ['/progress', '/weekly-report'],
  '/community': ['/community'],
};

export function isNavItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  const prefixes = NAV_ACTIVE_PREFIXES[href];
  return Boolean(prefixes?.some((p) => pathname === p || pathname.startsWith(`${p}/`)));
}

export function formatNavBadge(badge?: number): string | null {
  if (!badge || badge <= 0) return null;
  return badge > 99 ? '99+' : String(badge);
}
