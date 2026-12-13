import type { Locale } from '@/core/i18n';
import { getEmailTranslations, interpolate } from './i18n';
import { renderEmailHtml, renderEmailText } from './layout';

export interface DeleteAccountOptions {
  locale: Locale;
  userName: string;
  deleteUrl: string;
}

export function deleteAccountTemplate({ locale, userName, deleteUrl }: DeleteAccountOptions) {
  const { layout, deleteAccount: t } = getEmailTranslations(locale);

  const section = {
    heading: t.heading,
    greeting: interpolate(t.greeting, { name: userName }),
    body: t.body,
    buttonText: t.button,
    buttonUrl: deleteUrl,
    extra: t.warning,
    footnote: t.ignore,
  };

  return {
    subject: `${t.subject} — Les Rochers Blancs`,
    html: renderEmailHtml(locale, layout, section),
    text: renderEmailText(section),
  };
}
