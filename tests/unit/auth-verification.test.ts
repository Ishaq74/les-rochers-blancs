import { describe, expect, it } from 'vitest';
import { resolveEmailVerificationPolicy } from '@/auth/verification-policy';

const production = { NODE_ENV: 'production' };
const development = { NODE_ENV: 'development' };

describe('auth email verification policy', () => {
  it('requires verification unconditionally in production', () => {
    expect(resolveEmailVerificationPolicy(production, true)).toEqual({
      requireEmailVerification: true,
      sendOnSignUp: true,
    });
  });

  it('fails closed in production when no real SMTP provider is configured', () => {
    expect(() => resolveEmailVerificationPolicy(production, false)).toThrow(/SMTP/);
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
