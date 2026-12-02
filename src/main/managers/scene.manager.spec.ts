import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SceneChannel } from '@shared/models/channels.model';
import { SortDirection } from '@shared/models/common.model';
import {
  DisplayOrder,
  DisplayOrderPlacement,
  OrderableEntityType,
} from '@shared/models/display-order.model';
import {
  Scene,
  SceneOrderContext,
  ScenesRelativeDisplayOrderQuery,
} from '@shared/models/scene.model';
import { DatabaseProvider } from '../database/database-provider';
import {
  mockDatabase,
  mockDatabaseInstance,
} from '../testing/mocks/mock-database';
import { ImageManager } from './image.manager';
import { DisplayOrderManager } from './display-order.manager';
import { SceneManager } from './scene.manager';
import { SoundEffectManager } from './sound-effect.manager';
import { setupTestEnvironment, triggerIpcMainHandle } from '../testing/setup';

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

describe('SceneManager', () => {
  beforeEach(() => {
    setupTestEnvironment();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('delegates relative scene ordering through the IPC handler', async () => {
    const orderMap = new Map<string, DisplayOrder>();
    const displayOrderManager = {
      setRelativeDisplayOrder: vi.fn().mockResolvedValue(orderMap),
    } as unknown as DisplayOrderManager;
    const sceneManager = new SceneManager(
      {} as DatabaseProvider<Scene>,
      {} as SoundEffectManager,
      {} as ImageManager,
      displayOrderManager
    );
    const registerChannels = (
      sceneManager as unknown as { registerChannels: () => void }
    ).registerChannels.bind(sceneManager);
    registerChannels();

    const query: ScenesRelativeDisplayOrderQuery = {
      entityId: 'scene-2',
      anchorEntityId: 'scene-1',
      placement: DisplayOrderPlacement.BEFORE,
      contextType: SceneOrderContext.Landing,
    };

    const result = await triggerIpcMainHandle<Map<string, DisplayOrder>>(
      SceneChannel.CHANGE_ORDER,
      query
    );

    expect(displayOrderManager.setRelativeDisplayOrder).toHaveBeenCalledWith(
      query,
      OrderableEntityType.Scene,
      SceneOrderContext.Landing,
      undefined
    );
    expect(result).toBe(orderMap);
  });

  it('deletes scene image and cleans up session scene references on deleteById', async () => {
    const existingScene: Scene = {
      id: 'scene-1',
      name: 'Tavern',
      imageUrl: '/test-path/Images/scene/tavern.jpg',
      tags: [],
      playlistId: null,
      introTrackIds: [],
      ambience: [],
      stingers: [],
      order: 0,
      dateCreated: new Date(),
      dateUpdated: new Date(),
    };

    const databaseProvider = {
      getBy: vi.fn().mockResolvedValue(existingScene),
      deleteOne: vi.fn().mockResolvedValue(true),
    } as unknown as DatabaseProvider<Scene>;
    const imageManager = {
      deleteImage: vi.fn().mockResolvedValue(undefined),
    } as unknown as ImageManager;
    const displayOrderManager = {
      removeFromCollection: vi.fn().mockResolvedValue(undefined),
    } as unknown as DisplayOrderManager;

    const sessions = [
      {
        id: 'session-1',
        name: 'Session One',
        scenes: [
          { sceneId: 'scene-1', order: 0 },
          { sceneId: 'scene-2', order: 1 },
        ],
      },
      {
        id: 'session-2',
        name: 'Session Two',
        scenes: [{ sceneId: 'scene-3', order: 0 }],
      },
    ];
    mockDatabaseInstance.readTable.mockImplementation((table: string) =>
      table === 'sessions' ? sessions : []
    );

    const sceneManager = new SceneManager(
      databaseProvider,
      {} as SoundEffectManager,
      imageManager,
      displayOrderManager
    );

    const result = await sceneManager.deleteById('scene-1');

    expect(result).toBe(true);
    expect(imageManager.deleteImage).toHaveBeenCalledWith(
      '/test-path/Images/scene/tavern.jpg'
    );
    expect(displayOrderManager.removeFromCollection).toHaveBeenCalledWith(
      'scene-1',
      OrderableEntityType.Scene,
      SceneOrderContext.Landing
    );
    expect(mockDatabaseInstance.updateTable).toHaveBeenCalledWith('sessions', [
      expect.objectContaining({
        id: 'session-1',
        scenes: [{ sceneId: 'scene-2', order: 0 }],
      }),
      sessions[1],
    ]);
  });

  it('sorts scenes by name, order, dateCreated, and dateUpdated', () => {
    const sceneA: Scene = {
      id: 'a',
      name: 'Alpha',
      tags: [],
      playlistId: null,
      introTrackIds: [],
      ambience: [],
      stingers: [],
      order: 2,
      dateCreated: new Date('2026-01-02T00:00:00Z'),
      dateUpdated: '2026-01-05T00:00:00Z' as unknown as Date,
    };
    const sceneB: Scene = {
      id: 'b',
      name: 'beta',
      tags: [],
      playlistId: null,
      introTrackIds: [],
      ambience: [],
      stingers: [],
      order: 1,
      dateCreated: new Date('2026-01-01T00:00:00Z'),
      dateUpdated: new Date('2026-01-10T00:00:00Z'),
    };

    expect(
      SceneManager.sortScenes(sceneA, sceneB, 'name', SortDirection.ASC)
    ).toBeLessThan(0);
    expect(
      SceneManager.sortScenes(sceneA, sceneB, 'order', SortDirection.ASC)
    ).toBeGreaterThan(0);
    expect(
      SceneManager.sortScenes(sceneA, sceneB, 'dateCreated', SortDirection.ASC)
    ).toBeGreaterThan(0);
    expect(
      SceneManager.sortScenes(sceneA, sceneB, 'dateUpdated', SortDirection.DESC)
    ).toBeGreaterThan(0);
  });
});
