import type { Locale } from '@/core/i18n';
import { getEmailTranslations, interpolate } from './i18n';
import { renderEmailHtml, renderEmailText } from './layout';

export interface ContactFormOptions {
  locale: Locale;
  name: string;
  email: string;
  message: string;
}

export function contactFormTemplate({ locale, name, email, message }: ContactFormOptions) {
  const { layout, contactForm: t } = getEmailTranslations(locale);

  // Notifications go to the site owner; the CTA replies to the sender.
  const details = [
    `${t.fieldName}: ${name}`,
    `${t.fieldEmail}: ${email}`,
    '',
    `${t.fieldMessage}:`,
    message,
  ].join('\n');

  const section = {
    heading: t.heading,
    greeting: t.greeting,
    body: interpolate(t.body, { name, email }),
    buttonText: t.button,
    buttonUrl: `mailto:${email}`,
    extra: details,
    footnote: [t.ignore, t.footer].filter(Boolean).join(' — '),
  };

  return {
    subject: `${t.subject} — Les Rochers Blancs`,
    html: renderEmailHtml(locale, layout, section),
    text: renderEmailText(section),
  };
}
