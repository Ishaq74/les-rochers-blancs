import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getSession, throttle, scopeForPath } = vi.hoisted(() => ({
  getSession: vi.fn(),
  throttle: vi.fn(),
  scopeForPath: vi.fn(),
}));

vi.mock('astro:middleware', () => ({ defineMiddleware: (handler: unknown) => handler }));
vi.mock('astro:i18n', () => ({
  middleware: () => async (_context: unknown, next: () => unknown) => next(),
}));
vi.mock('@/auth', () => ({
  auth: { api: { getSession: (options: unknown) => getSession(options) } },
}));
vi.mock('@/core/deployment-config', () => ({
  getDeploymentConfig: () => ({
    publicOrigin: 'http://localhost:4321',
    trustedOrigins: ['http://localhost:4321'],
    ssl: false,
    healthPath: '/api/health',
  }),
}));
vi.mock('@/core/intake-policy', () => ({
  intake: {
    throttle: (...args: unknown[]) => throttle(...args),
    clientIp: () => '127.0.0.1',
  },
  scopeForPath: (path: string) => scopeForPath(path),
}));

import { onRequest } from '@/middleware';

const adminUser = { id: 'u1', role: 'admin', name: 'Admin' };
const session = { id: 's1', userId: 'u1' };

const SECURITY_HEADERS = [
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'strict-transport-security',
];

function expectSecurityHeaders(response: Response) {
  for (const header of SECURITY_HEADERS) {
    expect(response.headers.get(header)).toBeTruthy();
  }
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  expect(response.headers.get('x-frame-options')).toBe('DENY');
  expect(response.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  expect(response.headers.get('strict-transport-security')).toContain('max-age=');
  expect(response.headers.get('content-security-policy')).toContain("default-src 'self'");
}

function contextFor(
  path: string,
  cookie?: string,
  method = 'GET',
  extraHeaders: Record<string, string> = {},
) {
  const url = new URL(path, 'http://localhost:4321');
  const headers: Record<string, string> = { ...extraHeaders };
  if (cookie) headers.cookie = cookie;
  const request = new Request(url, { method, headers });
  const locals: Record<string, unknown> = {};
  const next = vi.fn(async () => new Response('<html>public</html>', {
    status: path === '/admin/login' ? 404 : 200,
    headers: { 'Content-Type': 'text/html' },
  }));
  return {
    request,
    url,
    locals,
    next,
    clientAddress: '127.0.0.1',
    redirect: (target: string) => new Response(null, {
      status: 302,
      headers: { Location: target },
    }),
  };
}

async function run(
  path: string,
  cookie?: string,
  method = 'GET',
  extraHeaders: Record<string, string> = {},
) {
  const context = contextFor(path, cookie, method, extraHeaders);
  const response = await (onRequest as unknown as (
    ctx: typeof context,
    next: typeof context.next,
  ) => Promise<Response>)(context, context.next);
  return { context, response };
}

describe('middleware session lookup', () => {
  beforeEach(() => {
    getSession.mockReset();
    getSession.mockResolvedValue({ user: adminUser, session });
    throttle.mockReset();
    throttle.mockResolvedValue({ allowed: true, retryAfterMs: 0 });
    scopeForPath.mockReset();
    scopeForPath.mockReturnValue(null);
  });

  it('skips the database lookup for an anonymous public request', async () => {
    const { context, response } = await run('/fr/');

    expect(getSession).not.toHaveBeenCalled();
    expect(context.locals.user).toBeNull();
    expect(context.locals.session).toBeNull();
    expect(response.status).toBe(200);
  });

  it('still skips the lookup when unrelated cookies are present', async () => {
    await run('/fr/chambres', 'consent=all; theme=dark');

    expect(getSession).not.toHaveBeenCalled();
  });

  it('resolves the session for a signed public request', async () => {
    const { context } = await run('/fr/', 'better-auth.session_token=abc.def');

    expect(getSession).toHaveBeenCalledTimes(1);
    expect(context.locals.user).toEqual(adminUser);
    expect(context.locals.session).toEqual(session);
  });

  it('resolves the secure cookie spelling used in production', async () => {
    const { context, response } = await run(
      '/admin/hotel',
      '__Secure-better-auth.session_token=abc.def; other=1',
    );

    expect(getSession).toHaveBeenCalledTimes(1);
    expect(context.locals.user).toEqual(adminUser);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('redirects an anonymous admin request without a database lookup', async () => {
    const { context, response } = await run('/admin/hotel');

    expect(getSession).not.toHaveBeenCalled();
    expect(context.locals.user).toBeNull();
    expect(response.status).toBe(302);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('returns 404 for the deleted admin login for anonymous visitors', async () => {
    const { response } = await run('/admin/login');

    expect(response.status).toBe(404);
    expect(response.headers.get('location')).toBeNull();
  });

  it('returns 404 for the deleted admin login for an admin', async () => {
    getSession.mockResolvedValueOnce({ user: adminUser, session });
    const { response } = await run('/admin/login', 'better-auth.session_token=abc.def');

    expect(response.status).toBe(404);
    expect(response.headers.get('location')).toBeNull();
  });

  it('returns 403 for a signed-in non-admin', async () => {
    getSession.mockResolvedValueOnce({ user: { ...adminUser, role: 'user' }, session });
    const { response } = await run('/admin/hotel', 'better-auth.session_token=abc.def');

    expect(getSession).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(403);
  });
});

describe('middleware security headers on every response path', () => {
  it('sets them on the anonymous admin redirect', async () => {
    const { response } = await run('/admin/hotel');

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/fr/auth/connexion');
    expectSecurityHeaders(response);
  });

  it('sets them on the 403 admin-page response', async () => {
    getSession.mockResolvedValueOnce({ user: { ...adminUser, role: 'user' }, session });
    const { response } = await run('/admin/hotel', 'better-auth.session_token=abc.def');

    expect(response.status).toBe(403);
    expectSecurityHeaders(response);
  });

  it('sets them on the 401 and 403 admin API JSON responses', async () => {
    const unauthenticated = await run('/api/admin/invoices');
    expect(unauthenticated.response.status).toBe(401);
    expectSecurityHeaders(unauthenticated.response);

    getSession.mockResolvedValueOnce({ user: { ...adminUser, role: 'user' }, session });
    const forbidden = await run('/api/admin/invoices', 'better-auth.session_token=abc.def');
    expect(forbidden.response.status).toBe(403);
    expectSecurityHeaders(forbidden.response);
  });

  it('sets them on the 429 throttled JSON response', async () => {
    scopeForPath.mockReturnValue('comment');
    throttle.mockResolvedValueOnce({ allowed: false, retryAfterMs: 2_000 });

    const { response } = await run('/_actions/submitComment', undefined, 'POST');

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('2');
    expectSecurityHeaders(response);
  });

  it('sets them on the CSRF 403 JSON response', async () => {
    const { response } = await run(
      '/api/auth/sign-in/email',
      'better-auth.session_token=abc.def',
      'POST',
      { origin: 'https://evil.test' },
    );

    expect(response.status).toBe(403);
    expectSecurityHeaders(response);
  });

  it('sets them on i18n responses and the final next() response', async () => {
    const i18n = await run('/fr/');
    expect(i18n.response.status).toBe(200);
    expectSecurityHeaders(i18n.response);

    const admin = await run('/admin/hotel', 'better-auth.session_token=abc.def');
    expect(admin.response.status).toBe(200);
    expectSecurityHeaders(admin.response);
  });
});
