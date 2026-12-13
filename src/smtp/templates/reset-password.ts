import type { Locale } from '@/core/i18n';
import { getEmailTranslations, interpolate } from './i18n';
import { renderEmailHtml, renderEmailText } from './layout';

export interface ResetPasswordOptions {
  locale: Locale;
  userName: string;
  resetUrl: string;
}

export function resetPasswordTemplate({ locale, userName, resetUrl }: ResetPasswordOptions) {
  const { layout, resetPassword: t } = getEmailTranslations(locale);

  const section = {
    heading: t.heading,
    greeting: interpolate(t.greeting, { name: userName }),
    body: t.body,
    buttonText: t.button,
    buttonUrl: resetUrl,
    extra: t.expiry,
    footnote: t.ignore,
  };

  return {
    subject: `${t.subject} — Les Rochers Blancs`,
    html: renderEmailHtml(locale, layout, section),
    text: renderEmailText(section),
  };
}
