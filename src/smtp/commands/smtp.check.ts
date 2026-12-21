import { checkSmtpConfig, getSmtpFrom, getSmtpProvider, maskApiKey } from '../env';
import { sendEmail } from '../send';
import type { SmtpProvider } from '../types';

// Runnable with: tsx --env-file=.env src/smtp/commands/smtp.check.ts
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function verifyProvider(provider: SmtpProvider): Promise<void> {
  switch (provider) {
    case 'BREVO':
      return (await import('../providers/brevo')).verify();
    case 'RESEND':
      return (await import('../providers/resend')).verify();
    case 'NODEMAILER':
      return (await import('../providers/nodemailer')).verify();
    case 'LOG':
      return;
  }
}

async function main(): Promise<void> {
  const provider = getSmtpProvider();
  const from = getSmtpFrom();
  const check = checkSmtpConfig();

  console.log(bold('\n📧 SMTP Check — Les Rochers Blancs\n'));
  console.log(`Provider : ${provider}`);
  console.log(`From     : "${from.name}" <${from.email}>`);

  if (provider === 'NODEMAILER') {
    console.log(`Serveur  : ${process.env.SMTP_HOST?.trim() || '(non défini)'}:${process.env.SMTP_PORT?.trim() || '587'}`);
  } else if (provider === 'BREVO') {
    console.log(`API Key  : ${maskApiKey(process.env.BREVO_API_KEY ?? '')}`);
  } else if (provider === 'RESEND') {
    console.log(`API Key  : ${maskApiKey(process.env.RESEND_API_KEY ?? '')}`);
  }

  console.log(`checkSmtpConfig(): ${JSON.stringify(check)}`);

  if (!check.ok) {
    console.error(red(`✖ Configuration invalide : ${check.error ?? 'erreur inconnue'}`));
    process.exitCode = 1;
    return;
  }

  if (provider !== 'LOG') {
    try {
      await verifyProvider(provider);
      console.log(green('✔ Connexion / API accessible'));
    } catch (err) {
      console.error(red(`✖ Vérification échouée : ${message(err)}`));
      process.exitCode = 1;
      return;
    }
  }

  const to = (process.env.SMTP_TEST_TO ?? '').trim() || from.email;
  const date = new Date().toISOString();

  try {
    await sendEmail({
      to,
      subject: 'Test SMTP — Les Rochers Blancs',
      html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1e3d32">
        <h2>Test SMTP réussi</h2>
        <p>Ce message confirme que la configuration email fonctionne.</p>
        <table><tr><td>Provider</td><td>${esc(provider)}</td></tr>
        <tr><td>From</td><td>${esc(from.name)} &lt;${esc(from.email)}&gt;</td></tr>
        <tr><td>Date</td><td>${esc(date)}</td></tr></table>
      </div>`,
      text: `Test SMTP réussi !\n\nProvider: ${provider}\nFrom: ${from.name} <${from.email}>\nDate: ${date}`,
    });
    console.log(green(provider === 'LOG'
      ? `✔ Email de test journalisé pour ${to} — aucun email réel n'a été envoyé`
      : `✔ Email de test envoyé à ${to}`));
  } catch (err) {
    console.error(red(`✖ Envoi échoué : ${message(err)}`));
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(red('[smtp:check] Échec :'), err);
  process.exitCode = 1;
});
