import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { UiPreferencesApiService } from './ui-preferences-api.service';
import {
  UiPreferences,
  UiPreferencesData,
  UiPreferencesKey,
  UiPreferencesUpdateData,
} from '@shared/models/ui-preferences.model';
import { UiPreferencesApiWindow } from '../../../models/api/ui-preferences-api.model';

describe('UiPreferencesApiService', () => {
  let service: UiPreferencesApiService;

  const key = 'player' as unknown as UiPreferencesKey;

  const getUiPreferencesApi = () =>
    (window as unknown as UiPreferencesApiWindow).UI_PREFERENCES_API;

  beforeEach(() => {
    const store: UiPreferencesData = {
      [key]: {
        volume: 0.6,
      } as UiPreferences,
    } as UiPreferencesData;

    (window as unknown as UiPreferencesApiWindow).UI_PREFERENCES_API = {
      getUiPreferences: vi
        .fn()
        .mockImplementation(async (requestKey: UiPreferencesKey) => {
          return store[requestKey] ?? ({} as UiPreferences);
        }),
      updateUiPreferences: vi
        .fn()
        .mockImplementation(async (request: UiPreferencesUpdateData) => {
          const current = store[request.key] ?? ({} as UiPreferences);
          store[request.key] = request.override
            ? request.data
            : ({ ...current, ...request.data } as UiPreferences);
        }),
    };

    TestBed.configureTestingModule({});
    service = TestBed.inject(UiPreferencesApiService);
  });

  it('should fetch preferences by key', async () => {
    const value = await firstValueFrom(service.getUiPreferences(key));

    expect(value).toEqual({ volume: 0.6 });
    expect(getUiPreferencesApi().getUiPreferences).toHaveBeenCalledWith(key);
  });

  it('should update and merge preferences when override is false', async () => {
    await firstValueFrom(
      service.patchUiPreferences(key, { muted: true } as UiPreferences)
    );

    const value = await firstValueFrom(service.getUiPreferences(key));
    expect(value).toEqual({
      volume: 0.6,
      muted: true,
    });
  });

  it('should replace preferences when override is true', async () => {
    await firstValueFrom(
      service.patchUiPreferences(key, { collapsed: true } as UiPreferences, true)
    );

    const value = await firstValueFrom(service.getUiPreferences(key));
    expect(value).toEqual({
      collapsed: true,
    });
  });
});

