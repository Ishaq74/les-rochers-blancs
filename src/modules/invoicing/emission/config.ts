import type { EmissionIssuer } from './contract';

/**
 * Seller identity used by the emission pipeline. Legal identifiers are only
 * taken from configuration: the legal notice still contains placeholders and
 * this module never invents a SIREN or a VAT number.
 */
export function issuerFromEnvironment(env: NodeJS.ProcessEnv = process.env): EmissionIssuer {
  return {
    name: env.INVOICE_ISSUER_NAME?.trim() || 'Les Rochers Blancs',
    addressLine: env.INVOICE_ISSUER_ADDRESS?.trim() || 'Le Semnoz',
    city: env.INVOICE_ISSUER_CITY?.trim() || 'Viuz-la-Chiesaz',
    postalCode: env.INVOICE_ISSUER_POSTAL_CODE?.trim() || '74540',
    countryCode: env.INVOICE_ISSUER_COUNTRY?.trim().toUpperCase() || 'FR',
    vatId: env.INVOICE_ISSUER_VAT_ID?.trim() || null,
    registrationId: env.INVOICE_ISSUER_SIREN?.trim() || null,
    email: env.INVOICE_ISSUER_EMAIL?.trim() || null,
  };
}
