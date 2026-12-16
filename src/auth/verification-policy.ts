/**
 * E-mail verification must never depend on how a deployment happens to be
 * configured. In production verification is unconditional: a silent LOG outbox
 * must not let unverified accounts in.
 *
 * The policy is deliberately boot-safe: it never throws at module evaluation.
 * Public/read-only pages and `/api/health` must work even when no SMTP provider
 * is configured. A real provider is only required when an email-dependent flow
 * is actually attempted — sign-up verification, password reset, verification
 * resend or account deletion — at which point `assertEmailDeliveryAvailable`
 * fails closed instead of silently logging a token-bearing email to the outbox.
 */
export interface EmailVerificationPolicy {
  requireEmailVerification: boolean;
  sendOnSignUp: boolean;
}

const SMTP_REQUIRED_MESSAGE =
  'A real SMTP provider (BREVO, RESEND or NODEMAILER with credentials) is required in production for email-dependent auth flows; the LOG outbox is not allowed';

export function resolveEmailVerificationPolicy(
  env: NodeJS.ProcessEnv,
  smtpConfigured: boolean,
): EmailVerificationPolicy {
  if (env.NODE_ENV === 'production') {
    // Boot without SMTP: verification stays mandatory, but the decision to
    // fail is deferred to the moment an email would actually be delivered.
    return { requireEmailVerification: true, sendOnSignUp: true };
  }

  return {
    requireEmailVerification: smtpConfigured,
    sendOnSignUp: smtpConfigured,
  };
}

/**
 * Guard every flow that would deliver an email. In production without a real
 * provider we fail loudly; we never fall back to logging reset/verification
 * tokens into `logs/email-outbox-*.jsonl`. Development keeps using the LOG
 * outbox, which is explicitly local-only.
 */
export function assertEmailDeliveryAvailable(
  env: NodeJS.ProcessEnv,
  smtpConfigured: boolean,
): void {
  if (env.NODE_ENV === 'production' && !smtpConfigured) {
    throw new Error(SMTP_REQUIRED_MESSAGE);
  }
}
