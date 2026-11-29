import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import {
  DisplayOrder,
  DisplayOrderPlacement,
  OrderableEntityType,
} from '@shared/models/display-order.model';
import {
  EntitySyncEvent,
  SyncEntityType,
} from '@shared/models/entity-sync.model';
import { EntitySyncService } from '@general/services/entity-sync.service';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { PlaylistToastService } from '@general/services/toast/playlist-toast.service';
import {
  Playlist,
  PlaylistOrderContext,
} from '@shared/models/playlist.model';
import { PlaylistStore } from './playlist.store';

describe('PlaylistStore', () => {
  let store: InstanceType<typeof PlaylistStore>;
  let syncEvents: Subject<EntitySyncEvent>;
  let playlistApiService: {
    getAllPlaylists: ReturnType<typeof vi.fn>;
    getDisplayOrder: ReturnType<typeof vi.fn>;
    reorderPlaylistRelative: ReturnType<typeof vi.fn>;
  };
  let toastService: {
    showLoadError: ReturnType<typeof vi.fn>;
  };

  const createOrder = (
    entityId: string,
    order: number,
    contextType: PlaylistOrderContext,
    contextId?: string
  ): DisplayOrder => ({
    id: `order-${contextType}-${entityId}`,
    entityId,
    order,
    entityType: OrderableEntityType.Playlist,
    contextType,
    contextId,
  });

  beforeEach(() => {
    vi.useFakeTimers();
    syncEvents = new Subject<EntitySyncEvent>();
    playlistApiService = {
      getAllPlaylists: vi.fn(() => of([] as Playlist[])),
      getDisplayOrder: vi.fn(() => of(new Map<string, DisplayOrder>())),
      reorderPlaylistRelative: vi.fn(() => of(new Map<string, DisplayOrder>())),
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

  it('does not overwrite parentOrderMaps[parentId] when load({}) completes after 500ms', () => {
    const landingOrderMap = new Map([
      ['parent-1', createOrder('parent-1', 0, PlaylistOrderContext.Landing)],
    ]);
    const parentOrderMap = new Map([
      [
        'child-b',
        createOrder('child-b', 0, PlaylistOrderContext.Parent, 'parent-1'),
      ],
      [
        'child-a',
        createOrder('child-a', 1, PlaylistOrderContext.Parent, 'parent-1'),
      ],
    ]);
    playlistApiService.getDisplayOrder.mockImplementation((parentId?: string) =>
      of(parentId ? parentOrderMap : landingOrderMap)
    );

    store.updateOrderMap('parent-1');
    expect(store.parentOrderMaps()['parent-1']).toBe(parentOrderMap);

    store.load({});
    vi.advanceTimersByTime(600);

    expect(store.latestOrderMap()).toBe(landingOrderMap);
    expect(store.parentOrderMaps()['parent-1']).toBe(parentOrderMap);
    expect(store.parentOrderMaps()['parent-1'].get('child-b')?.order).toBe(0);
    expect(store.parentOrderMaps()['parent-1'].get('child-a')?.order).toBe(1);
  });

  it('writes changeRelativeOrder with parentId into parentOrderMaps[parentId]', () => {
    const parentOrderMap = new Map([
      [
        'child-b',
        createOrder('child-b', 0, PlaylistOrderContext.Parent, 'parent-1'),
      ],
    ]);
    playlistApiService.reorderPlaylistRelative.mockReturnValue(
      of(parentOrderMap)
    );

    store.changeRelativeOrder({
      playlistId: 'child-b',
      anchorId: 'child-a',
      placement: DisplayOrderPlacement.BEFORE,
      parentId: 'parent-1',
    });

    expect(store.parentOrderMaps()['parent-1']).toBe(parentOrderMap);
    expect(store.latestOrderMap().size).toBe(0);
  });

  it('keeps root ordering as the default context', () => {
    store.load({});
    vi.advanceTimersByTime(500);

    expect(store.orderContextId()).toBeUndefined();
    expect(playlistApiService.getDisplayOrder).toHaveBeenCalledWith(undefined);
  });

  it('records context before the response and ignores unrelated reorders', () => {
    const pendingResponse = new Subject<Map<string, DisplayOrder>>();
    playlistApiService.getDisplayOrder.mockReturnValue(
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
    playlistApiService.getDisplayOrder
      .mockReturnValueOnce(oldResponse.asObservable())
      .mockReturnValueOnce(of(rootOrder));

    store.updateOrderMap('parent-1');
    store.updateOrderMap(undefined);
    oldResponse.next(new Map<string, DisplayOrder>());

    expect(store.orderContextId()).toBeUndefined();
    expect(store.latestOrderMap()).toBe(rootOrder);
    expect(store.parentOrderMaps()['parent-1']).toBeUndefined();
  });

  it('reports an order fetch error and allows subsequent refreshes', () => {
    const error = new Error('Order fetch failed');
    const orderMap = new Map<string, DisplayOrder>();
    playlistApiService.getDisplayOrder
      .mockReturnValueOnce(throwError(() => error))
      .mockReturnValueOnce(of(orderMap));

    store.updateOrderMap('parent-1');
    expect(toastService.showLoadError).toHaveBeenCalledWith(error);

    store.updateOrderMap('parent-1');
    expect(store.parentOrderMaps()['parent-1']).toBe(orderMap);
  });
});
