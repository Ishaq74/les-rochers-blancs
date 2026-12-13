import { describe, expect, it } from 'vitest';
import { createSettingsLoaders } from '@/modules/settings/loaders';
import { fakeAdminDb } from './support/fake-admin-db';

const settings = [
  { settingKey: 'site_name', settingValue: 'Rochers Blancs', settingType: 'text', category: 'general' },
  { settingKey: 'contact_email', settingValue: 'bonjour@example.test', settingType: 'email', category: 'contact' },
];

const theme = [
  { settingKey: 'primary', settingValue: '#123456', settingType: 'color', category: 'couleurs' },
  { settingKey: 'radius', settingValue: '0.5rem', settingType: 'text', category: 'forme' },
];

describe('Settings admin loaders', () => {
  it('pagine et filtre les paramètres du site', async () => {
    const { database, state } = fakeAdminDb([settings, [{ value: settings.length }]]);
    const loaders = createSettingsLoaders(database as never);

    const result = await loaders.listAdminSettings({
      page: 2, search: 'contact', category: 'contact', limit: 1,
    });

    expect(result.items).toEqual(settings);
    expect(result.total).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(state.offsets).toEqual([1]);
    expect(state.whereArgs[0]).toBeTruthy();
  });

  it('expose les catégories distinctes pour le filtre', async () => {
    const { database } = fakeAdminDb([[{ category: 'contact' }, { category: 'general' }]]);
    const loaders = createSettingsLoaders(database as never);

    expect(await loaders.listAdminSettingCategories()).toEqual(['contact', 'general']);
  });

  it('complète les variables de thème essentielles absentes de la base', async () => {
    const { database } = fakeAdminDb([theme, [{ value: theme.length }]]);
    const loaders = createSettingsLoaders(database as never);

    const result = await loaders.listAdminThemeSettings({ category: 'couleurs', limit: 20 });
    const keys = result.items.map((item) => item.settingKey);

    expect(keys).toContain('primary');
    expect(keys).toContain('accent');
    expect(keys).not.toContain('shadow-soft');
    expect(result.items.find((item) => item.settingKey === 'accent')?.settingValue).toBe('#000000');
    expect(result.total).toBeGreaterThan(theme.length);
  });
});
