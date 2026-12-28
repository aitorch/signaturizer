/**
 * Request policy for the local HTTP API.
 *
 * The API is for local tools, scripts and agents (curl, CLI, editors). It must
 * never be reachable from a web page: any site the user visits could otherwise
 * ask the browser to fetch `GET /signatures/<id>` (which returns the user's
 * handwritten signature image) or `POST /sign`. Browsers attach an `Origin`
 * header to such requests, so anything carrying one is rejected.
 *
 * The `Host` check defeats DNS rebinding, where a page resolves its own name
 * to 127.0.0.1 and sends no `Origin` because it looks same-origin to the browser.
 */

const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '[::1]'];

function allowedHosts(port) {
  return new Set(LOOPBACK_HOSTS.map((host) => `${host}:${port}`));
}

function allowedOrigins(port) {
  return new Set(LOOPBACK_HOSTS.map((host) => `http://${host}:${port}`));
}

/**
 * @param {http.IncomingHttpHeaders | Record<string, string|string[]|undefined>} headers
 * @param {number} port the port the API is listening on
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function isAllowedApiRequest(headers, port) {
  const host = headers.host;
  if (typeof host === 'string' && host !== '' && !allowedHosts(port).has(host)) {
    return { ok: false, reason: `blocked Host header: ${host}` };
  }

  const origin = headers.origin;
  if (origin !== undefined) {
    if (typeof origin !== 'string' || !allowedOrigins(port).has(origin)) {
      return { ok: false, reason: 'requests from web pages (Origin header) are not allowed' };
    }
  }

  return { ok: true };
}
