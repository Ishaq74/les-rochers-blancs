import { betterAuth, type BetterAuthPlugin } from 'better-auth';
import { admin } from 'better-auth/plugins';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { getDeploymentConfig } from '@/core/deployment-config';

const MIN_AUTH_SECRET_LENGTH = 32;
const ADMIN_PASSWORD_MIN_LENGTH = 12;

const deployment = getDeploymentConfig();

const authSecret = import.meta.env.BETTER_AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET;
if (!authSecret) throw new Error('BETTER_AUTH_SECRET environment variable is required');
if (authSecret.length < MIN_AUTH_SECRET_LENGTH) {
  throw new Error(`BETTER_AUTH_SECRET must be at least ${MIN_AUTH_SECRET_LENGTH} characters`);
}

export const auth = betterAuth({
  baseURL: deployment.publicOrigin,
  secret: authSecret,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: ADMIN_PASSWORD_MIN_LENGTH,
    maxPasswordLength: 128,
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  plugins: [admin() as BetterAuthPlugin],
  trustedOrigins: deployment.trustedOrigins,
});