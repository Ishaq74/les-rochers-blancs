import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ inserts: [] as Record<string, unknown>[] }));

vi.mock('astro:actions', () => ({
  ActionError: class ActionError extends Error {
    code: string;
    constructor(input: { code: string; message: string }) {
      super(input.message);
      this.code = input.code;
    }
  },
  defineAction: (definition: unknown) => definition,
}));

vi.mock('@/db', () => ({
  db: {
    insert: () => ({
      values(values: Record<string, unknown>) {
        state.inserts.push(values);
        return this;
      },
      returning() {
        return Promise.resolve([{ id: 'message-1' }]);
      },
    }),
  },
}));

vi.mock('@/core/intake-policy', () => ({ intake: { isHoneypot: () => false } }));
vi.mock('@/smtp', () => ({
  isSmtpConfigured: () => false,
  sendEmail: vi.fn(async () => {}),
}));
vi.mock('@/smtp/templates/contact-form', () => ({
  contactFormTemplate: () => ({ subject: 'Contact', html: '<p>Contact</p>', text: 'Contact' }),
}));

import { contactActions } from '@/modules/contact/actions';
import { sendEmail } from '@/smtp';

type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<unknown> };
const sendContact = contactActions.sendContact as unknown as Action;
const input = {
  name: 'Camille Martin',
  email: 'camille@example.test',
  message: 'Bonjour, je souhaite réserver une chambre.',
  locale: 'fr',
  _honey: '',
};

beforeEach(() => {
  state.inserts.length = 0;
  vi.mocked(sendEmail).mockClear();
  delete process.env.CONTACT_EMAIL;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('contact message account attribution', () => {
  it('records the session Account id when the sender is signed in', async () => {
    await sendContact.handler(input, { locals: { user: { id: 'u1' } } });

    expect(state.inserts).toHaveLength(1);
    expect(state.inserts[0]).toMatchObject({
      userId: 'u1',
      email: 'camille@example.test',
    });
  });

  it('leaves userId null for anonymous visitors', async () => {
    await sendContact.handler(input, { locals: { user: null } });

    expect(state.inserts[0].userId).toBeNull();
  });

  it('fails closed in production without a real SMTP provider instead of using the LOG outbox', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SMTP_PROVIDER', 'LOG');
    vi.stubEnv('CONTACT_EMAIL', 'owner@example.test');

    await expect(sendContact.handler(input, { locals: { user: null } })).rejects.toThrow(/SMTP/);

    expect(sendEmail).not.toHaveBeenCalled();
  });
});
