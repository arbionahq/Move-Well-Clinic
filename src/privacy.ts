export const privacyKey = 'movewell-privacy';
export const choiceLifetime = 180 * 24 * 60 * 60 * 1000;
export type PrivacyChoice = { analytics: boolean; expires: number };
export function readChoice(raw: string | null, now = Date.now()): PrivacyChoice | null {
  try { const value = JSON.parse(raw || 'null'); return value && typeof value.analytics === 'boolean' && typeof value.expires === 'number' && value.expires > now && value.expires <= now + choiceLifetime ? value : null; } catch { return null; }
}
export function publicPage(path: string) { return path === '/'; }
export function clearAnalyticsCookies() {
  const domains = window.location.hostname.split('.');
  const paths = window.location.pathname.split('/');
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (!/^(_ga(?:_|$)|_gid$|_gat(?:_|$))/.test(name)) continue;
    for (let p = 1; p <= paths.length; p++) {
      const path = paths.slice(0, p).join('/') || '/';
      document.cookie = `${name}=; Max-Age=0; path=${path}`;
      for (let i = 0; i < domains.length; i++) document.cookie = `${name}=; Max-Age=0; path=${path}; domain=.${domains.slice(i).join('.')}`;
    }
  }
}
export function startAnalytics(id: string, accepted: boolean, expires: number, path: string) {
  if (!accepted || expires <= Date.now() || !/^G-[A-Z0-9]+$/.test(id) || !publicPage(path)) return () => {};
  const target = window as unknown as Record<string, unknown>;
  target[`ga-disable-${id}`] = false;
  const queue: unknown[] = [];
  target.dataLayer = queue;
  // eslint-disable-next-line prefer-rest-params -- Google gtag consumes the arguments object.
  function command(...args: unknown[]) { if (args.length && target[`ga-disable-${id}`] !== true && Date.now() < expires && publicPage(window.location.pathname)) queue.push(arguments); }
  target.gtag = command;
  command('js', new Date());
  command('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: window.location.origin + '/', page_referrer: '', page_title: 'MoveWell' });
  command('event', 'page_view', { page_location: window.location.origin + '/', page_referrer: '', page_title: 'MoveWell', send_to: id });
  const script = document.createElement('script');
  script.async = true; script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(script);
  let stopped = false;
  const stop = () => { if (stopped) return; stopped = true; target[`ga-disable-${id}`] = true; queue.length = 0; target.gtag = () => {}; script.remove(); clearAnalyticsCookies(); window.removeEventListener('popstate', route); window.clearTimeout(timer); };
  const route = () => { if (!publicPage(window.location.pathname)) stop(); };
  let timer: number;
  const expiry = () => { if (Date.now() >= expires) stop(); else timer = window.setTimeout(expiry, Math.min(expires - Date.now(), 2147483647)); };
  expiry();
  window.addEventListener('popstate', route);
  return stop;
}
