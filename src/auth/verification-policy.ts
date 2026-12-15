/**
 * E-mail verification must never depend on how a deployment happens to be
 * configured. In production a real provider is mandatory and verification is
 * unconditional: a silent LOG outbox must not let unverified accounts in.
 * Local development keeps working without any SMTP credentials.
 */
export interface EmailVerificationPolicy {
  requireEmailVerification: boolean;
  sendOnSignUp: boolean;
}

export function resolveEmailVerificationPolicy(
  env: NodeJS.ProcessEnv,
  smtpConfigured: boolean,
): EmailVerificationPolicy {
  if (env.NODE_ENV === 'production') {
    if (!smtpConfigured) {
      throw new Error(
        'A real SMTP provider (BREVO, RESEND or NODEMAILER with credentials) is required in production; the LOG outbox is not allowed',
      );
    }
    return { requireEmailVerification: true, sendOnSignUp: true };
  }

  return {
    requireEmailVerification: smtpConfigured,
    sendOnSignUp: smtpConfigured,
  };
}
