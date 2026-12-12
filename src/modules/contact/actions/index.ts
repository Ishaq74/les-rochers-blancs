import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { emailField, localeField } from '@/core/action-contract';
import { intake } from '@/core/intake-policy';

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
    handler: async (input) => {
      if (intake.isHoneypot(input._honey)) throw new ActionError({ code: 'BAD_REQUEST', message: 'Bot detected' });
      const [msg] = await db.insert(schema.contactMessages).values({
        name: input.name,
        email: input.email,
        message: input.message,
        locale: input.locale,
      }).returning({ id: schema.contactMessages.id });
      return { id: msg.id };
    },
  }),
};
