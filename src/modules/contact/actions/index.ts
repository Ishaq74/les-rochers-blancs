import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { emailField, localeField } from '@/core/action-contract';
import { intake } from '@/core/intake-policy';
import { isSmtpConfigured, sendEmail } from '@/smtp';
import { contactFormTemplate } from '@/smtp/templates/contact-form';
import { assertEmailDeliveryAvailable } from '@/auth/verification-policy';

export const contactActions = {
  sendContact: defineAction({
    accept: 'form',
    input: z.object({
      name: z.string().min(2).max(200),
      email: emailField.max(300),
      message: z.string().min(10).max(5000),
      locale: localeField.default('fr'),
      _honey: z.string().max(0).default(''), // honeypot
    }),
    handler: async (input, ctx) => {
      if (intake.isHoneypot(input._honey)) throw new ActionError({ code: 'BAD_REQUEST', message: 'Bot detected' });
      // Email is what the visitor typed, so it is never an identity. Only the
      // session-backed Account id may later expose this message in its account.
      const userId = ctx?.locals?.user?.id ?? null;
      const [msg] = await db.insert(schema.contactMessages).values({
        userId,
        name: input.name,
        email: input.email,
        message: input.message,
        locale: input.locale,
      }).returning({ id: schema.contactMessages.id });

      const recipient = process.env.CONTACT_EMAIL;
      if (recipient) {
        assertEmailDeliveryAvailable(process.env, isSmtpConfigured());
        const { subject, html, text } = contactFormTemplate({
          locale: input.locale as 'fr' | 'en' | 'ar' | 'zh',
          name: input.name,
          email: input.email,
          message: input.message,
        });
        void sendEmail({ to: recipient, subject, html, text }).catch((error: unknown) => {
          console.error('[SMTP] Contact form email failed:', error);
        });
      }

      return { id: msg.id };
    },
  }),
};
