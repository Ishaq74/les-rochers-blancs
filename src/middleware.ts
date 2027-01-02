import { defineMiddleware } from 'astro:middleware';
import { middleware } from 'astro:i18n';
import { auth } from '@/auth';
import { cacheControlFor, cacheDecisionFor } from '@/core/freshness';
import { getDeploymentConfig } from '@/core/deployment-config';
import { intake, scopeForPath } from '@/core/intake-policy';
import { authPath } from '@/core/auth-routes';

/**
 * better-auth defaults: `better-auth.session_token` (prefix `better-auth`,
 * `advanced.cookiePrefix` is not overridden in src/auth/index.ts). HTTPS
 * deployments use the `__Secure-` prefix; getSessionCookie also accepts the
 * legacy `-` separator, so both spellings are checked.
 */
const SESSION_COOKIE_NAMES = new Set([
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
  'better-auth-session_token',
  '__Secure-better-auth-session_token',
  'better-auth.session_data',
  '__Secure-better-auth.session_data',
  'better-auth-session_data',
  '__Secure-better-auth-session_data',
]);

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

export function hasBetterAuthSessionCookie(request: Request): boolean {
  const header = request.headers.get('cookie');
  if (!header) return false;
  return header.split(';').some((part) => {
    const name = part.split('=')[0]?.trim() ?? '';
    return SESSION_COOKIE_NAMES.has(name);
  });
}

function applyCacheHeaders(
  response: Response,
  pathname: string,
  options: { isPrivate: boolean } = { isPrivate: false },
): Response {
  const decision = cacheDecisionFor(pathname, {
    isDev: import.meta.env.DEV,
    isPrivate: options.isPrivate,
    status: response.status,
  });
  response.headers.set('Cache-Control', cacheControlFor(decision));
  if (decision !== 'immutable') response.headers.set('Vary', 'Cookie');
  return response;
}

function privateResponse(response: Response): Response {
  return applyCacheHeaders(response, '', { isPrivate: true });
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
  // Tous les chemins de sortie (redirects, JSON 401/403/429, réponses i18n et
  // next()) passent par ce point unique : les en-têtes de sécurité sont ainsi
  // appliqués une seule fois, y compris sur les retours anticipés.
  const respond = async (): Promise<Response> => {
    const { request, locals, url, redirect } = context;

    const isAdminPage = url.pathname.startsWith('/admin') && url.pathname !== '/admin/login';
    const isAdminApi = url.pathname.startsWith('/api/admin');
    const isAccountApi = url.pathname.startsWith('/api/account');
    const isAuthApi = url.pathname.startsWith('/api/auth');
    const isAction = url.pathname.startsWith('/_actions');
    const isPublicPage = url.pathname === '/' || /^\/(fr|en|ar|zh)(\/|$)/.test(url.pathname);

    // One policy for every public write target
    const scope = scopeForPath(url.pathname);
    if (scope && request.method === 'POST') {
      // Astro supplies the socket/adapter address. Forwarding headers are
      // only read for an explicitly trusted proxy or a sanitised managed
      // platform address (Render CF-Connecting-IP), never automatically.
      let clientAddress: string | undefined;
      try {
        clientAddress = context.clientAddress;
      } catch {
        clientAddress = undefined;
      }
      const result = await intake.throttle(scope, intake.clientIp(clientAddress, request.headers));
      if (!result.allowed) {
        return privateResponse(new Response(
          JSON.stringify({ error: 'Too many requests. Please try again later.' }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'Retry-After': String(Math.ceil(result.retryAfterMs / 1000)),
            },
          },
        ));
      }
    }

    // Session is resolved on every SSR route that can be authenticated: public
    // auth pages, the account area and its document API need it too, not just
    // the admin back office. Anonymous visitors carry no better-auth session
    // cookie, so skip the database lookup for them entirely.
    if (
      (isAdminPage || isAdminApi || isAccountApi || isAuthApi || isAction || isPublicPage)
      && hasBetterAuthSessionCookie(request)
    ) {
      const sessionResult = await auth.api.getSession({
        headers: request.headers,
      });

      locals.user = sessionResult?.user ?? null;
      locals.session = sessionResult?.session ?? null;
    } else {
      locals.user = null;
      locals.session = null;
    }

    // Protect admin pages — redirect to the public sign-in page
    if (isAdminPage) {
      if (!locals.user) {
        return privateResponse(redirect(authPath('fr', 'signIn')));
      }
      if (locals.user.role !== 'admin') {
        return privateResponse(new Response('Forbidden', { status: 403 }));
      }
    }

    // Protect admin API routes — return 401/403
    if (isAdminApi) {
      if (!locals.user) {
        return privateResponse(new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
      if (locals.user.role !== 'admin') {
        return privateResponse(new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
    }

    if (isUnsafeMethod(request.method) && (isAdminApi || isAuthApi || isAction)) {
      const requiresCsrfSignal = hasSessionCookie(request);
      if (requiresCsrfSignal && !isSameOriginRequest(request, url)) {
        return privateResponse(new Response(JSON.stringify({ error: 'Invalid request origin' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
    }

    const isPrivateRoute = isAdminPage
      || isAdminApi
      || isAccountApi
      || isAuthApi
      || isAction
      || url.pathname.startsWith('/admin')
      || url.pathname.startsWith('/api')
      || url.pathname.startsWith('/_actions')
      || Boolean(locals.user);

    // Skip i18n middleware for the direct 505 page, admin, API, and action routes
    if (
      url.pathname === '/505'
      || url.pathname.startsWith('/admin')
      || url.pathname.startsWith('/api')
      || url.pathname.startsWith('/_actions')
    ) {
      return applyCacheHeaders((await next()) as Response, url.pathname, {
        isPrivate: isPrivateRoute,
      });
    }

    // Apply i18n middleware for public routes
    const response = await i18nMiddleware(context, next);
    return applyCacheHeaders(response as Response, url.pathname, {
      isPrivate: isPrivateRoute,
    });
  };

  return setSecurityHeaders(await respond());
});

export const onRequest = authMiddleware;
