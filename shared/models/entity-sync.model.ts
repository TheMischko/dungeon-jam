export interface EntitySyncEvent {
  entityType: SyncEntityType;
  change: 'updated' | 'reordered';
  ids?: string[];
  contextId?: string;
}

export enum SyncEntityType {
  Track = 'track',
  Playlist = 'playlist',
  SoundEffect = 'sound-effect',
  Scene = 'scene',
  Session = 'session',
}
