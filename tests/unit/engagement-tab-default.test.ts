import { describe, expect, it } from 'vitest';
import { defaultEngagementTab } from '../../src/core/engagement';

describe('defaultEngagementTab', () => {
  it('opens the write form when there is no comment or review', () => {
    expect(defaultEngagementTab(0)).toBe('write');
  });

  it('opens the list when comments or reviews already exist', () => {
    expect(defaultEngagementTab(1)).toBe('list');
    expect(defaultEngagementTab(12)).toBe('list');
  });
});
