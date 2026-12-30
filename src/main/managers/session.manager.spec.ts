import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionChannel } from '@shared/models/channels.model';
import {
  DisplayOrder,
  DisplayOrderPlacement,
  OrderableEntityType,
} from '@shared/models/display-order.model';
import { Scene } from '@shared/models/scene.model';
import { Playlist } from '@shared/models/playlist.model';
import {
  SessionData,
  SessionOrderContext,
  SessionRelativeDisplayOrderQuery,
} from '@shared/models/session.model';
import { DatabaseProvider } from '../database/database-provider';
import { combineImagesFromUrls } from '../utils/combine-images-from-urls';
import { DisplayOrderManager } from './display-order.manager';
import { PlaylistManager } from './playlist.manager';
import { SceneManager } from './scene.manager';
import { SessionManager } from './session.manager';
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
vi.mock('../utils/combine-images-from-urls', () => ({
  combineImagesFromUrls: vi.fn(),
}));
vi.mock('./scene.manager', () => ({
  SceneManager: {
    getInstance: vi.fn(),
  },
}));
vi.mock('./playlist.manager', () => ({
  PlaylistManager: {
    getInstance: vi.fn(),
  },
}));

describe('SessionManager', () => {
  beforeEach(() => {
    setupTestEnvironment();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('delegates relative session ordering through the IPC handler', async () => {
    const orderMap = new Map<string, DisplayOrder>();
    const displayOrderManager = {
      setRelativeDisplayOrder: vi.fn().mockResolvedValue(orderMap),
    } as unknown as DisplayOrderManager;
    const sessionManager = new SessionManager(
      {} as DatabaseProvider<SessionData>,
      displayOrderManager
    );
    const registerChannels = (
      sessionManager as unknown as { registerHandlers: () => void }
    ).registerHandlers.bind(sessionManager);
    registerChannels();

    const query: SessionRelativeDisplayOrderQuery = {
      entityId: 'session-2',
      anchorEntityId: 'session-1',
      placement: DisplayOrderPlacement.BEFORE,
      contextType: SessionOrderContext.Landing,
    };

    const result = await triggerIpcMainHandle<Map<string, DisplayOrder>>(
      SessionChannel.CHANGE_ORDER,
      query
    );

    expect(displayOrderManager.setRelativeDisplayOrder).toHaveBeenCalledWith(
      query,
      OrderableEntityType.Session,
      SessionOrderContext.Landing,
      undefined
    );
    expect(result).toBe(orderMap);
  });

  it('matches both session name and description case-insensitively in SearchFn', () => {
    const session: SessionData = {
      id: 's1',
      name: 'Session 04',
      description: 'Ambush in the Whispering Woods',
      scenes: [],
      order: 0,
      dateCreated: new Date(),
      dateUpdated: new Date(),
    };

    expect(SessionManager['SearchFn'](session, 'session 04')).toBe(true);
    expect(SessionManager['SearchFn'](session, 'WHISPERING')).toBe(true);
    expect(SessionManager['SearchFn'](session, 'castle')).toBe(false);
  });

  it('uses playlist fallback artwork for session collages and invalidates cache when images change', async () => {
    const session: SessionData = {
      id: 'session-1',
      name: 'Campaign Intro',
      scenes: [
        { sceneId: 'scene-own-img', order: 0 },
        { sceneId: 'scene-playlist-img', order: 1 },
      ],
      order: 0,
      dateCreated: new Date(),
      dateUpdated: new Date(),
    };

    let currentPlaylists: Playlist[] = [
      {
        id: 'playlist-1',
        name: 'Tavern Tunes',
        imageUrl: '/images/playlist-v1.jpg',
        tags: [],
        trackIds: [],
        order: 0,
        dateCreated: new Date(),
        dateUpdated: new Date(),
      },
    ];

    const scenes: Scene[] = [
      {
        id: 'scene-own-img',
        name: 'Road',
        imageUrl: '/images/scene-road.jpg',
        tags: [],
        playlistId: null,
        introTrackIds: [],
        ambience: [],
        stingers: [],
        order: 0,
        dateCreated: new Date(),
        dateUpdated: new Date(),
      },
      {
        id: 'scene-playlist-img',
        name: 'Tavern',
        imageUrl: undefined,
        tags: [],
        playlistId: 'playlist-1',
        introTrackIds: [],
        ambience: [],
        stingers: [],
        order: 1,
        dateCreated: new Date(),
        dateUpdated: new Date(),
      },
    ];

    const database = {
      getSome: vi.fn().mockResolvedValue([session]),
    } as unknown as DatabaseProvider<SessionData>;
    vi.mocked(SceneManager.getInstance).mockResolvedValue({
      getAll: vi.fn().mockResolvedValue(scenes),
    } as unknown as SceneManager);
    vi.mocked(PlaylistManager.getInstance).mockResolvedValue({
      getAll: vi.fn().mockImplementation(async () => currentPlaylists),
    } as unknown as PlaylistManager);
    vi.mocked(combineImagesFromUrls).mockImplementation(async (urls) =>
      `collage:${urls.join(',')}`
    );

    const sessionManager = new SessionManager(
      database,
      {} as DisplayOrderManager
    );
    (
      sessionManager as unknown as { registerHandlers: () => void }
    ).registerHandlers();

    const first = await triggerIpcMainHandle<Record<string, string | null>>(
      SessionChannel.GET_IMAGES,
      ['session-1']
    );
    expect(first['session-1']).toBe(
      'collage:/images/scene-road.jpg,/images/playlist-v1.jpg'
    );
    expect(combineImagesFromUrls).toHaveBeenCalledTimes(1);

    // Repeat with unchanged images -> served from cache
    const cached = await triggerIpcMainHandle<Record<string, string | null>>(
      SessionChannel.GET_IMAGES,
      ['session-1']
    );
    expect(cached['session-1']).toBe(
      'collage:/images/scene-road.jpg,/images/playlist-v1.jpg'
    );
    expect(combineImagesFromUrls).toHaveBeenCalledTimes(1);

    // Update playlist cover -> bypasses stale cache automatically
    currentPlaylists = [
      { ...currentPlaylists[0], imageUrl: '/images/playlist-v2.jpg' },
    ];
    const updated = await triggerIpcMainHandle<Record<string, string | null>>(
      SessionChannel.GET_IMAGES,
      ['session-1']
    );
    expect(updated['session-1']).toBe(
      'collage:/images/scene-road.jpg,/images/playlist-v2.jpg'
    );
    expect(combineImagesFromUrls).toHaveBeenCalledTimes(2);
  });
});
