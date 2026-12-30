import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { PlaylistGridSmartComponent } from './playlist-grid-smart.component';
import { RedirectService } from '@general';
import { RedirectPath } from '@shared/models/redirect.model';
import { PlaylistStore } from '@general/stores/playlist.store';
import { PlaylistApiService } from '@general/services/playlist-api.service';

describe('PlaylistGridSmartComponent', () => {
  let component: PlaylistGridSmartComponent;
  let fixture: ComponentFixture<PlaylistGridSmartComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlaylistGridSmartComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistGridSmartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should select and deselect a playlist on click when itemSelectable is true', async () => {
    const playlist = {
      id: 'p1',
      name: 'Playlist 1',
      trackIds: [],
      tags: [],
      childrenIds: [],
      order: 0,
      dateCreated: new Date(0),
      dateUpdated: new Date(0),
    };
    fixture.componentRef.setInput('itemSelectable', true);
    fixture.componentRef.setInput('itemDetailNavigation', false);
    fixture.detectChanges();
    component.playlists.set([playlist]);

    const emitted: unknown[] = [];
    component.selected.subscribe((val) => emitted.push(val));

    await component.onPlaylistClick('p1');
    expect(component.selectedPlaylist()).toEqual(playlist);
    expect(emitted.at(-1)).toEqual(playlist);

    await component.onPlaylistClick('p1');
    expect(component.selectedPlaylist()).toBeNull();
    expect(emitted.at(-1)).toBeNull();
  });

  it('should redirect to the selected playlist', () => {
    const redirectService = TestBed.inject(RedirectService);
    vi.spyOn(redirectService, 'triggerRedirect');

    component.showPlaylistDetails('playlist-1');

    expect(redirectService.triggerRedirect).toHaveBeenCalledWith({
      path: RedirectPath.PLAYLISTS,
      params: { playlistId: 'playlist-1' },
    });
  });

  it('filters locally via PlaylistApiService without polluting PlaylistStore when itemSelectable is true', () => {
    const playlistStore = TestBed.inject(PlaylistStore);
    const playlistApi = TestBed.inject(PlaylistApiService);
    const loadSpy = vi.spyOn(playlistStore, 'load');
    const matched = {
      id: 'matched',
      name: 'Battle Theme',
      trackIds: [],
      tags: [],
      order: 0,
      dateCreated: new Date(0),
      dateUpdated: new Date(0),
    };
    vi.spyOn(playlistApi, 'getAllPlaylists').mockReturnValue(of([matched]));

    const modalFixture = TestBed.createComponent(PlaylistGridSmartComponent);
    modalFixture.componentRef.setInput('itemSelectable', true);
    modalFixture.detectChanges();
    loadSpy.mockClear();

    modalFixture.componentInstance.searchFilter.set('Battle');
    modalFixture.detectChanges();

    expect(loadSpy).not.toHaveBeenCalled();
    expect(playlistApi.getAllPlaylists).toHaveBeenCalledWith({
      search: 'Battle',
    });
    expect(modalFixture.componentInstance.playlists().map((p) => p.id)).toEqual(
      ['matched']
    );
  });

  it('disables effectiveReorderingEnabled when search, parent filter, or limit is active', () => {
    expect(component.effectiveReorderingEnabled()).toBe(true);

    component.searchFilter.set('battle');
    expect(component.effectiveReorderingEnabled()).toBe(false);

    component.searchFilter.set('');
    expect(component.effectiveReorderingEnabled()).toBe(true);

    component.parent.set('parent-1');
    expect(component.effectiveReorderingEnabled()).toBe(false);

    component.parent.set(null);
    expect(component.effectiveReorderingEnabled()).toBe(true);

    fixture.componentRef.setInput('limit', 3);
    fixture.detectChanges();
    expect(component.effectiveReorderingEnabled()).toBe(false);
  });

  it('applies initialParent and emits parentChange when parent filter updates', () => {
    const emitted: unknown[] = [];
    component.parentChange.subscribe((val) => emitted.push(val));

    fixture.componentRef.setInput('initialParent', 'no-parent');
    fixture.detectChanges();
    expect(component.parent()).toBe('no-parent');

    (component as unknown as { updateParent: (v: string | null) => void }).updateParent('parent-1');
    expect(component.parent()).toBe('parent-1');
    expect(emitted).toEqual(['parent-1']);
  });

  it('resets a stale saved parentFilter to null once playlists are loaded', () => {
    const playlistStore = TestBed.inject(PlaylistStore);
    const playlistApi = TestBed.inject(PlaylistApiService);
    const parentPlaylist = {
      id: 'existing-parent',
      name: 'Campaign',
      trackIds: [],
      tags: [],
      childrenIds: ['child-1'],
      order: 0,
      dateCreated: new Date(0),
      dateUpdated: new Date(0),
    };
    const childPlaylist = {
      id: 'child-1',
      name: 'Tavern',
      ownershipId: 'existing-parent',
      trackIds: [],
      tags: [],
      childrenIds: [],
      order: 1,
      dateCreated: new Date(0),
      dateUpdated: new Date(0),
    };
    vi.spyOn(playlistStore, 'load').mockImplementation(() => ({
      unsubscribe: () => {},
      destroy: () => {},
    }));
    vi.spyOn(playlistApi, 'getAllPlaylists').mockReturnValue(
      of([parentPlaylist, childPlaylist])
    );

    const emitted: unknown[] = [];
    const testFixture = TestBed.createComponent(PlaylistGridSmartComponent);
    testFixture.componentInstance.parentChange.subscribe((v) =>
      emitted.push(v)
    );
    testFixture.componentRef.setInput('initialParent', 'deleted-parent');
    testFixture.detectChanges();
    playlistStore.loadPlaylists({});
    testFixture.detectChanges();

    expect(testFixture.componentInstance.parent()).toBeNull();
    expect(emitted).toContain(null);

    // Valid parent IDs and 'no-parent' are preserved when parents exist
    testFixture.componentRef.setInput('initialParent', 'existing-parent');
    testFixture.detectChanges();
    expect(testFixture.componentInstance.parent()).toBe('existing-parent');

    testFixture.componentRef.setInput('initialParent', 'no-parent');
    testFixture.detectChanges();
    expect(testFixture.componentInstance.parent()).toBe('no-parent');
  });
});
