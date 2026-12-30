import { describe, expect, it, vi } from 'vitest';
import { mockElectron } from '../testing/mocks/mock-electron';
import { UiPreferencesManager } from './ui-preferences.manager';

vi.mock('electron', () => mockElectron);
import {
  UiPreferences,
  UiPreferencesData,
  UiPreferencesKey,
} from '@shared/models/ui-preferences.model';
import { DatabaseWrapper } from '../database/database';

function createMockDatabase(initialStore: UiPreferencesData = {} as UiPreferencesData) {
  let store: UiPreferencesData = { ...initialStore };

  return {
    readTable: vi.fn(<T>() => store as T),
    updateTable: vi.fn(async <T>(_: string, table: T) => {
      await new Promise((resolve) => setTimeout(resolve, 1));
      store = table as UiPreferencesData;
    }),
  };
}

describe('UiPreferencesManager', () => {
  it('serializes concurrent updates for the same key without dropping fields', async () => {
    const key = 'player' as unknown as UiPreferencesKey;
    const database = createMockDatabase({ [key]: {} as UiPreferences });
    const manager = new UiPreferencesManager(database as unknown as DatabaseWrapper);

    await Promise.all([
      manager.updateUiPreferences(key, { volume: 0.4 } as UiPreferences),
      manager.updateUiPreferences(key, { muted: true } as UiPreferences),
      manager.updateUiPreferences(key, { balance: 0 } as UiPreferences),
    ]);

    const result = await manager.getUiPreferences(key);
    expect(result).toEqual({
      volume: 0.4,
      muted: true,
      balance: 0,
    });
  });

  it('replaces key data when override is true', async () => {
    const key = 'sidebar' as unknown as UiPreferencesKey;
    const database = createMockDatabase({
      [key]: {
        width: 240,
        collapsed: false,
      } as UiPreferences,
    });
    const manager = new UiPreferencesManager(database as unknown as DatabaseWrapper);

    await manager.updateUiPreferences(
      key,
      {
        collapsed: true,
      } as UiPreferences,
      true
    );

    const result = await manager.getUiPreferences(key);
    expect(result).toEqual({
      collapsed: true,
    });
  });
});

