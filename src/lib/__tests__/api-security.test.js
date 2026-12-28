import { describe, it, expect } from 'vitest';
import { isAllowedApiRequest } from '../api-security.js';

describe('isAllowedApiRequest', () => {
  const port = 17398;

  it('allows requests without an Origin header (curl, CLI, agents)', () => {
    expect(isAllowedApiRequest({ host: `127.0.0.1:${port}` }, port)).toEqual({ ok: true });
    expect(isAllowedApiRequest({ host: `localhost:${port}` }, port)).toEqual({ ok: true });
    expect(isAllowedApiRequest({}, port)).toEqual({ ok: true });
  });

  it('rejects requests carrying a foreign Origin header', () => {
    const result = isAllowedApiRequest(
      { host: `127.0.0.1:${port}`, origin: 'https://evil.example' },
      port,
    );
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/web pages/);
  });

  it('rejects null, empty and port-mismatched Origins (sandboxed / opaque origins)', () => {
    expect(isAllowedApiRequest({ host: `127.0.0.1:${port}`, origin: 'null' }, port).ok).toBe(false);
    expect(isAllowedApiRequest({ host: `127.0.0.1:${port}`, origin: '' }, port).ok).toBe(false);
    expect(isAllowedApiRequest({ host: `127.0.0.1:${port}`, origin: `http://127.0.0.1:${port + 1}` }, port).ok).toBe(false);
  });

  it('allows the API own origin (same loopback host and port)', () => {
    expect(isAllowedApiRequest({ host: `127.0.0.1:${port}`, origin: `http://127.0.0.1:${port}` }, port)).toEqual({ ok: true });
    expect(isAllowedApiRequest({ host: `localhost:${port}`, origin: `http://localhost:${port}` }, port)).toEqual({ ok: true });
  });

  it('rejects Host headers that are not loopback (DNS rebinding protection)', () => {
    const result = isAllowedApiRequest({ host: 'attacker.example:17398' }, port);
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/Host/);
  });

  it('rejects a Host header pointing at loopback but a different port', () => {
    expect(isAllowedApiRequest({ host: '127.0.0.1:9999' }, port).ok).toBe(false);
  });

  it('allows an IPv6 loopback Host', () => {
    expect(isAllowedApiRequest({ host: `[::1]:${port}` }, port).ok).toBe(true);
  });
});
