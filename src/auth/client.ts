import { createAuthClient } from 'better-auth/client';
import { inferAdditionalFields } from 'better-auth/client/plugins';
import type { auth } from '.';

// Le client better-auth tourne dans le navigateur : une URL relative est refusée.
const origin =
  typeof window !== 'undefined'
    ? window.location.origin
    : (import.meta.env.PUBLIC_ORIGIN ?? 'http://localhost:4321');

export const authClient = createAuthClient({
  baseURL: `${origin}/api/auth`,
  plugins: [inferAdditionalFields<typeof auth>()],
});
