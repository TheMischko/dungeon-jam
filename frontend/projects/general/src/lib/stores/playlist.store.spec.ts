import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import { DisplayOrder } from '@shared/models/display-order.model';
import { EntitySyncEvent, SyncEntityType } from '@shared/models/entity-sync.model';
import { EntitySyncService } from '@general/services/entity-sync.service';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { PlaylistToastService } from '@general/services/toast/playlist-toast.service';
import { PlaylistStore } from './playlist.store';

describe('PlaylistStore ordering context', () => {
  let store: InstanceType<typeof PlaylistStore>;
  let syncEvents: Subject<EntitySyncEvent>;
  let playlistApiService: Pick<
    PlaylistApiService,
    'getAllPlaylists' | 'getDisplayOrder'
  >;
  let toastService: Pick<PlaylistToastService, 'showLoadError'>;

  beforeEach(() => {
    vi.useFakeTimers();
    syncEvents = new Subject<EntitySyncEvent>();
    playlistApiService = {
      getAllPlaylists: vi.fn(() => of([])),
      getDisplayOrder: vi.fn(() => of(new Map<string, DisplayOrder>())),
    };
    toastService = { showLoadError: vi.fn() };
    const entitySyncService: Pick<EntitySyncService, 'listenToEntitySync'> = {
      listenToEntitySync: vi.fn(() => syncEvents.asObservable()),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PlaylistApiService, useValue: playlistApiService },
        { provide: PlaylistToastService, useValue: toastService },
        { provide: EntitySyncService, useValue: entitySyncService },
      ],
    });
    store = TestBed.inject(PlaylistStore);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('preserves the selected parent context when playlists reload', () => {
    store.updateOrderMap('parent-1');
    store.load({});
    vi.advanceTimersByTime(500);

    expect(store.orderContextId()).toBe('parent-1');
    expect(playlistApiService.getDisplayOrder).toHaveBeenLastCalledWith('parent-1');
    expect(playlistApiService.getDisplayOrder).toHaveBeenCalledTimes(2);
  });

  it('keeps root ordering as the default context', () => {
    store.load({});
    vi.advanceTimersByTime(500);

    expect(store.orderContextId()).toBeUndefined();
    expect(playlistApiService.getDisplayOrder).toHaveBeenCalledWith(undefined);
  });

  it('records context before the response and ignores unrelated reorders', () => {
    const pendingResponse = new Subject<Map<string, DisplayOrder>>();
    vi.spyOn(playlistApiService, 'getDisplayOrder').mockReturnValue(
      pendingResponse.asObservable()
    );
    store.updateOrderMap('parent-1');
    expect(store.orderContextId()).toBe('parent-1');

    syncEvents.next({
      entityType: SyncEntityType.Playlist,
      change: 'reordered',
    });
    expect(playlistApiService.getDisplayOrder).toHaveBeenCalledTimes(1);
    expect(playlistApiService.getAllPlaylists).not.toHaveBeenCalled();

    syncEvents.next({
      entityType: SyncEntityType.Playlist,
      change: 'reordered',
      contextId: 'parent-1',
    });
    expect(playlistApiService.getDisplayOrder).toHaveBeenCalledTimes(2);
  });

  it('discards an old context response after switching contexts', () => {
    const oldResponse = new Subject<Map<string, DisplayOrder>>();
    const rootOrder = new Map<string, DisplayOrder>();
    vi.spyOn(playlistApiService, 'getDisplayOrder')
      .mockReturnValueOnce(oldResponse.asObservable())
      .mockReturnValueOnce(of(rootOrder));

    store.updateOrderMap('parent-1');
    store.updateOrderMap(undefined);
    oldResponse.next(new Map<string, DisplayOrder>());

    expect(store.orderContextId()).toBeUndefined();
    expect(store.latestOrderMap()).toBe(rootOrder);
  });

  it('reports an order fetch error and allows subsequent refreshes', () => {
    const error = new Error('Order fetch failed');
    const orderMap = new Map<string, DisplayOrder>();
    vi.spyOn(playlistApiService, 'getDisplayOrder')
      .mockReturnValueOnce(throwError(() => error))
      .mockReturnValueOnce(of(orderMap));

    store.updateOrderMap('parent-1');
    expect(toastService.showLoadError).toHaveBeenCalledWith(error);

    store.updateOrderMap('parent-1');
    expect(store.latestOrderMap()).toBe(orderMap);
  });
});
