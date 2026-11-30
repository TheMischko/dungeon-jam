import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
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
    name: string = id,
    childrenIds?: string[],
    ownershipId?: string
  ): Playlist => ({
    id,
    name,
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
    const root = makePlaylist('root', 'root', ['child-1']);
    const child1 = makePlaylist('child-1', 'child-1', ['grandchild-1'], 'root');
    const grandchild1 = makePlaylist(
      'grandchild-1',
      'grandchild-1',
      ['root'],
      'child-1'
    );
    const unrelated = makePlaylist('unrelated');

    entitiesSignal.set([root, child1, grandchild1, unrelated]);
    fixture.componentRef.setInput('omitPlaylist', root);
    fixture.detectChanges();

    expect(component.playlistOptions().map((o) => o.playlist.id)).toEqual([
      'unrelated',
    ]);
  });

  it('groups playlists hierarchically with depth indentation', () => {
    const parent = makePlaylist('p1', 'Dungeon', ['c1']);
    const child = makePlaylist('c1', 'Boss Room', ['gc1'], 'p1');
    const grandchild = makePlaylist('gc1', 'Phase 2', [], 'c1');
    const otherRoot = makePlaylist('p2', 'Ambience');

    entitiesSignal.set([grandchild, parent, otherRoot, child]);
    fixture.detectChanges();

    expect(
      component.playlistOptions().map((o) => ({
        id: o.playlist.id,
        depth: o.depth,
      }))
    ).toEqual([
      { id: 'p2', depth: 0 },
      { id: 'p1', depth: 0 },
      { id: 'c1', depth: 1 },
      { id: 'gc1', depth: 2 },
    ]);
  });

  it('filters by search text (including ancestors/descendants) and resets filter on selection', () => {
    const parent = makePlaylist('p1', 'Dungeon', ['c1']);
    const child = makePlaylist('c1', 'Boss Room', [], 'p1');
    const unrelated = makePlaylist('p2', 'Tavern');

    entitiesSignal.set([parent, child, unrelated]);
    fixture.detectChanges();

    component.textControl.setValue('Boss');
    expect(component.playlistOptions().map((o) => o.playlist.id)).toEqual([
      'p1',
      'c1',
    ]);

    (component as any).setValueFromSelect({
      option: { value: child },
    } as MatAutocompleteSelectedEvent);

    expect(component.value()).toEqual(child);
    expect(component.matchedIds()).toBeNull();
    expect(component.playlistOptions().map((o) => o.playlist.id)).toEqual([
      'p1',
      'c1',
      'p2',
    ]);
  });

  it('clears selection to null when text input is emptied and blurred', () => {
    const tavern = makePlaylist('p2', 'Tavern');
    entitiesSignal.set([tavern]);
    const onChange = vi.fn();
    component.registerOnChange(onChange);
    component.writeValue(tavern);

    component.textControl.setValue('   ');
    (component as any).onBlur();

    expect(component.value()).toBeNull();
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
