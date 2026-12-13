import type { APIRoute } from 'astro';
import { auth } from '@/auth';
import { executeSearch, parseSearchInput } from '@/core/search-contract';

export const prerender = false;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * Une seule route JSON pour le public et l'administration.
 * `q`, `page` et `surface` suffisent ; les filtres déjà portés par l'URL
 * (catégorie, publication, tri, statut) sont transmis tels quels au loader.
 */
export const GET: APIRoute = async ({ url, request }) => {
  const input = parseSearchInput(url.searchParams);

  // Les surfaces admin ne sont pas protégées par /api/admin : le contrôle
  // d'accès est donc porté ici, avant tout appel au loader de domaine.
  if (input.surface?.startsWith('admin-')) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return json({ error: 'Unauthorized' }, 401);
    // Le plugin admin enrichit l'utilisateur au runtime ; le type de base
    // better-auth ne connaît pas ce champ.
    const role = (session.user as { role?: string }).role;
    if (role !== 'admin') return json({ error: 'Forbidden' }, 403);
  }

  try {
    return json(await executeSearch(input));
  } catch {
    // Une panne de lecture dégrade vers la vue non filtrée, sans erreur
    // affichée et sans exposer le message interne.
    const { surface, query } = input;
    return json({
      surface,
      query,
      page: 1,
      items: [],
      pagination: { total: 0, page: 1, totalPages: 0, pageSize: 20 },
    });
  }
};
