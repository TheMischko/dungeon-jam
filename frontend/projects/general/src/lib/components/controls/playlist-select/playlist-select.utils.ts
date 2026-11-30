import { Playlist } from '@shared/models/playlist.model';

export type PlaylistSelectOption = {
  playlist: Playlist;
  depth: number;
};

export const sortAndGroupPlaylists = (
  playlists: Playlist[]
): PlaylistSelectOption[] => {
  const idMap = new Map<string, Playlist>(playlists.map((p) => [p.id, p]));

  const topLevel = playlists
    .filter((playlist) => !playlist.ownershipId)
    .sort(sortByName);

  const result: PlaylistSelectOption[] = [];
  const visited = new Set<string>();
  topLevel.forEach((playlist) => {
    const playlistsOrdered = sortAndGroup(playlist, idMap, 0, visited);
    playlistsOrdered.forEach((p) => result.push(p));
  });

  return result;
};

const sortAndGroup = (
  playlist: Playlist,
  playlistMap: Map<string, Playlist>,
  currentDepth: number = 0,
  visited: Set<string> = new Set()
): PlaylistSelectOption[] => {
  if (visited.has(playlist.id)) {
    return [];
  }
  visited.add(playlist.id);

  const children =
    playlist.childrenIds
      ?.filter((c) => !visited.has(c))
      .map((c) => playlistMap.get(c))
      .filter((c): c is Playlist => !!c)
      .sort(sortByName) || [];
  const result: PlaylistSelectOption[] = [{ playlist, depth: currentDepth }];
  if (children.length === 0) {
    return result;
  }

  for (const child of children) {
    const childrenResult = sortAndGroup(
      child,
      playlistMap,
      currentDepth + 1,
      visited
    );
    childrenResult.forEach((childOpt) => {
      result.push(childOpt);
    });
  }

  return result;
};

const sortByName = (a: Playlist, b: Playlist) => a.name.localeCompare(b.name);

export const getSelfAndDescendantPlaylistIds = (
  rootId: string,
  playlists: Playlist[],
  fallbackRoot?: Playlist
): Set<string> => {
  const playlistMap = new Map(playlists.map((p) => [p.id, p]));
  const omittedIds = new Set<string>();
  const stack = [rootId];

  while (stack.length > 0) {
    const currentId = stack.pop()!;
    if (omittedIds.has(currentId)) {
      continue;
    }
    omittedIds.add(currentId);
    const current =
      playlistMap.get(currentId) ??
      (currentId === rootId ? fallbackRoot : undefined);
    for (const childId of current?.childrenIds ?? []) {
      if (!omittedIds.has(childId)) {
        stack.push(childId);
      }
    }
    for (const candidate of playlists) {
      if (candidate.ownershipId === currentId && !omittedIds.has(candidate.id)) {
        stack.push(candidate.id);
      }
    }
  }

  return omittedIds;
};
