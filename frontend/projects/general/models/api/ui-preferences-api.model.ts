import {
  UiPreferences,
  UiPreferencesKey,
  UiPreferencesUpdateData,
} from '@shared/models/ui-preferences.model';

export type UiPreferencesApiWindow = Window &
  typeof globalThis & {
    UI_PREFERENCES_API: {
      getUiPreferences: (key: UiPreferencesKey) => Promise<UiPreferences>;
      updateUiPreferences: (request: UiPreferencesUpdateData) => Promise<void>;
    };
  };

