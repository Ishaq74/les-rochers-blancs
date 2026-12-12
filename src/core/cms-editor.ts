export type CmsContentRow = { sectionKey: string; fieldKey: string; locale: string; content: string };

export type CmsEditorData = {
  slug: string;
  allContent: CmsContentRow[];
  sectionContentKeys: Readonly<Record<string, string>>;
};

export function cmsContentKey(sectionKey: string, sectionContentKeys: Readonly<Record<string, string>>): string {
  return sectionContentKeys[sectionKey] ?? sectionKey;
}

export function cmsFieldsForSection(
  sectionKey: string,
  data: CmsEditorData,
): string[] {
  const contentKey = cmsContentKey(sectionKey, data.sectionContentKeys);
  const keys = new Set<string>();
  for (const row of data.allContent) {
    if (row.sectionKey === contentKey) keys.add(row.fieldKey);
  }
  return [...keys].sort();
}

export function cmsDraftKey(slug: string, sectionKey: string, fieldKey: string, locale: string): string {
  return `cms:draft:${slug}:${sectionKey}:${fieldKey}:${locale}`;
}

export function cmsFieldValue(
  sectionKey: string,
  fieldKey: string,
  locale: string,
  data: CmsEditorData,
  markDirty: () => void,
): string {
  const contentKey = cmsContentKey(sectionKey, data.sectionContentKeys);
  const row = data.allContent.find((item) =>
    item.sectionKey === contentKey && item.fieldKey === fieldKey && item.locale === locale);
  const base = row?.content ?? '';
  const draft = localStorage.getItem(cmsDraftKey(data.slug, contentKey, fieldKey, locale));
  if (draft !== null && draft !== base) {
    markDirty();
    return draft;
  }
  return base;
}
