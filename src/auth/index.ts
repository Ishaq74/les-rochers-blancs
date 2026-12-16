import { betterAuth, type BetterAuthPlugin } from 'better-auth';
import { admin } from 'better-auth/plugins';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { getDeploymentConfig } from '@/core/deployment-config';
import type { Locale } from '@/core/i18n';
import { assertEmailDeliveryAvailable, resolveEmailVerificationPolicy } from './verification-policy';
import { isSmtpConfigured, sendEmail } from '@/smtp';
import { deleteAccountTemplate } from '@/smtp/templates/delete-account';
import { resetPasswordTemplate } from '@/smtp/templates/reset-password';
import { verifyEmailTemplate } from '@/smtp/templates/verify-email';

const MIN_AUTH_SECRET_LENGTH = 32;
const ADMIN_PASSWORD_MIN_LENGTH = 12;

const deployment = getDeploymentConfig();

const authSecret = import.meta.env.BETTER_AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET;
if (!authSecret) throw new Error('BETTER_AUTH_SECRET environment variable is required');
if (authSecret.length < MIN_AUTH_SECRET_LENGTH) {
  throw new Error(`BETTER_AUTH_SECRET must be at least ${MIN_AUTH_SECRET_LENGTH} characters`);
}

const smtpEnabled = isSmtpConfigured();
const verificationPolicy = resolveEmailVerificationPolicy(process.env, smtpEnabled);

function localeFromUrl(url: string): Locale {
  const match = url.match(/\/(fr|en|ar|zh)(?:\/|$)/);
  return (match?.[1] as Locale) ?? 'fr';
}

/**
 * Called at the start of every email-dependent auth flow. `queueEmail` below
 * intentionally swallows delivery failures so a transient SMTP outage does not
 * break an action; the production configuration guard is checked BEFORE that
 * so a missing provider fails the flow instead of logging a token to the outbox.
 */
function requireEmailDelivery(): void {
  assertEmailDeliveryAvailable(process.env, smtpEnabled);
}

/** L'envoi ne doit jamais faire échouer l'action d'auth qui l'a déclenché. */
function queueEmail(to: string, subject: string, html: string, text: string, template: string) {
  void sendEmail({ to, subject, html, text, template }).catch((error: unknown) => {
    console.error(`[SMTP] ${template} email failed:`, error);
  });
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
    minPasswordLength: ADMIN_PASSWORD_MIN_LENGTH,
    maxPasswordLength: 128,
    requireEmailVerification: verificationPolicy.requireEmailVerification,
    sendResetPassword: async ({ user, url }) => {
      requireEmailDelivery();
      const { subject, html, text } = resetPasswordTemplate({
        locale: localeFromUrl(url),
        userName: user.name,
        resetUrl: url,
      });
      queueEmail(user.email, subject, html, text, 'reset-password');
    },
  },
  emailVerification: {
    sendOnSignUp: verificationPolicy.sendOnSignUp,
    autoSignInAfterVerification: false,
    sendVerificationEmail: async ({ user, url }) => {
      requireEmailDelivery();
      const { subject, html, text } = verifyEmailTemplate({
        locale: localeFromUrl(url),
        userName: user.name,
        verificationUrl: url,
      });
      queueEmail(user.email, subject, html, text, 'verify-email');
    },
  },
  user: {
    deleteUser: {
      enabled: true,
      sendDeleteAccountVerification: async ({ user, url }) => {
        requireEmailDelivery();
        const { subject, html, text } = deleteAccountTemplate({
          locale: localeFromUrl(url),
          userName: user.name,
          deleteUrl: url,
        });
        queueEmail(user.email, subject, html, text, 'delete-account');
      },
    },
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