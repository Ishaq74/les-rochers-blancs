import { defineMiddleware } from 'astro:middleware';
import { middleware } from 'astro:i18n';
import { auth } from '@/auth';
import { getDeploymentConfig } from '@/core/deployment-config';
import { intake, scopeForPath } from '@/core/intake-policy';

function isUnsafeMethod(method: string): boolean {
  return !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
}

function isSameOriginRequest(request: Request, currentUrl: URL): boolean {
  const origin = request.headers.get('origin');
  if (origin) {
    return origin === currentUrl.origin;
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).origin === currentUrl.origin;
    } catch {
      return false;
    }
  }

  return false;
}

function hasSessionCookie(request: Request): boolean {
  return Boolean(request.headers.get('cookie'));
}

const deployment = getDeploymentConfig();

const i18nMiddleware = middleware({
  fallbackType: 'rewrite',
  prefixDefaultLocale: true,
  redirectToDefaultLocale: false,
});

function setSecurityHeaders(response: Response): Response {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  response.headers.set(
    'Content-Security-Policy',
    `default-src 'self' ${deployment.publicOrigin}; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; media-src 'self'; connect-src 'self' ${deployment.publicOrigin} ws:; frame-src https://www.youtube-nocookie.com https://www.google.com; frame-ancestors 'none'; base-uri 'self' ${deployment.publicOrigin}; form-action 'self' ${deployment.publicOrigin}`,
  );
  return response;
}

const authMiddleware = defineMiddleware(async (context, next): Promise<Response> => {
  const { request, locals, url, redirect } = context;

  const isAdminPage = url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login');
  const isAdminApi = url.pathname.startsWith('/api/admin');
  const isAccountApi = url.pathname.startsWith('/api/account');
  const isAuthApi = url.pathname.startsWith('/api/auth');
  const isAction = url.pathname.startsWith('/_actions');
  const isPublicPage = url.pathname === '/' || /^\/(fr|en|ar|zh)(\/|$)/.test(url.pathname);

  // One policy for every public write target
  const scope = scopeForPath(url.pathname);
  if (scope && request.method === 'POST') {
    // socket-derived identity from Astro; forwarding headers are only read by
    // the policy when the socket peer is an explicitly trusted proxy.
    let clientAddress: string | undefined;
    try {
      clientAddress = context.clientAddress;
    } catch {
      clientAddress = undefined;
    }
    const result = await intake.throttle(scope, intake.clientIp(clientAddress, request.headers));
    if (!result.allowed) {
      return new Response(JSON.stringify({ error: 'Too many requests. Please try again later.' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(Math.ceil(result.retryAfterMs / 1000)),
        },
      });
    }
  }

  // Session is resolved on every SSR route: public auth pages, the account
  // area and its document API need it too, not just the admin back office.
  if (isAdminPage || isAdminApi || isAccountApi || isAuthApi || isAction || isPublicPage) {
    const sessionResult = await auth.api.getSession({
      headers: request.headers,
    });

    locals.user = sessionResult?.user ?? null;
    locals.session = sessionResult?.session ?? null;
  } else {
    locals.user = null;
    locals.session = null;
  }

  // Protect admin pages — redirect to login
  if (isAdminPage) {
    if (!locals.user) {
      return redirect('/admin/login');
    }
    if (locals.user.role !== 'admin') {
      return new Response('Forbidden', { status: 403 });
    }
  }

  // Protect admin API routes — return 401/403
  if (isAdminApi) {
    if (!locals.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (locals.user.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  if (isUnsafeMethod(request.method) && (isAdminApi || isAuthApi || isAction)) {
    const requiresCsrfSignal = hasSessionCookie(request);
    if (requiresCsrfSignal && !isSameOriginRequest(request, url)) {
      return new Response(JSON.stringify({ error: 'Invalid request origin' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // Skip i18n middleware for admin, API, and action routes
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api') || url.pathname.startsWith('/_actions')) {
    return setSecurityHeaders((await next()) as Response);
  }

  // Apply i18n middleware for public routes
  const response = await i18nMiddleware(context, next);
  return setSecurityHeaders(response as Response);
});

export const onRequest = authMiddleware;
