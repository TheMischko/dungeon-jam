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
