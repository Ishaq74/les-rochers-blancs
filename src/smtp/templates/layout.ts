import type { Locale } from '@/core/i18n';
import type { EmailLayoutStrings } from './i18n';

/** Escape HTML special characters for safe embedding in email templates. */
export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface EmailSection {
  heading: string;
  greeting: string;
  body: string;
  buttonText: string;
  buttonUrl: string;
  /** Optional extra information (expiry, warning, form details); newlines become <br>. */
  extra?: string;
  footnote: string;
}

// Brand tokens: deep green #1e3d32 on cream #faf6ee, with a warm gold accent.
const GREEN = '#1e3d32';
const CREAM = '#faf6ee';
const MUTED = '#5c6b64';
const BORDER = '#e6e0d4';
const GOLD = '#c9a15a';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";

/**
 * Responsive, table-based HTML email compatible with Gmail, Outlook and
 * Apple Mail. All dynamic strings are escaped; `buttonUrl` is escaped as an
 * attribute value.
 */
export function renderEmailHtml(locale: Locale, layout: EmailLayoutStrings, section: EmailSection): string {
  const rtl = locale === 'ar';
  const dir = rtl ? 'rtl' : 'ltr';
  const align = rtl ? 'right' : 'left';
  const gapSide = rtl ? 'right' : 'left';

  const h = esc(section.heading);
  const g = esc(section.greeting).replace(/\n/g, '<br>');
  const b = esc(section.body).replace(/\n/g, '<br>');
  const btn = esc(section.buttonText);
  const url = esc(section.buttonUrl);
  const fn = esc(section.footnote);
  const ex = section.extra ? esc(section.extra).replace(/\n/g, '<br>') : '';
  const fallback = esc(layout.fallbackLink);
  const footer = esc(layout.footer);

  return `<!DOCTYPE html>
<html lang="${esc(locale)}" dir="${dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${h}</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background-color:${CREAM};-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${CREAM}">
    <tr><td style="padding:40px 16px" align="center">

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;border:1px solid ${BORDER};overflow:hidden">

        <tr><td style="height:4px;background:${GOLD}" aria-hidden="true"></td></tr>

        <tr><td style="padding:32px 40px 0;text-align:center">
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto">
            <tr>
              <td style="width:38px;height:38px;background-color:${GREEN};border-radius:10px;text-align:center;vertical-align:middle;font-size:15px;font-weight:700;color:#ffffff;font-family:${FONT};letter-spacing:0.02em">RB</td>
              <td style="padding-${gapSide}:12px;font-size:17px;font-weight:700;color:${GREEN};font-family:${FONT};letter-spacing:0.04em">LES ROCHERS BLANCS</td>
            </tr>
          </table>
        </td></tr>

        <tr><td style="padding:32px 40px">

          <h1 style="margin:0 0 20px;font-size:23px;font-weight:700;color:${GREEN};font-family:${FONT};text-align:${align};line-height:1.3">${h}</h1>

          <p style="margin:0 0 8px;font-size:15px;font-weight:600;color:${GREEN};font-family:${FONT};text-align:${align};line-height:1.6">${g}</p>
          <p style="margin:0 0 28px;font-size:15px;color:${MUTED};font-family:${FONT};text-align:${align};line-height:1.6">${b}</p>

          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 28px">
            <tr><td align="center">
              <!--[if mso]>
              <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${url}" style="height:48px;v-text-anchor:middle;width:300px" arcsize="17%" fill="t" stroke="f">
                <v:fill type="solid" color="${GREEN}"/>
                <w:anchorlock/>
                <center style="color:#ffffff;font-family:sans-serif;font-size:15px;font-weight:600">${btn}</center>
              </v:roundrect>
              <![endif]-->
              <!--[if !mso]><!-->
              <a href="${url}" style="display:inline-block;padding:14px 36px;background-color:${GREEN};color:#ffffff;font-size:15px;font-weight:600;font-family:${FONT};text-decoration:none;border-radius:8px;line-height:1;text-align:center;mso-padding-alt:0">${btn}</a>
              <!--<![endif]-->
            </td></tr>
          </table>

          ${ex ? `
          <p style="margin:0 0 20px;padding:12px 16px;font-size:13px;color:${MUTED};background-color:${CREAM};border-left:3px solid ${GOLD};font-family:${FONT};text-align:${align};line-height:1.6">${ex}</p>
          ` : ''}

          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:${CREAM};border-radius:8px;margin:0 0 20px">
            <tr><td style="padding:16px">
              <p style="margin:0 0 6px;font-size:12px;color:${MUTED};font-family:${FONT};text-align:${align};line-height:1.4">${fallback}</p>
              <p style="margin:0;font-size:12px;color:${GREEN};font-family:${FONT};word-break:break-all;text-align:${align};line-height:1.4">${url}</p>
            </td></tr>
          </table>

          <hr style="border:none;border-top:1px solid ${BORDER};margin:0 0 20px">

          <p style="margin:0;font-size:12px;color:${MUTED};font-family:${FONT};text-align:${align};line-height:1.5">${fn}</p>

        </td></tr>

        <tr><td style="padding:0 40px 28px">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:${CREAM};border-radius:8px">
            <tr><td style="padding:16px;text-align:center">
              <p style="margin:0;font-size:11px;color:${MUTED};font-family:${FONT};line-height:1.4">${footer}</p>
            </td></tr>
          </table>
        </td></tr>

      </table>

    </td></tr>
  </table>

</body>
</html>`;
}

/** Plain-text fallback version. */
export function renderEmailText(section: EmailSection): string {
  const lines: string[] = [section.greeting, '', section.body, '', `→ ${section.buttonUrl}`];
  if (section.extra) lines.push('', section.extra);
  lines.push('', '---', section.footnote);
  return lines.join('\n');
}
