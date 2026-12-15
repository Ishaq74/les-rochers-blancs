import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));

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
    throttle: async () => ({ allowed: true, retryAfterMs: 0 }),
    clientIp: () => '127.0.0.1',
  },
  scopeForPath: () => undefined,
}));

import { onRequest } from '@/middleware';

const adminUser = { id: 'u1', role: 'admin', name: 'Admin' };
const session = { id: 's1', userId: 'u1' };

function contextFor(path: string, cookie?: string) {
  const url = new URL(path, 'http://localhost:4321');
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  const request = new Request(url, { headers });
  const locals: Record<string, unknown> = {};
  const next = vi.fn(async () => new Response('<html>public</html>', {
    status: 200,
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

async function run(path: string, cookie?: string) {
  const context = contextFor(path, cookie);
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

  it('returns 403 for a signed-in non-admin', async () => {
    getSession.mockResolvedValueOnce({ user: { ...adminUser, role: 'user' }, session });
    const { response } = await run('/admin/hotel', 'better-auth.session_token=abc.def');

    expect(getSession).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(403);
  });
});
