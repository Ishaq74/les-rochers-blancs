import { describe, expect, it } from 'vitest';
import {
  assertEmailDeliveryAvailable,
  resolveEmailVerificationPolicy,
} from '@/auth/verification-policy';

const production = { NODE_ENV: 'production' };
const development = { NODE_ENV: 'development' };

describe('auth email verification policy', () => {
  it('requires verification unconditionally in production, with or without SMTP', () => {
    expect(resolveEmailVerificationPolicy(production, true)).toEqual({
      requireEmailVerification: true,
      sendOnSignUp: true,
    });
    // Boot-safe: no throw at module evaluation. Public pages and /api/health
    // must still work when no provider is configured.
    expect(resolveEmailVerificationPolicy(production, false)).toEqual({
      requireEmailVerification: true,
      sendOnSignUp: true,
    });
  });

  it('keeps local development working without SMTP', () => {
    expect(resolveEmailVerificationPolicy(development, false)).toEqual({
      requireEmailVerification: false,
      sendOnSignUp: false,
    });
  });

  it('still verifies in development when a real provider is available', () => {
    expect(resolveEmailVerificationPolicy(development, true)).toEqual({
      requireEmailVerification: true,
      sendOnSignUp: true,
    });
  });
});

describe('email delivery guard for email-dependent flows', () => {
  it('fails closed in production when no real SMTP provider is configured', () => {
    expect(() => assertEmailDeliveryAvailable(production, false)).toThrow(/SMTP/);
  });

  it('allows email flows in production with a real provider', () => {
    expect(() => assertEmailDeliveryAvailable(production, true)).not.toThrow();
  });

  it('allows the local LOG outbox in development', () => {
    expect(() => assertEmailDeliveryAvailable(development, false)).not.toThrow();
    expect(() => assertEmailDeliveryAvailable(development, true)).not.toThrow();
  });
});
