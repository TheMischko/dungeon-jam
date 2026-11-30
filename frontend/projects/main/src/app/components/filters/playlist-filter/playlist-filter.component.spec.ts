import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { Playlist } from '@shared/models/playlist.model';

import { PlaylistFilterComponent } from './playlist-filter.component';

const makePlaylist = (
  id: string,
  name: string,
  extra: Partial<Playlist> = {}
): Playlist => ({
  id,
  name,
  tags: [],
  trackIds: [],
  order: 0,
  dateCreated: new Date(),
  dateUpdated: new Date(),
  ...extra,
});

describe('PlaylistFilterComponent', () => {
  let component: PlaylistFilterComponent;
  let fixture: ComponentFixture<PlaylistFilterComponent>;

  const playlists: Playlist[] = [
    makePlaylist('root', 'Root', { childrenIds: ['child'] }),
    makePlaylist('child', 'Child', {
      ownershipId: 'root',
      childrenIds: ['grandchild'],
    }),
    makePlaylist('grandchild', 'Grandchild', { ownershipId: 'child' }),
    makePlaylist('other', 'Other'),
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlaylistFilterComponent],
      providers: [
        {
          provide: PlaylistApiService,
          useValue: { getAllPlaylists: vi.fn().mockReturnValue(of(playlists)) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.filteredPlaylists().map((p) => p.id)).toEqual([
      'root',
      'child',
      'grandchild',
      'other',
    ]);
  });

  it('excludes self and all descendants when excludedPlaylistId is set', () => {
    fixture.componentRef.setInput('excludedPlaylistId', 'root');
    fixture.detectChanges();

    expect(component.filteredPlaylists().map((p) => p.id)).toEqual(['other']);

    fixture.componentRef.setInput('excludedPlaylistId', 'child');
    fixture.detectChanges();

    expect(component.filteredPlaylists().map((p) => p.id)).toEqual([
      'root',
      'other',
    ]);
  });
});
