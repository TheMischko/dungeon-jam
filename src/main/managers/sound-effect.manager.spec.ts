import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundEffectChannel } from '@shared/models/channels.model';
import {
  OrderableEntityType,
} from '@shared/models/display-order.model';
import {
  SoundEffect,
  SoundEffectContextType,
} from '@shared/models/sound-effect.model';
import { DatabaseProvider } from '../database/database-provider';
import { GetSomeMatch } from '../database/database-provider.model';
import {
  mockDatabase,
  mockDatabaseInstance,
} from '../testing/mocks/mock-database';
import { mockTagData } from '../testing/mocks/mock-tag';
import {
  mockTagsManager,
  mockTagsManagerInstance,
} from '../testing/mocks/mock-tags-manager';
import { setupTestEnvironment, triggerIpcMainHandle } from '../testing/setup';
import { DisplayOrderManager } from './display-order.manager';
import { SoundEffectManager } from './sound-effect.manager';

const mockElectron = vi.hoisted(() => ({
  app: {
    getPath: vi.fn(() => '/test-path'),
  },
  ipcMain: {
    handle: vi.fn(),
  },
}));

vi.mock('electron', () => mockElectron);
vi.mock('./../database/database', () => mockDatabase);
vi.mock('./tags.manager', () => mockTagsManager);

describe('SoundEffectManager', () => {
  beforeEach(() => {
    setupTestEnvironment();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('matches sound effect tag titles by case-insensitive substring via EXACT id lookup', async () => {
    const tag = mockTagData({ id: 'tag-thunder', title: 'Heavy Thunder' });
    mockTagsManagerInstance.getSubset.mockResolvedValue([tag]);

    const sfx: SoundEffect = {
      id: 'sfx-1',
      name: 'Rain Loop',
      url: '/audio/rain.mp3',
      duration: 30,
      tags: [tag.id],
    };

    await expect(
      SoundEffectManager['searchFn'](sfx, 'thunder')
    ).resolves.toBe(true);
    expect(mockTagsManagerInstance.getSubset).toHaveBeenCalledWith(
      'id',
      [tag.id],
      { match: GetSomeMatch.EXACT }
    );
    await expect(
      SoundEffectManager['searchFn'](sfx, 'campfire')
    ).resolves.toBe(false);
  });

  it('removes deleted sound effect from Scene.ambience and Scene.stingers on DELETE', async () => {
    const database = {
      deleteOne: vi.fn().mockResolvedValue(true),
    } as unknown as DatabaseProvider<SoundEffect>;
    const displayOrderManager = {
      removeFromCollection: vi.fn().mockResolvedValue(undefined),
    } as unknown as DisplayOrderManager;

    const scenes = [
      {
        id: 'scene-1',
        ambience: [
          { soundEffectId: 'sfx-del', volume: 0.6 },
          { soundEffectId: 'sfx-keep', volume: 0.4 },
        ],
        stingers: [{ soundEffectId: 'sfx-del', volume: 0.9 }],
      },
      {
        id: 'scene-2',
        ambience: [{ soundEffectId: 'sfx-keep', volume: 0.5 }],
        stingers: [],
      },
    ];
    mockDatabaseInstance.readTable.mockImplementation((table: string) =>
      table === 'scenes' ? scenes : []
    );

    const manager = new SoundEffectManager(database, displayOrderManager);
    (
      manager as unknown as { registerIpcHandlers: () => void }
    ).registerIpcHandlers();

    const deleted = await triggerIpcMainHandle<boolean>(
      SoundEffectChannel.DELETE,
      'sfx-del'
    );

    expect(deleted).toBe(true);
    expect(displayOrderManager.removeFromCollection).toHaveBeenCalledWith(
      'sfx-del',
      OrderableEntityType.SoundEffect,
      SoundEffectContextType.Landing
    );
    expect(mockDatabaseInstance.updateTable).toHaveBeenCalledWith('scenes', [
      expect.objectContaining({
        id: 'scene-1',
        ambience: [{ soundEffectId: 'sfx-keep', volume: 0.4 }],
        stingers: [],
      }),
      scenes[1],
    ]);
  });
});
