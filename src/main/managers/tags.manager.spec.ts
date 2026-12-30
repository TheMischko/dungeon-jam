import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockElectron } from '../testing/mocks/mock-electron';
import {
  mockDatabase,
  mockDatabaseInstance,
} from '../testing/mocks/mock-database';
import { setupTestEnvironment } from '../testing/setup';
import { TagsManager } from './tags.manager';
import { mockTrack } from '../testing/mocks/mock-track.data';
import { mockTagData } from '../testing/mocks/mock-tag';
import { mockPlaylist } from '../testing/mocks/mock-playlist.data';

vi.mock('electron', () => mockElectron);
vi.mock('./../database/database', () => mockDatabase);

describe('TagsManager', () => {
  let manager: TagsManager;

  beforeEach(async () => {
    setupTestEnvironment();
    manager = await TagsManager.getInstance();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe('clearOrphanedTags', () => {
    const tagAUsed = mockTagData();
    const tagBUnused = mockTagData();
    const tagCUsed = mockTagData();
    const tagDUnused = mockTagData();
    const tagEUsed = mockTagData();
    const tagFUnused = mockTagData();

    const tags = [
      tagAUsed,
      tagBUnused,
      tagCUsed,
      tagDUnused,
      tagEUsed,
      tagFUnused,
    ];

    const tracks = [
      mockTrack({ tags: [] }),
      mockTrack({ tags: [tagAUsed.id, tagCUsed.id] }),
      mockTrack({ tags: [tagAUsed.id] }),
    ];

    const playlists = [
      mockPlaylist({ tags: [tagCUsed.id] }),
      mockPlaylist({ tags: undefined }),
      mockPlaylist({ tags: [tagEUsed.id, tagAUsed.id] }),
    ];

    const readTableMockFn = (tableName: string) => {
      switch (tableName) {
        case 'tags':
          return tags;
        case 'tracks':
          return tracks;
        case 'playlists':
          return playlists;
        default:
          return [];
      }
    };

    it('should load tags from playlists and tracks', async () => {
      vi.spyOn(mockDatabaseInstance, 'readTable').mockImplementation(
        (tableName) => {
          return readTableMockFn(tableName);
        },
      );

      await manager.clearOrphanedTags();
      expect(mockDatabaseInstance.readTable).toHaveBeenCalledWith('tracks');
      expect(mockDatabaseInstance.readTable).toHaveBeenCalledWith('playlists');
    });

    it('should remove unused tags', async () => {
      vi.spyOn(mockDatabaseInstance, 'readTable').mockImplementation(
        (tableName) => {
          return readTableMockFn(tableName);
        },
      );
      const deleteSpy = vi.spyOn(manager, 'delete').mockResolvedValue();

      await manager.clearOrphanedTags();

      expect(deleteSpy).toHaveBeenCalledWith(tagBUnused.id);
      expect(deleteSpy).toHaveBeenCalledWith(tagDUnused.id);
      expect(deleteSpy).toHaveBeenCalledWith(tagFUnused.id);
      expect(deleteSpy).not.toHaveBeenCalledWith(tagAUsed.id);
      expect(deleteSpy).not.toHaveBeenCalledWith(tagCUsed.id);
      expect(deleteSpy).not.toHaveBeenCalledWith(tagEUsed.id);
      expect(deleteSpy).toHaveBeenCalledTimes(3);
    });

    it('should preserve tags used exclusively on scenes or soundEffects', async () => {
      const sceneOnlyTag = mockTagData({ id: 'tag-scene-only' });
      const sfxOnlyTag = mockTagData({ id: 'tag-sfx-only' });
      const orphanTag = mockTagData({ id: 'tag-orphan' });

      vi.spyOn(mockDatabaseInstance, 'readTable').mockImplementation(
        (tableName) => {
          switch (tableName) {
            case 'tags':
              return [sceneOnlyTag, sfxOnlyTag, orphanTag];
            case 'tracks':
              return [];
            case 'playlists':
              return [];
            case 'scenes':
              return [{ id: 'scene-1', tags: [sceneOnlyTag.id] }];
            case 'soundEffects':
              return [{ id: 'sfx-1', tags: [sfxOnlyTag.id] }];
            default:
              return [];
          }
        },
      );
      const deleteSpy = vi.spyOn(manager, 'delete').mockResolvedValue();

      const removedCount = await manager.clearOrphanedTags();

      expect(removedCount).toBe(1);
      expect(deleteSpy).toHaveBeenCalledExactlyOnceWith(orphanTag.id);
      expect(deleteSpy).not.toHaveBeenCalledWith(sceneOnlyTag.id);
      expect(deleteSpy).not.toHaveBeenCalledWith(sfxOnlyTag.id);
    });
  });

  describe('delete', () => {
    it('should remove deleted tagId from tracks, playlists, scenes, and soundEffects', async () => {
      const tagToDelete = mockTagData({ id: 'tag-del' });
      const keepTag = mockTagData({ id: 'tag-keep' });

      const tableStore: Record<string, any[]> = {
        tags: [tagToDelete, keepTag],
        tracks: [mockTrack({ id: 't1', tags: [tagToDelete.id, keepTag.id] })],
        playlists: [mockPlaylist({ id: 'p1', tags: [tagToDelete.id] })],
        scenes: [{ id: 'sc1', tags: [keepTag.id, tagToDelete.id] }],
        soundEffects: [{ id: 'sfx1', tags: [tagToDelete.id] }],
      };

      vi.spyOn(mockDatabaseInstance, 'readTable').mockImplementation(
        (tableName) => tableStore[tableName] ?? [],
      );
      vi.spyOn(mockDatabaseInstance, 'updateTable').mockImplementation(
        async (tableName, updated) => {
          tableStore[tableName] = updated as any[];
        },
      );

      await manager.delete(tagToDelete.id);

      expect(tableStore['tracks'][0].tags).toEqual([keepTag.id]);
      expect(tableStore['playlists'][0].tags).toEqual([]);
      expect(tableStore['scenes'][0].tags).toEqual([keepTag.id]);
      expect(tableStore['soundEffects'][0].tags).toEqual([]);
      expect(tableStore['tags'].map((t) => t.id)).toEqual([keepTag.id]);
    });
  });

  describe('searchTags', () => {
    it('should match tag title and id case-insensitively', async () => {
      const ambientTag = mockTagData({ id: 'TAG-UUID-1', title: 'Dark Ambient' });
      const combatTag = mockTagData({ id: 'TAG-UUID-2', title: 'Boss Combat' });
      vi.spyOn(mockDatabaseInstance, 'readTable').mockImplementation(
        (tableName) => (tableName === 'tags' ? [ambientTag, combatTag] : []),
      );

      const byTitle = await manager.getAll({ search: 'AMBIENT' });
      expect(byTitle).toEqual([ambientTag]);

      const byLowerTitle = await manager.getAll({ search: 'boss' });
      expect(byLowerTitle).toEqual([combatTag]);

      const byId = await manager.getAll({ search: 'tag-uuid-1' });
      expect(byId).toEqual([ambientTag]);
    });
  });
});
