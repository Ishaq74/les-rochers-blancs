import type { Locale } from '@/core/i18n';
import { getEmailTranslations, interpolate } from './i18n';
import { renderEmailHtml, renderEmailText } from './layout';

export interface VerifyEmailOptions {
  locale: Locale;
  userName: string;
  verificationUrl: string;
}

export function verifyEmailTemplate({ locale, userName, verificationUrl }: VerifyEmailOptions) {
  const { layout, verifyEmail: t } = getEmailTranslations(locale);

  const section = {
    heading: t.heading,
    greeting: interpolate(t.greeting, { name: userName }),
    body: t.body,
    buttonText: t.button,
    buttonUrl: verificationUrl,
    footnote: t.ignore,
  };

  return {
    subject: `${t.subject} — Les Rochers Blancs`,
    html: renderEmailHtml(locale, layout, section),
    text: renderEmailText(section),
  };
}
