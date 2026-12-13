import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  deletes: [] as Array<{ table: unknown; condition: unknown }>,
  changes: [] as string[],
}));

vi.mock('astro:actions', () => ({
  defineAction: (definition: unknown) => definition,
  ActionError: class ActionError extends Error {
    code: string;
    constructor(input: { code: string; message: string }) {
      super(input.message);
      this.code = input.code;
    }
  },
}));

vi.mock('@/db', () => ({
  db: {
    delete: (table: unknown) => ({
      where: async (condition: unknown) => {
        state.deletes.push({ table, condition });
        return [];
      },
    }),
  },
}));

vi.mock('@/core/freshness', () => ({
  freshness: {
    declareChange: (scope: string) => {
      state.changes.push(scope);
    },
  },
}));

import * as schema from '@/db/schema';
import { coreThemeFieldProtectionMessage, settingsActions } from '@/modules/settings/actions';

type DeleteAction = {
  handler: (input: { settingKey: string }, ctx: unknown) => Promise<{ success: boolean }>;
};

const adminCtx = { locals: { user: { role: 'admin' } } };
const anonymousCtx = { locals: {} };
const deleteSiteSetting = settingsActions.deleteSiteSetting as unknown as DeleteAction;
const deleteThemeSetting = settingsActions.deleteThemeSetting as unknown as DeleteAction;

describe('Settings and theme delete actions', () => {
  beforeEach(() => {
    state.deletes.length = 0;
    state.changes.length = 0;
  });

  it('deletes a site setting and invalidates the public read cache', async () => {
    const result = await deleteSiteSetting.handler({ settingKey: 'site_name' }, adminCtx);

    expect(result).toEqual({ success: true });
    expect(state.deletes).toHaveLength(1);
    expect(state.deletes[0].table).toBe(schema.siteSettings);
    expect(state.changes).toEqual(['site']);
  });

  it('deletes a non-core theme setting and invalidates the public read cache', async () => {
    const result = await deleteThemeSetting.handler({ settingKey: 'custom-font' }, adminCtx);

    expect(result).toEqual({ success: true });
    expect(state.deletes).toHaveLength(1);
    expect(state.deletes[0].table).toBe(schema.themeSettings);
    expect(state.changes).toEqual(['theme']);
  });

  it('rejects an anonymous caller for both delete actions', async () => {
    await expect(deleteSiteSetting.handler({ settingKey: 'site_name' }, anonymousCtx))
      .rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(deleteThemeSetting.handler({ settingKey: 'custom-font' }, anonymousCtx))
      .rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    expect(state.deletes).toHaveLength(0);
    expect(state.changes).toHaveLength(0);
  });

  it('blocks deletion of a required core theme field with an explicit message', async () => {
    await expect(deleteThemeSetting.handler({ settingKey: 'primary' }, adminCtx))
      .rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(deleteThemeSetting.handler({ settingKey: 'primary' }, adminCtx))
      .rejects.toThrow(coreThemeFieldProtectionMessage('primary'));

    expect(state.deletes).toHaveLength(0);
    expect(state.changes).toHaveLength(0);
  });
});
