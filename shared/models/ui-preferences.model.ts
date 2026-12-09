export interface UiPreferences {
  pageSize?: number;
}

export enum UiPreferencesKey {
  LIBRARY = 'library',
  PLAYLIST_DETAIL = 'playlist-detail',
  SOUND_EFFECTS_LIBRARY = 'sound-effects-library',
  SOUND_EFFECTS_SELECTION_MODAL = 'sound-effects-selection-modal',
  SCENE_PLAYLIST_TRACKS = 'scene-playlist-tracks',
  TAG_DETAIL_TRACKS = 'tag-detail-tracks',
  PLAYLIST_TRACK_DISCOVERY = 'playlist-track-discovery',
  SCENE_INTRO_MODAL = 'scene-intro-modal',
}

export type UiPreferencesData = Record<UiPreferencesKey, UiPreferences>;

export interface UiPreferencesUpdateData {
  key: UiPreferencesKey;
  data: UiPreferences;
  // Controls whether we want to append the data to currently saved preferences on `false`, or whether we want to replace current data on `true`.
  override: boolean;
}
