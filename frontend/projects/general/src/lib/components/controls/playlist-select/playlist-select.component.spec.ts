import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { PlaylistSelectComponent } from './playlist-select.component';
import { PlaylistStore } from '@general/stores/playlist.store';
import { Playlist } from '@shared/models/playlist.model';

describe('PlaylistSelectComponent', () => {
  let component: PlaylistSelectComponent;
  let fixture: ComponentFixture<PlaylistSelectComponent>;
  const entitiesSignal = signal<Playlist[]>([]);

  const makePlaylist = (
    id: string,
    childrenIds?: string[],
    ownershipId?: string
  ): Playlist => ({
    id,
    name: id,
    tags: [],
    trackIds: [],
    order: 0,
    childrenIds,
    ownershipId,
    dateCreated: new Date(),
    dateUpdated: new Date(),
  });

  beforeEach(async () => {
    entitiesSignal.set([]);
    await TestBed.configureTestingModule({
      imports: [PlaylistSelectComponent],
      providers: [
        {
          provide: PlaylistStore,
          useValue: {
            entities: entitiesSignal,
            loading: signal(false),
            load: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistSelectComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('omits the playlist and all of its descendants safely even with cycles', () => {
    const root = makePlaylist('root', ['child-1']);
    const child1 = makePlaylist('child-1', ['grandchild-1'], 'root');
    const grandchild1 = makePlaylist('grandchild-1', ['root'], 'child-1');
    const unrelated = makePlaylist('unrelated');

    entitiesSignal.set([root, child1, grandchild1, unrelated]);
    fixture.componentRef.setInput('omitPlaylist', root);
    fixture.detectChanges();

    expect(component.playlistOptions().map((o) => o.playlist.id)).toEqual([
      'unrelated',
    ]);
  });
});
