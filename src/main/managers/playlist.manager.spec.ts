import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockElectron } from '../testing/mocks/mock-electron';
import {
  mockDatabase,
  mockDatabaseInstance,
} from '../testing/mocks/mock-database';
import { setupTestEnvironment, triggerIpcMainHandle } from '../testing/setup';
import { PlaylistChannel } from '@shared/models/channels.model';
import { PlaylistManager } from './playlist.manager';
import { mockPlaylist } from '../testing/mocks/mock-playlist.data';
import { SortDirection } from '@shared/models/common.model';
import { DatabaseProvider } from '../database/database-provider';
import { DatabaseProviderCreator } from '../database/database-provider-creator';
import { Playlist, PlaylistOrderContext } from '@shared/models/playlist.model';
import {
  DisplayOrder,
  DisplayOrderPlacement,
  OrderableEntityType,
} from '@shared/models/display-order.model';
import { SyncEntityType } from '@shared/models/entity-sync.model';
import { EntitySyncManager } from './entity-sync.manager';
import { DisplayOrderManager } from './display-order.manager';
import { mockIpcMainEvent } from '../testing/mocks/mock-ipc-event.data';
import { PlaylistHelper } from '../utils/playlist-helper';
import { TagsManager } from './tags.manager';
import { mockTagData } from '../testing/mocks/mock-tag';

vi.mock('electron', () => mockElectron);
vi.mock('./../database/database', () => mockDatabase);
vi.mock('../database/database-provider-creator');
vi.mock('./tags.manager', () => ({
  TagsManager: { getInstance: vi.fn() },
}));
vi.mock('./entity-sync.manager', () => ({
  EntitySyncManager: { getInstance: vi.fn() },
}));
vi.mock('./display-order.manager', () => ({
  DisplayOrderManager: { getInstance: vi.fn() },
}));
vi.mock('./image.manager', () => ({
  ImageEntityType: { PLAYLIST: 'playlist' },
  ImageManager: {
    getInstance: vi.fn().mockResolvedValue({
      processAndSaveImage: vi.fn().mockImplementation((url) => Promise.resolve(url)),
      deleteImage: vi.fn().mockResolvedValue(true),
    }),
  },
}));

