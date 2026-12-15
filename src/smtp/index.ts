export { sendEmail } from './send';
export { checkSmtpConfig, isSmtpConfigured, getSmtpProvider } from './env';
export { verifyEmailTemplate } from './templates/verify-email';
export { resetPasswordTemplate } from './templates/reset-password';
export { deleteAccountTemplate } from './templates/delete-account';
export { contactFormTemplate } from './templates/contact-form';

export type { SmtpProvider, EmailFrom, EmailPayload, EmailAttachment, ProviderSendFn } from './types';
