import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { UiPreferencesApiService } from '@general';
import { UiPreferencesKey } from '@shared/models/ui-preferences.model';
import { PlaylistsLandingPageComponent } from './playlists-landing-page.component';
import { PlaylistGridSmartComponent } from './playlist-grid/playlist-grid-smart/playlist-grid-smart.component';
import { By } from '@angular/platform-browser';

describe('PlaylistsLandingPageComponent', () => {
  let component: PlaylistsLandingPageComponent;
  let fixture: ComponentFixture<PlaylistsLandingPageComponent>;
  let uiPreferencesMock: {
    getUiPreferences: ReturnType<typeof vi.fn>;
    patchUiPreferences: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    uiPreferencesMock = {
      getUiPreferences: vi.fn().mockReturnValue(of({ parentFilter: 'no-parent' })),
      patchUiPreferences: vi.fn().mockReturnValue(of(void 0)),
    };

    await TestBed.configureTestingModule({
      imports: [PlaylistsLandingPageComponent],
      providers: [
        { provide: UiPreferencesApiService, useValue: uiPreferencesMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistsLandingPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads the saved parentFilter preference and passes it to PlaylistGridSmartComponent', () => {
    expect(uiPreferencesMock.getUiPreferences).toHaveBeenCalledWith(
      UiPreferencesKey.PLAYLISTS_LANDING
    );
    expect(component.initialParentFilter()).toBe('no-parent');

    const gridSmart = fixture.debugElement.query(
      By.directive(PlaylistGridSmartComponent)
    ).componentInstance as PlaylistGridSmartComponent;
    expect(gridSmart.parent()).toBe('no-parent');
  });

  it('persists parentFilter changes to UiPreferencesApiService', () => {
    const gridSmart = fixture.debugElement.query(
      By.directive(PlaylistGridSmartComponent)
    ).componentInstance as PlaylistGridSmartComponent;

    gridSmart.parentChange.emit('parent-42');
    expect(uiPreferencesMock.patchUiPreferences).toHaveBeenCalledWith(
      UiPreferencesKey.PLAYLISTS_LANDING,
      { parentFilter: 'parent-42' },
      false
    );

    gridSmart.parentChange.emit(null);
    expect(uiPreferencesMock.patchUiPreferences).toHaveBeenCalledWith(
      UiPreferencesKey.PLAYLISTS_LANDING,
      { parentFilter: null },
      false
    );
  });
});
