import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { vi } from 'vitest';
import { SidebarComponent } from './sidebar.component';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { PlaylistStore } from '@general/stores/playlist.store';
import { RedirectService } from '@general';
import { RedirectPath, RedirectRequest } from '@shared/models/redirect.model';
import { Playlist } from '@shared/models/playlist.model';
import { DisplayOrder } from '@shared/models/display-order.model';

describe('SidebarComponent', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;
  let playlistsChanged$: Subject<void>;
  let redirect$: Subject<RedirectRequest | null>;
  let mockPlaylists: Playlist[];
  let mockOrderMap: Map<string, DisplayOrder>;

  const createPlaylist = (
    id: string,
    name: string,
    ownershipId?: string
  ): Playlist => ({
    id,
    name,
    trackIds: [],
    tags: [],
    order: 0,
    dateCreated: new Date(0),
    dateUpdated: new Date(0),
    ownershipId,
  });

  beforeEach(async () => {
    playlistsChanged$ = new Subject<void>();
    redirect$ = new Subject<RedirectRequest | null>();
    mockPlaylists = [];
    mockOrderMap = new Map();

    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        {
          provide: PlaylistApiService,
          useValue: {
            getAllPlaylists: vi.fn(() => of(mockPlaylists)),
            getDisplayOrder: vi.fn(() => of(mockOrderMap)),
            onPlaylistsChanged: vi.fn(() => playlistsChanged$.asObservable()),
          },
        },
        {
          provide: RedirectService,
          useValue: {
            redirect$: redirect$.asObservable(),
            triggerRedirect: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters out child playlists, sorts by latestOrderMap, and highlights parent when child is active', async () => {
    vi.useFakeTimers();
    const store = TestBed.inject(PlaylistStore);
    const rootA = createPlaylist('root-a', 'Root A');
    const rootB = createPlaylist('root-b', 'Root B');
    const childA = createPlaylist('child-a', 'Child A', 'root-a');

    mockPlaylists = [rootA, childA, rootB];
    mockOrderMap = new Map<string, DisplayOrder>([
      ['root-b', { id: 'o1', entityId: 'root-b', order: 0 } as DisplayOrder],
      ['root-a', { id: 'o2', entityId: 'root-a', order: 1 } as DisplayOrder],
    ]);
    store.load({});
    await vi.advanceTimersByTimeAsync(600);
    fixture.detectChanges();
    vi.useRealTimers();

    expect(component.playlists().map((p) => p.id)).toEqual(['root-b', 'root-a']);

    redirect$.next({
      path: RedirectPath.PLAYLISTS,
      params: { playlistId: 'child-a' },
    });
    fixture.detectChanges();

    const playlistsItem = component
      .items()
      .find((item) => item.title === 'Playlists');
    expect(
      playlistsItem?.children?.find((c) => c.title === 'Root A')?.active
    ).toBe(true);
    expect(
      playlistsItem?.children?.find((c) => c.title === 'Root B')?.active
    ).toBe(false);
  });

  it('reloads playlistStore when PLAYLISTS_CHANGED emits', () => {
    const store = TestBed.inject(PlaylistStore);
    const loadSpy = vi.spyOn(store, 'load');

    playlistsChanged$.next();

    expect(loadSpy).toHaveBeenCalledWith({});
  });
});
