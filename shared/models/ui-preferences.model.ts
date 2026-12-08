export interface UiPreferences {
  pageSize?: number;
}

export enum UiPreferencesKey {
  LIBRARY = 'library',
  PLAYLIST_DETAIL = 'playlist-detail',
}

export type UiPreferencesData = Record<UiPreferencesKey, UiPreferences>;

export interface UiPreferencesUpdateData {
  key: UiPreferencesKey;
  data: UiPreferences;
  // Controls whether we want to append the data to currently saved preferences on `false`, or whether we want to replace current data on `true`.
  override: boolean;
}
