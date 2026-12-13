// Rendu markdown minimal et sûr pour les contenus stockés en base.
// Le HTML est échappé avant tout traitement ; seuls les liens internes et
// https sont conservés, ce qui permet un cocon sémantique sans injecter de script.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function safeHref(url: string): string | null {
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  if (url.startsWith('https://')) return url;
  return null;
}

function inline(value: string): string {
  let html = escapeHtml(value);
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
    const href = safeHref(url);
    return href ? `<a href="${href}" class="text-primary underline underline-offset-2">${label}</a>` : label;
  });
  return html;
}

export function renderSafeMarkdown(content: string): string {
  return content.split(/\n{2,}/).map((block) => {
    const heading = /^(#{2,4})\s+(.+)$/.exec(block);
    if (heading) {
      const level = heading[1].length;
      return `<h${level} class="font-heading mt-8 mb-3 text-xl font-semibold">${inline(heading[2])}</h${level}>`;
    }
    return `<p class="my-4 leading-relaxed">${inline(block).replace(/\n/g, '<br />')}</p>`;
  }).join('');
}