describe('PlaylistManager', () => {
  let playlistManager: PlaylistManager;
  let mockPlaylistProvider: any;
  let entitySyncManager: Pick<EntitySyncManager, 'emitSyncEvent'>;
  let displayOrderManager: Pick<
    DisplayOrderManager,
    | 'getOrderMap'
    | 'getOrderedEntityIds'
    | 'appendEntity'
    | 'repairCollection'
    | 'removeFromCollection'
    | 'deleteCollection'
    | 'setDisplayOrder'
    | 'setRelativeDisplayOrder'
  >;

  beforeEach(async () => {
    setupTestEnvironment();
    PlaylistManager.__resetForTests();
    entitySyncManager = { emitSyncEvent: vi.fn() };
    displayOrderManager = {
      getOrderMap: vi.fn().mockResolvedValue(new Map()),
      getOrderedEntityIds: vi.fn().mockResolvedValue([]),
      appendEntity: vi.fn().mockResolvedValue(undefined),
      repairCollection: vi.fn().mockResolvedValue(new Map()),
      removeFromCollection: vi.fn().mockResolvedValue(undefined),
      deleteCollection: vi.fn().mockResolvedValue(undefined),
      setDisplayOrder: vi.fn().mockResolvedValue(undefined),
      setRelativeDisplayOrder: vi.fn().mockResolvedValue(new Map()),
    };
    vi.mocked(EntitySyncManager.getInstance).mockResolvedValue(
      entitySyncManager as EntitySyncManager,
    );
    vi.mocked(DisplayOrderManager.getInstance).mockResolvedValue(
      displayOrderManager as DisplayOrderManager,
    );

    mockPlaylistProvider = {
      getAll: vi.fn().mockResolvedValue([]),
      getBy: vi.fn().mockResolvedValue(null),
      getById: vi.fn().mockResolvedValue(null),
      getSome: vi.fn().mockResolvedValue([]),
      getMatching: vi.fn().mockResolvedValue([]),
      create: vi
        .fn()
        .mockImplementation((data) =>
          Promise.resolve({ ...data, id: data.id || 'generated-id' }),
        ),
      createMultiple: vi
        .fn()
        .mockImplementation((data) => Promise.resolve(data)),
      replaceRecord: vi
        .fn()
        .mockImplementation((data) => Promise.resolve(data)),
      deleteOne: vi.fn().mockResolvedValue(true),
      deleteMultiple: vi.fn().mockResolvedValue(true),
    };

    vi.mocked(DatabaseProviderCreator.create).mockReturnValue({
      setTable: vi.fn().mockReturnThis(),
      setIdColumn: vi.fn().mockReturnThis(),
      setSort: vi.fn().mockReturnThis(),
      setSearch: vi.fn().mockReturnThis(),
      setFilter: vi.fn().mockReturnThis(),
      complete: vi
        .fn()
        .mockResolvedValue(mockPlaylistProvider as DatabaseProvider<Playlist>),
    } as any);

    playlistManager = await PlaylistManager.getInstance();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should return the same instance on multiple calls', async () => {
    const instanceA = await PlaylistManager.getInstance();
    const instanceB = await PlaylistManager.getInstance();
    expect(instanceA).toBe(instanceB);
  });

  it('should register all IPC channels on getInstance', async () => {
    const channels = [
      PlaylistChannel.GET_ALL,
      PlaylistChannel.GET_BY_ID,
      PlaylistChannel.INSERT,
      PlaylistChannel.ADD_TRACKS,
      PlaylistChannel.UPDATE,
    ];

    channels.forEach((channel) => {
      expect(vi.mocked(mockElectron.ipcMain.handle)).toHaveBeenCalledWith(
        channel,
        expect.any(Function),
      );
    });
  });

  describe('IPC Handlers', () => {
    it('should handle GET_ALL through IPC with filter and sort', async () => {
      const playlists = [mockPlaylist(), mockPlaylist()];
      mockPlaylistProvider.getAll.mockResolvedValue(playlists);

      const result = (await triggerIpcMainHandle(PlaylistChannel.GET_ALL, {
        filter: 'test',
        sortBy: 'name',
        sortDirection: SortDirection.ASC,
      })) as Playlist[];

      expect(mockPlaylistProvider.getAll).toHaveBeenCalledWith({
        filter: 'test',
        sortBy: 'name',
        sortDirection: SortDirection.ASC,
      });
      expect(result).toEqual(playlists);
    });

    it('should handle GET_BY_ID through IPC', async () => {
      const playlist = mockPlaylist({ id: 'playlist-123' });
      mockPlaylistProvider.getBy.mockResolvedValue(playlist);

      const result = (await triggerIpcMainHandle(
        PlaylistChannel.GET_BY_ID,
        'playlist-123',
      )) as Playlist | null;

      expect(mockPlaylistProvider.getBy).toHaveBeenCalledWith(
        'id',
        'playlist-123',
      );
      expect(result).toEqual(playlist);
    });

    it('should handle INSERT through IPC', async () => {
      mockPlaylistProvider.getAll.mockResolvedValue([]);
      const newPlaylist = mockPlaylist({ order: 0 });
      mockPlaylistProvider.create.mockResolvedValue(newPlaylist);

      const result = (await triggerIpcMainHandle(PlaylistChannel.INSERT, {
        name: 'New Playlist',
        description: 'Test',
        imageUrl: 'http://example.com/img.jpg',
        tags: [{ id: 'tag-1', name: 'Rock' }],
      })) as Playlist;

      expect(mockPlaylistProvider.create).toHaveBeenCalled();
      const createCall = vi.mocked(mockPlaylistProvider.create).mock
        .calls[0][0];
      expect(createCall.name).toBe('New Playlist');
      expect(createCall.trackIds).toEqual([]);
      expect(createCall.order).toBe(0);
      expect(result).toEqual(newPlaylist);
    });

    it('should handle ADD_TRACKS through IPC', async () => {
      const playlist = mockPlaylist({
        id: 'playlist-1',
        trackIds: ['track-1'],
      });
      mockDatabaseInstance.readTable.mockReturnValue([playlist]);

      const result = (await triggerIpcMainHandle(PlaylistChannel.ADD_TRACKS, {
        'playlist-1': ['track-2', 'track-3'],
      })) as Map<string, Playlist>;

      expect(mockDatabaseInstance.updateTable).toHaveBeenCalledWith(
        'playlists',
        expect.any(Array),
      );
      expect(result.size).toBe(1);
      expect(result.get('playlist-1')?.trackIds).toContain('track-2');
    });

    it('should handle UPDATE through IPC', async () => {
      const playlist = mockPlaylist({
        id: 'playlist-1',
        name: 'Old Name',
        tags: ['tag-1'],
      });
      const updatedPlaylist = {
        ...playlist,
        name: 'New Name',
        tags: ['tag-1', 'tag-2'],
      };
      mockPlaylistProvider.getBy
        .mockResolvedValueOnce(playlist)
        .mockResolvedValueOnce(updatedPlaylist);
      mockPlaylistProvider.replaceRecord.mockResolvedValue(updatedPlaylist);

      const result = (await triggerIpcMainHandle(PlaylistChannel.UPDATE, {
        id: 'playlist-1',
        name: 'New Name',
        tagsAdded: ['tag-2'],
      })) as Playlist;

      expect(result.name).toBe('New Name');
      expect(result.tags).toContain('tag-2');
    });
  });

  describe('insert', () => {
    it('should create a new playlist with order based on existing count', async () => {
      const existingPlaylists = [mockPlaylist(), mockPlaylist()];
      mockPlaylistProvider.getAll.mockResolvedValue(existingPlaylists);

      await triggerIpcMainHandle(PlaylistChannel.INSERT, {
        name: 'New Playlist',
        description: 'Test',
        tags: [],
      });

      const createCall = vi.mocked(mockPlaylistProvider.create).mock
        .calls[0][0];
      expect(createCall.name).toBe('New Playlist');
      expect(createCall.trackIds).toEqual([]);
      expect(createCall.order).toBe(2);
      expect(createCall.id).toBeDefined();
    });
  });

  describe('addTracks', () => {
    it('should add new tracks and filter duplicates', async () => {
      const playlistId = 'playlist-1';
      const playlist = mockPlaylist({
        id: playlistId,
        trackIds: ['track-1', 'track-2'],
      });
      mockDatabaseInstance.readTable.mockReturnValue([playlist]);

      const result = (await triggerIpcMainHandle(PlaylistChannel.ADD_TRACKS, {
        [playlistId]: ['track-2', 'track-3', 'track-3'],
      })) as Map<string, Playlist>;

      expect(result.get(playlistId)?.trackIds).toEqual([
        'track-1',
        'track-2',
        'track-3',
      ]);
    });

    it('should return empty Map when no playlists exist', async () => {
      mockDatabaseInstance.readTable.mockReturnValue(null);

      const result = (await triggerIpcMainHandle(PlaylistChannel.ADD_TRACKS, {
        'playlist-1': ['track-1'],
      })) as Map<string, Playlist>;

      expect(result.size).toBe(0);
    });

    it('should handle multiple playlists in one operation', async () => {
      const playlist1 = mockPlaylist({
        id: 'playlist-1',
        trackIds: ['track-1'],
      });
      const playlist2 = mockPlaylist({
        id: 'playlist-2',
        trackIds: ['track-2'],
      });

      mockDatabaseInstance.readTable.mockReturnValue([playlist1, playlist2]);

      const result = (await triggerIpcMainHandle(PlaylistChannel.ADD_TRACKS, {
        'playlist-1': ['track-3'],
        'playlist-2': ['track-4'],
      })) as Map<string, Playlist>;

      expect(result.size).toBe(2);
      expect(result.get('playlist-1')?.trackIds).toContain('track-3');
      expect(result.get('playlist-2')?.trackIds).toContain('track-4');
    });
  });

  describe('update', () => {
    it('should update playlist with name, tags, and tracks', async () => {
      const playlist = mockPlaylist({
        id: 'playlist-1',
        name: 'Old Name',
        tags: ['tag-1', 'tag-2'],
        trackIds: ['track-1', 'track-2'],
      });
      const updatedPlaylist = {
        ...playlist,
        name: 'New Name',
        tags: ['tag-1', 'tag-3'],
        trackIds: ['track-1', 'track-3'],
      };
      mockPlaylistProvider.getBy
        .mockResolvedValueOnce(playlist)
        .mockResolvedValueOnce(updatedPlaylist);
      mockPlaylistProvider.replaceRecord.mockResolvedValue(updatedPlaylist);

      const result = (await triggerIpcMainHandle(PlaylistChannel.UPDATE, {
        id: 'playlist-1',
        name: 'New Name',
        tagsAdded: ['tag-3'],
        tagsRemoved: ['tag-2'],
        tracksAdded: ['track-3'],
        tracksRemoved: ['track-2'],
      })) as Playlist;

      expect(result).toEqual(updatedPlaylist);
      expect(mockPlaylistProvider.replaceRecord).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'New Name' }),
      );
    });

    it('should remove parent ownership when parentPlaylistId is set to null', async () => {
      const parentPlaylist = mockPlaylist({
        id: 'parent-1',
        name: 'Parent Playlist',
        childrenIds: ['child-1'],
      });
      const childPlaylist = mockPlaylist({
        id: 'child-1',
        name: 'Child Playlist',
        ownershipId: 'parent-1',
      });

      mockPlaylistProvider.getBy.mockImplementation(async (field: string, value: string) => {
        if (value === 'child-1') return childPlaylist;
        if (value === 'parent-1') return parentPlaylist;
        return null;
      });
      mockPlaylistProvider.getById.mockImplementation(async (id: string) => {
        if (id === 'child-1') return childPlaylist;
        if (id === 'parent-1') return parentPlaylist;
        return null;
      });
      mockPlaylistProvider.getAll.mockResolvedValue([parentPlaylist, childPlaylist]);

      await triggerIpcMainHandle(PlaylistChannel.UPDATE, {
        id: 'child-1',
        parentPlaylistId: null,
      });

      // Verify that the child's ownershipId is cleared and parent's childrenIds is filtered
      expect(mockPlaylistProvider.replaceRecord).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'child-1' }),
      );
      expect(mockPlaylistProvider.replaceRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'parent-1',
          childrenIds: [],
        }),
      );
    });

    it('should throw error when playlist ID is missing', async () => {
      await expect(
        triggerIpcMainHandle(PlaylistChannel.UPDATE, {
          name: 'New Name',
        }),
      ).rejects.toThrow('Playlist ID is required for update.');
    });

    it('should throw error when playlist not found', async () => {
      mockPlaylistProvider.getBy.mockResolvedValue(null);

      await expect(
        triggerIpcMainHandle(PlaylistChannel.UPDATE, {
          id: 'nonexistent-id',
          name: 'New Name',
        }),
      ).rejects.toThrow('Playlist with ID nonexistent-id not found');
    });

    it('should preserve unmodified fields', async () => {
      const playlist = mockPlaylist({
        id: 'playlist-1',
        name: 'Original Name',
        description: 'Original Description',
        order: 5,
      });
      mockPlaylistProvider.getBy.mockResolvedValue(playlist);
      mockPlaylistProvider.replaceRecord.mockResolvedValue({
        ...playlist,
        name: 'Updated Name',
      });

      const result = (await triggerIpcMainHandle(PlaylistChannel.UPDATE, {
        id: 'playlist-1',
        name: 'Updated Name',
      })) as Playlist;

      expect(result.description).toBe('Original Description');
      expect(result.order).toBe(5);
    });
  });

  describe('delete', () => {
    it('should clear ownershipId on children when parent playlist is deleted', async () => {
      const parentPlaylist = mockPlaylist({
        id: 'parent-1',
        name: 'Parent Playlist',
        childrenIds: ['child-1'],
      });
      const childPlaylist = mockPlaylist({
        id: 'child-1',
        name: 'Child Playlist',
        ownershipId: 'parent-1',
      });

      mockPlaylistProvider.getBy.mockResolvedValue(parentPlaylist);
      mockPlaylistProvider.getById.mockResolvedValue(parentPlaylist);
      mockPlaylistProvider.getAll.mockResolvedValue([parentPlaylist, childPlaylist]);

      await playlistManager.delete('parent-1');

      // Verify that child playlist record was updated to remove ownershipId
      expect(mockPlaylistProvider.replaceRecord).toHaveBeenCalledWith(
        expect.not.objectContaining({ ownershipId: 'parent-1' }),
      );
      expect(mockPlaylistProvider.deleteOne).toHaveBeenCalledWith('id', 'parent-1');
    });

    it('cleans up Landing and Parent DisplayOrder records on delete', async () => {
      const displayOrderManager = (playlistManager as any).displayOrderManager;
      const removeSpy = vi
        .spyOn(displayOrderManager, 'removeFromCollection')
        .mockResolvedValue(undefined);
      const deleteCollectionSpy = vi
        .spyOn(displayOrderManager, 'deleteCollection')
        .mockResolvedValue(undefined);

      const parentPlaylist = mockPlaylist({
        id: 'parent-1',
        childrenIds: ['mid-1'],
      });
      const midPlaylist = mockPlaylist({
        id: 'mid-1',
        ownershipId: 'parent-1',
        childrenIds: ['leaf-1'],
      });
      const leafPlaylist = mockPlaylist({
        id: 'leaf-1',
        ownershipId: 'mid-1',
      });

      mockPlaylistProvider.getBy.mockResolvedValue(midPlaylist);
      mockPlaylistProvider.getAll.mockResolvedValue([
        parentPlaylist,
        midPlaylist,
        leafPlaylist,
      ]);

      await playlistManager.delete('mid-1');

      expect(removeSpy).toHaveBeenCalledWith(
        'mid-1',
        OrderableEntityType.Playlist,
        PlaylistOrderContext.Landing
      );
      expect(removeSpy).toHaveBeenCalledWith(
        'mid-1',
        OrderableEntityType.Playlist,
        PlaylistOrderContext.Parent,
        'parent-1'
      );
      expect(deleteCollectionSpy).toHaveBeenCalledWith(
        OrderableEntityType.Playlist,
        PlaylistOrderContext.Parent,
        'mid-1'
      );
    });

    it('clears playlistId on referencing scenes when playlist is deleted', async () => {
      const playlist = mockPlaylist({ id: 'playlist-del' });
      mockPlaylistProvider.getBy.mockResolvedValue(playlist);
      mockPlaylistProvider.getAll.mockResolvedValue([playlist]);

      const scenes = [
        { id: 'scene-1', name: 'Tavern', playlistId: 'playlist-del' },
        { id: 'scene-2', name: 'Forest', playlistId: 'playlist-other' },
      ];
      mockDatabaseInstance.readTable.mockImplementation((table: string) =>
        table === 'scenes' ? scenes : []
      );

      await playlistManager.delete('playlist-del');

      expect(mockDatabaseInstance.updateTable).toHaveBeenCalledWith('scenes', [
        expect.objectContaining({ id: 'scene-1', playlistId: null }),
        expect.objectContaining({ id: 'scene-2', playlistId: 'playlist-other' }),
      ]);
    });
  });

  describe('cycles and reparenting DisplayOrder', () => {
    it('rejects self-parent and descendant-as-parent cycles in update', async () => {
      const playlistA = mockPlaylist({
        id: 'playlist-a',
        childrenIds: ['playlist-b'],
      });
      const playlistB = mockPlaylist({
        id: 'playlist-b',
        ownershipId: 'playlist-a',
        childrenIds: ['playlist-c'],
      });
      const playlistC = mockPlaylist({
        id: 'playlist-c',
        ownershipId: 'playlist-b',
      });

      mockPlaylistProvider.getBy.mockImplementation(
        async (_col: string, id: string) =>
          [playlistA, playlistB, playlistC].find((p) => p.id === id) ?? null
      );
      mockPlaylistProvider.getAll.mockResolvedValue([
        playlistA,
        playlistB,
        playlistC,
      ]);

      await expect(
        playlistManager.update({
          id: 'playlist-a',
          parentPlaylistId: 'playlist-a',
        })
      ).rejects.toThrow('Playlist cannot be its own parent.');

      await expect(
        playlistManager.update({
          id: 'playlist-a',
          parentPlaylistId: 'playlist-c',
        })
      ).rejects.toThrow('Cannot set a descendant playlist as parent.');
    });

    it('updates old and new Parent DisplayOrder contexts when reparenting', async () => {
      const displayOrderManager = (playlistManager as any).displayOrderManager;
      const removeSpy = vi
        .spyOn(displayOrderManager, 'removeFromCollection')
        .mockResolvedValue(undefined);
      const appendSpy = vi
        .spyOn(displayOrderManager, 'appendEntity')
        .mockResolvedValue(undefined);
      vi.spyOn(displayOrderManager, 'getOrderedEntityIds').mockResolvedValue([]);

      const oldParent = mockPlaylist({
        id: 'parent-old',
        childrenIds: ['child-1'],
      });
      const newParent = mockPlaylist({
        id: 'parent-new',
        childrenIds: [],
      });
      const child = mockPlaylist({
        id: 'child-1',
        ownershipId: 'parent-old',
      });

      mockPlaylistProvider.getBy.mockImplementation(
        async (_col: string, id: string) =>
          [oldParent, newParent, child].find((p) => p.id === id) ?? null
      );
      mockPlaylistProvider.getAll.mockResolvedValue([
        oldParent,
        newParent,
        child,
      ]);

      await playlistManager.update({
        id: 'child-1',
        parentPlaylistId: 'parent-new',
      });

      expect(removeSpy).toHaveBeenCalledWith(
        'child-1',
        OrderableEntityType.Playlist,
        PlaylistOrderContext.Parent,
        'parent-old'
      );
      expect(appendSpy).toHaveBeenCalledWith(
        'child-1',
        OrderableEntityType.Playlist,
        PlaylistOrderContext.Parent,
        'parent-new'
      );
    });

    it('PlaylistHelper.addOwnershipToPlaylists terminates on cyclic data', async () => {
      const a = mockPlaylist({ id: 'a', childrenIds: ['b'] });
      const b = mockPlaylist({ id: 'b', childrenIds: ['a'] });

      const result = await PlaylistHelper.getPlaylistsWithOwnership([a, b]);
      expect(result).toHaveLength(2);
    });
  });

  describe('entity synchronization', () => {
    const processId = 42;

    it.each([
      { channel: PlaylistChannel.INSERT, query: { name: 'New playlist', tags: [] } },
      { channel: PlaylistChannel.UPDATE, query: { id: 'playlist-1', name: 'Renamed' } },
      { channel: PlaylistChannel.DELETE, query: 'playlist-1' },
      {
        channel: PlaylistChannel.CHANGE_RELATIVE_ORDER,
        query: {
          entityId: 'playlist-1',
          placement: DisplayOrderPlacement.BEFORE,
          contextType: PlaylistOrderContext.Landing,
        },
      },
    ])('emits a root event with the sender ID through $channel', async ({ channel, query }) => {
      mockPlaylistProvider.getBy.mockResolvedValue(mockPlaylist({ id: 'playlist-1' }));
      const handler = vi.mocked(mockElectron.ipcMain.handle).mock.calls
        .find(([registeredChannel]) => registeredChannel === channel)?.[1];
      if (!handler) {
        throw new Error(`Missing IPC handler for ${channel}`);
      }

      await handler(mockIpcMainEvent({ processId }), query);

      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledExactlyOnceWith(
        {
          entityType: SyncEntityType.Playlist,
          change: channel === PlaylistChannel.CHANGE_RELATIVE_ORDER ? 'reordered' : 'updated',
          contextId: undefined,
        },
        processId,
      );
    });

    it('emits parent and root updates when creating a child', async () => {
      const parent = mockPlaylist({ id: 'parent-1', childrenIds: [] });
      const child = mockPlaylist({ id: 'child-1', ownershipId: parent.id });
      mockPlaylistProvider.create.mockResolvedValue(child);
      mockPlaylistProvider.getBy
        .mockResolvedValueOnce(parent)
        .mockResolvedValueOnce(child);

      await playlistManager.insert(
        { name: 'Child', tags: [], parentPlaylistId: parent.id },
        mockIpcMainEvent({ processId }),
      );

      expect(displayOrderManager.appendEntity).toHaveBeenCalledTimes(2);
      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledWith(
        { entityType: SyncEntityType.Playlist, change: 'updated', contextId: parent.id },
        processId,
      );
      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledWith(
        { entityType: SyncEntityType.Playlist, change: 'updated', contextId: undefined },
        processId,
      );
    });

    it('emits parent and root updates when deleting a child', async () => {
      const parent = mockPlaylist({ id: 'parent-1', childrenIds: ['child-1'] });
      const child = mockPlaylist({ id: 'child-1', ownershipId: parent.id });
      mockPlaylistProvider.getBy.mockResolvedValue(child);
      mockPlaylistProvider.getAll.mockResolvedValue([parent, child]);

      await playlistManager.delete(child.id, mockIpcMainEvent({ processId }));

      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledWith(
        { entityType: SyncEntityType.Playlist, change: 'updated', contextId: parent.id },
        processId,
      );
      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledWith(
        { entityType: SyncEntityType.Playlist, change: 'updated', contextId: undefined },
        processId,
      );
    });

    it('broadcasts updates without excluding a sender for backend callers', async () => {
      mockPlaylistProvider.getBy.mockResolvedValue(mockPlaylist());

      await playlistManager.update({ id: 'playlist-1', name: 'Renamed' });

      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledExactlyOnceWith(
        { entityType: SyncEntityType.Playlist, change: 'updated', contextId: undefined },
        undefined,
      );
    });

    it('notifies both parents and preserves the sender when moving a child', async () => {
      const oldParent = mockPlaylist({ id: 'old-parent', childrenIds: ['child-1'] });
      const newParent = mockPlaylist({ id: 'new-parent', childrenIds: [] });
      const child = mockPlaylist({ id: 'child-1', ownershipId: oldParent.id });
      mockPlaylistProvider.getAll.mockResolvedValue([oldParent, newParent, child]);
      mockPlaylistProvider.getBy
        .mockResolvedValueOnce(child)
        .mockResolvedValueOnce(newParent)
        .mockResolvedValueOnce(child)
        .mockResolvedValueOnce({ ...child, ownershipId: newParent.id });

      await playlistManager.update(
        { id: child.id, parentPlaylistId: newParent.id },
        mockIpcMainEvent({ processId }),
      );

      for (const contextId of [oldParent.id, newParent.id, undefined]) {
        expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledWith(
          { entityType: SyncEntityType.Playlist, change: 'updated', contextId },
          processId,
        );
      }
    });

    it('returns the new order map and emits the parent reorder context', async () => {
      const orderMap = new Map<string, DisplayOrder>();
      vi.mocked(displayOrderManager.setRelativeDisplayOrder).mockResolvedValue(orderMap);

      const result = await playlistManager.changePlaylistRelativeOrder(
        {
          entityId: 'child-1',
          placement: DisplayOrderPlacement.AFTER,
          contextType: PlaylistOrderContext.Parent,
          contextId: 'parent-1',
        },
        mockIpcMainEvent({ processId }),
      );

      expect(result).toBe(orderMap);
      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledExactlyOnceWith(
        { entityType: SyncEntityType.Playlist, change: 'reordered', contextId: 'parent-1' },
        processId,
      );
    });

    it('waits for the update write before emitting', async () => {
      const playlist = mockPlaylist({ id: 'playlist-1' });
      mockPlaylistProvider.getBy.mockResolvedValue(playlist);
      let finishWrite: (playlist: Playlist) => void = () => {
        throw new Error('Write has not started');
      };
      mockPlaylistProvider.replaceRecord.mockReturnValue(new Promise<Playlist>((resolve) => {
        finishWrite = resolve;
      }));

      const update = playlistManager.update({ id: playlist.id, name: 'Renamed' });
      await Promise.resolve();
      expect(mockPlaylistProvider.replaceRecord).toHaveBeenCalled();
      expect(entitySyncManager.emitSyncEvent).not.toHaveBeenCalled();

      finishWrite(playlist);
      await update;
      expect(entitySyncManager.emitSyncEvent).toHaveBeenCalledTimes(1);
    });

    it.each(['insert', 'update', 'delete', 'reorder'] as const)(
      'does not emit when the %s write fails',
      async (operation) => {
        const error = new Error('Write failed');
        const event = mockIpcMainEvent({ processId });
        mockPlaylistProvider.getBy.mockResolvedValue(mockPlaylist({ id: 'playlist-1' }));
        mockPlaylistProvider.create.mockRejectedValue(error);
        mockPlaylistProvider.replaceRecord.mockRejectedValue(error);
        mockPlaylistProvider.deleteOne.mockRejectedValue(error);
        vi.mocked(displayOrderManager.setRelativeDisplayOrder).mockRejectedValue(error);

        const result = operation === 'insert'
          ? playlistManager.insert({ name: 'New', tags: [] }, event)
          : operation === 'update'
            ? playlistManager.update({ id: 'playlist-1', name: 'Renamed' }, event)
            : operation === 'delete'
              ? playlistManager.delete('playlist-1', event)
              : playlistManager.changePlaylistRelativeOrder({
                  entityId: 'playlist-1',
                  placement: DisplayOrderPlacement.BEFORE,
                  contextType: PlaylistOrderContext.Landing,
                }, event);

        await expect(result).rejects.toThrow(error);
        expect(entitySyncManager.emitSyncEvent).not.toHaveBeenCalled();
      },
    );

    it('does not emit for a missing playlist deletion or a read', async () => {
      await playlistManager.delete('missing');
      await playlistManager.getAllPlaylists({});
      expect(entitySyncManager.emitSyncEvent).not.toHaveBeenCalled();
    });
  });

  describe('filterPlaylists', () => {
    it('should return true when no filter provided', async () => {
      const playlist = mockPlaylist();
      await expect(PlaylistManager.filterPlaylists(playlist)).resolves.toBe(
        true,
      );
    });

    it('should filter by playlist name, description, and resolved tag title case-insensitively', async () => {
      const rockTag = mockTagData({ id: 'uuid-tag-1', title: 'Symphonic Rock' });
      vi.mocked(TagsManager.getInstance).mockResolvedValue({
        getSubset: vi.fn().mockResolvedValue([rockTag]),
      } as unknown as TagsManager);

      const playlist = mockPlaylist({
        name: 'My Favorites',
        description: 'Spooky tavern background music',
        tags: [rockTag.id],
      });

      await expect(
        PlaylistManager.filterPlaylists(playlist, 'favorites'),
      ).resolves.toBe(true);
      await expect(
        PlaylistManager.filterPlaylists(playlist, 'TAVERN'),
      ).resolves.toBe(true);
      await expect(
        PlaylistManager.filterPlaylists(playlist, 'symphonic'),
      ).resolves.toBe(true);
      await expect(
        PlaylistManager.filterPlaylists(playlist, 'uuid-tag-1'),
      ).resolves.toBe(false);
      await expect(
        PlaylistManager.filterPlaylists(playlist, 'jazz'),
      ).resolves.toBe(false);
    });
  });

  describe('sortPlaylists', () => {
    it('should return 0 when no sort direction provided', () => {
      const playlistA = mockPlaylist();
      const playlistB = mockPlaylist();
      expect(PlaylistManager['sortPlaylists'](playlistA, playlistB)).toBe(0);
    });

    it('should sort by name and order ascending/descending', () => {
      const playlistA = mockPlaylist({ name: 'Apple', order: 1 });
      const playlistZ = mockPlaylist({ name: 'Zebra', order: 3 });

      // Name ascending
      expect(
        PlaylistManager['sortPlaylists'](
          playlistZ,
          playlistA,
          SortDirection.ASC,
          'name',
        ),
      ).toBeGreaterThan(0);

      // Order descending
      expect(
        PlaylistManager['sortPlaylists'](
          playlistZ,
          playlistA,
          SortDirection.DESC,
          'order',
        ),
      ).toBeLessThan(0);
    });
  });

  describe('isTrackInPlaylist', () => {
    it('should return true if the track is in the playlist', async () => {
      const trackId = 'track-123';
      const playlist = mockPlaylist({
        trackIds: [trackId],
      });
      mockPlaylistProvider.getBy.mockResolvedValue(playlist);

      const result = await playlistManager.isTrackInPlaylist(
        trackId,
        playlist.id,
      );

      expect(result).toBe(true);
    });

    it('should return false if the track is not in the playlist', async () => {
      const trackId = 'track-123';
      const playlist = mockPlaylist({
        trackIds: ['track-1234'],
      });
      mockPlaylistProvider.getBy.mockResolvedValue(playlist);

      const result = await playlistManager.isTrackInPlaylist(
        trackId,
        playlist.id,
      );

      expect(result).toBe(false);
    });
  });

  describe('isTrackInPlaylists', () => {
    it('should use isTrackInPlaylist for single playlist ID', async () => {
      const trackId = 'track-123';
      const playlist = mockPlaylist({
        trackIds: ['track-1234'],
      });
      vi.spyOn(playlistManager, 'isTrackInPlaylist').mockResolvedValue(true);

      const result = await playlistManager.isTrackInPlaylists(trackId, [
        playlist.id,
      ]);

      expect(playlistManager.isTrackInPlaylist).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return true if track is found in one of the playlists', async () => {
      const trackId = 'track-123';
      const playlists: Playlist[] = [
        mockPlaylist(),
        mockPlaylist({
          trackIds: ['rack-123', 'track-1234'],
        }),
        mockPlaylist({
          trackIds: [trackId],
        }),
        mockPlaylist(),
      ];

      mockPlaylistProvider.getSome.mockResolvedValue(playlists);
      const result = await playlistManager.isTrackInPlaylists(
        trackId,
        playlists.map((p) => p.id),
      );

      expect(result).toBe(true);
    });

    it('should return false if track is not found in any playlists', async () => {
      const trackId = 'track-123';
      const playlists: Playlist[] = [
        mockPlaylist({
          trackIds: ['rack-125', 'track-1254'],
        }),
        mockPlaylist({
          trackIds: ['rack-123', 'track-1234'],
        }),
        mockPlaylist({
          trackIds: ['rack-125', 'track-1254'],
        }),
        mockPlaylist(),
      ];

      mockPlaylistProvider.getSome.mockResolvedValue(playlists);
      const result = await playlistManager.isTrackInPlaylists(
        trackId,
        playlists.map((p) => p.id),
      );

      expect(result).toBe(false);
    });
  });
});
