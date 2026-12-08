import { ipcRenderer } from 'electron';
import { UiPreferencesChannel } from '@shared/models/channels.model';
import {
  UiPreferences,
  UiPreferencesKey,
  UiPreferencesUpdateData,
} from '@shared/models/ui-preferences.model';

const getUiPreferences = async (key: UiPreferencesKey): Promise<UiPreferences> => {
  return await ipcRenderer.invoke(UiPreferencesChannel.GET, key);
};

const updateUiPreferences = async (
  request: UiPreferencesUpdateData
): Promise<void> => {
  return await ipcRenderer.invoke(UiPreferencesChannel.UPDATE, request);
};

export default {
  getUiPreferences,
  updateUiPreferences,
};

