import { vi } from 'vitest';

export const mockPlaylistManager = {
  PlaylistManager: {
    getInstance: vi.fn(async () => {
      return Promise.resolve(mockPlaylistManagerInstance);
    }),
  },
};

export const mockPlaylistManagerInstance = {
  getById: vi.fn(),
  getAll: vi.fn(),
  removeTracksFromPlaylists: vi.fn().mockResolvedValue(0),
};
