import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { UiPreferencesApiWindow } from '../../../models/api/ui-preferences-api.model';
import {
  UiPreferences,
  UiPreferencesKey,
  UiPreferencesUpdateData,
} from '@shared/models/ui-preferences.model';

@Injectable({
  providedIn: 'root',
})
export class UiPreferencesApiService {
  private readonly window: UiPreferencesApiWindow =
    window as UiPreferencesApiWindow;

  public getUiPreferences(key: UiPreferencesKey): Observable<UiPreferences> {
    const response = new Subject<UiPreferences>();
    const api = this.window.UI_PREFERENCES_API;

    if (!api?.getUiPreferences) {
      response.next({} as UiPreferences);
      response.complete();
      return response.asObservable();
    }

    api.getUiPreferences(key)
      .then((preferences) => {
        response.next(preferences);
        response.complete();
      })
      .catch((err) => {
        response.error(err);
        response.complete();
      });

    return response.asObservable();
  }

  public updateUiPreferences(request: UiPreferencesUpdateData): Observable<void> {
    const response = new Subject<void>();
    const api = this.window.UI_PREFERENCES_API;

    if (!api?.updateUiPreferences) {
      response.next();
      response.complete();
      return response.asObservable();
    }

    api.updateUiPreferences(request)
      .then(() => {
        response.next();
        response.complete();
      })
      .catch((err) => {
        response.error(err);
        response.complete();
      });

    return response.asObservable();
  }

  public patchUiPreferences(
    key: UiPreferencesKey,
    data: UiPreferences,
    override = false
  ): Observable<void> {
    return this.updateUiPreferences({
      key,
      data,
      override,
    });
  }
}

