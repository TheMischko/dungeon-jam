import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, defer, of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { PlaylistsDetailPageSmartComponent } from './playlists-detail-page-smart.component';
import { PlaylistStore } from '@general/stores/playlist.store';
import { PlaylistTracksStore } from '../../../../../stores/playlist-tracks.store';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { PlaybackService } from '../../../../../services/playback.service';
import { TrackService } from '../../../../../services/track.service';
import { DialogService } from '../../../../../services/dialog.service';
import { PlaylistToastService } from '@general/services/toast/playlist-toast.service';
import { DefaultTrackActionsService } from '../../../../../services/default-track-actions.service';
import {
  Playlist,
  PlaylistOrderContext,
} from '@shared/models/playlist.model';
import { Track } from '@shared/models/track.model';
import {
  DisplayOrder,
  OrderableEntityType,
} from '@shared/models/display-order.model';

describe('PlaylistsDetailPageSmartComponent', () => {
  let component: PlaylistsDetailPageSmartComponent;
  let fixture: ComponentFixture<PlaylistsDetailPageSmartComponent>;

  const makePlaylist = (overrides: Partial<Playlist> & { id: string }): Playlist => ({
    name: overrides.id,
    tags: [],
    trackIds: [],
    order: 0,
    dateCreated: new Date(),
    dateUpdated: new Date(),
    ...overrides,
  });

  const makeTrack = (id: string): Track => ({
    id,
    name: id,
    url: `/music/${id}.mp3`,
    duration: 120,
    tags: [],
  });

  let entityMapSignal: ReturnType<typeof signal<Record<string, Playlist>>>;
  let parentOrderMapsSignal: ReturnType<
    typeof signal<Record<string, Map<string, DisplayOrder>>>
  >;
  let latestOrderMapSignal: ReturnType<typeof signal<Map<string, DisplayOrder>>>;
  let tracksSignal: ReturnType<typeof signal<Track[]>>;

  let playlistStoreMock: any;
  let playlistTracksStoreMock: any;
  let playlistApiMock: any;
  let playbackServiceMock: any;
  let trackServiceMock: any;
  let dialogServiceMock: any;
  let routerMock: any;

  beforeEach(async () => {
    entityMapSignal = signal<Record<string, Playlist>>({});
    parentOrderMapsSignal = signal<Record<string, Map<string, DisplayOrder>>>({});
    latestOrderMapSignal = signal<Map<string, DisplayOrder>>(new Map());
    tracksSignal = signal<Track[]>([]);

    playlistStoreMock = {
      entityMap: entityMapSignal,
      entities: signal<Playlist[]>([]),
      parentOrderMaps: parentOrderMapsSignal,
      latestOrderMap: latestOrderMapSignal,
      lastLoadQuery: signal({}),
      load: vi.fn(),
      updateOrderMap: vi.fn(),
      changeRelativeOrder: vi.fn(),
      deletePlaylist: vi.fn(),
      syncPlaylists: vi.fn(),
      getParent: vi.fn((id: string) => {
        const current = entityMapSignal()[id];
        return current?.ownershipId
          ? (entityMapSignal()[current.ownershipId] ?? null)
          : null;
      }),
    };

    playlistTracksStoreMock = {
      entities: tracksSignal,
      load: vi.fn(),
      removeTrackFromPlaylist: vi.fn(),
    };

    playlistApiMock = {
      getAllPlaylists: vi.fn().mockReturnValue(of([])),
      getDisplayOrder: vi.fn().mockReturnValue(of(new Map())),
      addTracks: vi.fn(),
      removeTracks: vi.fn(),
    };

    playbackServiceMock = {
      playback$: new BehaviorSubject(null),
      playTracks: vi.fn().mockResolvedValue(undefined),
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
    };

    trackServiceMock = {
      getTracksByPlaylist: vi.fn().mockReturnValue(of([])),
    };

    dialogServiceMock = {
      open: vi.fn(),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PlaylistsDetailPageSmartComponent],
      providers: [
        { provide: PlaylistStore, useValue: playlistStoreMock },
        { provide: PlaylistTracksStore, useValue: playlistTracksStoreMock },
        { provide: PlaylistApiService, useValue: playlistApiMock },
        { provide: PlaybackService, useValue: playbackServiceMock },
        { provide: TrackService, useValue: trackServiceMock },
        { provide: DialogService, useValue: dialogServiceMock },
        { provide: Router, useValue: routerMock },
        {
          provide: PlaylistToastService,
          useValue: {
            showTracksAddedSuccess: vi.fn(),
            showTracksAddedError: vi.fn(),
          },
        },
        {
          provide: DefaultTrackActionsService,
          useValue: {
            afterEditTrack$: new Subject<void>(),
            createActions: vi.fn(({ appendActions }) => appendActions ?? []),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistsDetailPageSmartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('orders childPlaylists from parentOrderMaps[playlistId] even if latestOrderMap changes', () => {
    const parent = makePlaylist({
      id: 'parent-1',
      childrenIds: ['child-a', 'child-b'],
    });
    const childA = makePlaylist({ id: 'child-a', ownershipId: 'parent-1' });
    const childB = makePlaylist({ id: 'child-b', ownershipId: 'parent-1' });

    entityMapSignal.set({
      'parent-1': parent,
      'child-a': childA,
      'child-b': childB,
    });
    parentOrderMapsSignal.set({
      'parent-1': new Map<string, DisplayOrder>([
        [
          'child-b',
          {
            id: '1',
            entityId: 'child-b',
            order: 0,
            entityType: OrderableEntityType.Playlist,
            contextType: PlaylistOrderContext.Parent,
            contextId: 'parent-1',
          },
        ],
        [
          'child-a',
          {
            id: '2',
            entityId: 'child-a',
            order: 1,
            entityType: OrderableEntityType.Playlist,
            contextType: PlaylistOrderContext.Parent,
            contextId: 'parent-1',
          },
        ],
      ]),
    });

    fixture.componentRef.setInput('id', 'parent-1');
    fixture.detectChanges();

    expect(component.childPlaylists().map((p) => p.id)).toEqual([
      'child-b',
      'child-a',
    ]);

    // Simulate landing order overwrite from load({})
    latestOrderMapSignal.set(
      new Map<string, DisplayOrder>([
        [
          'child-a',
          {
            id: '3',
            entityId: 'child-a',
            order: 0,
            entityType: OrderableEntityType.Playlist,
            contextType: PlaylistOrderContext.Landing,
          },
        ],
        [
          'child-b',
          {
            id: '4',
            entityId: 'child-b',
            order: 1,
            entityType: OrderableEntityType.Playlist,
            contextType: PlaylistOrderContext.Landing,
          },
        ],
      ])
    );
    fixture.detectChanges();

    expect(component.childPlaylists().map((p) => p.id)).toEqual([
      'child-b',
      'child-a',
    ]);
  });

  it('chains addTracks then removeTracks sequentially when moving a parent track to a child (includeChildren OFF)', () => {
    const callOrder: string[] = [];
    const parent = makePlaylist({
      id: 'parent-1',
      trackIds: ['track-1'],
      childrenIds: ['child-a'],
    });
    const childA = makePlaylist({
      id: 'child-a',
      ownershipId: 'parent-1',
      trackIds: [],
    });

    entityMapSignal.set({ 'parent-1': parent, 'child-a': childA });
    fixture.componentRef.setInput('id', 'parent-1');
    fixture.detectChanges();

    playlistApiMock.addTracks.mockImplementation(() =>
      defer(() => {
        callOrder.push('add:child-a');
        return of(new Map([['child-a', { ...childA, trackIds: ['track-1'] }]]));
      })
    );
    playlistApiMock.removeTracks.mockImplementation((pid: string) =>
      defer(() => {
        callOrder.push(`remove:${pid}`);
        return of({ ...parent, trackIds: [] });
      })
    );

    const track = makeTrack('track-1');
    component.moveToChildActions()[0].onSelected!(
      track,
      component.moveToChildActions()[0]
    );

    expect(callOrder).toEqual(['add:child-a', 'remove:parent-1']);
    expect(playlistStoreMock.syncPlaylists).toHaveBeenCalled();
    expect(playlistStoreMock.load).toHaveBeenCalled();
    expect(playlistTracksStoreMock.load).toHaveBeenCalled();
  });

  it('moves track from Child A to Child B when includeChildren is ON and track is not in parent', () => {
    const callOrder: string[] = [];
    const parent = makePlaylist({
      id: 'parent-1',
      trackIds: [],
      childrenIds: ['child-a', 'child-b'],
    });
    const childA = makePlaylist({
      id: 'child-a',
      ownershipId: 'parent-1',
      trackIds: ['track-1'],
    });
    const childB = makePlaylist({
      id: 'child-b',
      ownershipId: 'parent-1',
      trackIds: [],
    });

    entityMapSignal.set({
      'parent-1': parent,
      'child-a': childA,
      'child-b': childB,
    });
    fixture.componentRef.setInput('id', 'parent-1');
    fixture.detectChanges();

    component.currentIncludeChildren.set(true);

    playlistApiMock.addTracks.mockImplementation(() =>
      defer(() => {
        callOrder.push('add:child-b');
        return of(new Map([['child-b', { ...childB, trackIds: ['track-1'] }]]));
      })
    );
    playlistApiMock.removeTracks.mockImplementation((pid: string) =>
      defer(() => {
        callOrder.push(`remove:${pid}`);
        return of({ ...childA, trackIds: [] });
      })
    );

    const moveToChildB = component
      .moveToChildActions()
      .find((a) => a.data?.id === 'child-b')!;
    moveToChildB.onSelected!(makeTrack('track-1'), moveToChildB);

    expect(callOrder).toEqual(['add:child-b', 'remove:child-a']);
  });

  it('redirects to parent playlist detail when deleting a child playlist, and /playlists for a root playlist', () => {
    const afterClosed$ = new Subject<boolean>();
    dialogServiceMock.open.mockReturnValue({ afterClosed$ });

    const parent = makePlaylist({ id: 'parent-1', childrenIds: ['child-a'] });
    const childA = makePlaylist({ id: 'child-a', ownershipId: 'parent-1' });
    entityMapSignal.set({ 'parent-1': parent, 'child-a': childA });

    fixture.componentRef.setInput('id', 'child-a');
    fixture.detectChanges();

    component.openDeletePlaylistModal();
    afterClosed$.next(true);

    expect(playlistStoreMock.deletePlaylist).toHaveBeenCalledWith('child-a');
    expect(routerMock.navigate).toHaveBeenCalledWith([
      '/playlists/detail',
      'parent-1',
    ]);

    routerMock.navigate.mockClear();
    const rootAfterClosed$ = new Subject<boolean>();
    dialogServiceMock.open.mockReturnValue({ afterClosed$: rootAfterClosed$ });

    fixture.componentRef.setInput('id', 'parent-1');
    fixture.detectChanges();

    component.openDeletePlaylistModal();
    rootAfterClosed$.next(true);

    expect(routerMock.navigate).toHaveBeenCalledWith(['/playlists']);
  });

  it('resets currentIncludeChildren and showMoveToChild when playlistId changes', () => {
    fixture.componentRef.setInput('id', 'parent-1');
    fixture.detectChanges();

    component.currentIncludeChildren.set(true);
    component.showMoveToChild.set(true);

    fixture.componentRef.setInput('id', 'parent-2');
    fixture.detectChanges();

    expect(component.currentIncludeChildren()).toBe(false);
    expect(component.showMoveToChild()).toBe(false);
  });

  it('plays tracks of a child playlist when playChildPlaylist is called', () => {
    const childTracks = [makeTrack('t-1')];
    trackServiceMock.getTracksByPlaylist.mockReturnValue(of(childTracks));

    component.playChildPlaylist('child-a');

    expect(trackServiceMock.getTracksByPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({ playlistId: 'child-a' })
    );
    expect(playbackServiceMock.playTracks).toHaveBeenCalledWith(childTracks, {
      playlistId: 'child-a',
    });
  });
});
