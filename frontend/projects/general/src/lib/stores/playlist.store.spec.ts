import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { PlaylistStore } from './playlist.store';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { PlaylistToastService } from '@general/services/toast/playlist-toast.service';
import {
  Playlist,
  PlaylistOrderContext,
} from '@shared/models/playlist.model';
import {
  DisplayOrder,
  DisplayOrderPlacement,
  OrderableEntityType,
} from '@shared/models/display-order.model';

describe('PlaylistStore', () => {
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

  const mockPlaylists: Playlist[] = [
    {
      id: 'parent-1',
      name: 'Parent',
      tags: [],
      trackIds: [],
      order: 0,
      childrenIds: ['child-a', 'child-b'],
      dateCreated: new Date(),
      dateUpdated: new Date(),
    },
    {
      id: 'child-a',
      name: 'Child A',
      tags: [],
      trackIds: [],
      order: 1,
      ownershipId: 'parent-1',
      dateCreated: new Date(),
      dateUpdated: new Date(),
    },
    {
      id: 'child-b',
      name: 'Child B',
      tags: [],
      trackIds: [],
      order: 2,
      ownershipId: 'parent-1',
      dateCreated: new Date(),
      dateUpdated: new Date(),
    },
  ];

  let landingOrderMap: Map<string, DisplayOrder>;
  let parentOrderMap: Map<string, DisplayOrder>;
  let apiMock: {
    getAllPlaylists: ReturnType<typeof vi.fn>;
    getDisplayOrder: ReturnType<typeof vi.fn>;
    reorderPlaylistRelative: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.useFakeTimers();

    landingOrderMap = new Map([
      ['parent-1', createOrder('parent-1', 0, PlaylistOrderContext.Landing)],
      ['child-a', createOrder('child-a', 1, PlaylistOrderContext.Landing)],
      ['child-b', createOrder('child-b', 2, PlaylistOrderContext.Landing)],
    ]);

    parentOrderMap = new Map([
      [
        'child-b',
        createOrder('child-b', 0, PlaylistOrderContext.Parent, 'parent-1'),
      ],
      [
        'child-a',
        createOrder('child-a', 1, PlaylistOrderContext.Parent, 'parent-1'),
      ],
    ]);

    apiMock = {
      getAllPlaylists: vi.fn().mockReturnValue(of(mockPlaylists)),
      getDisplayOrder: vi.fn((parentId?: string) =>
        of(parentId ? parentOrderMap : landingOrderMap)
      ),
      reorderPlaylistRelative: vi.fn().mockReturnValue(of(parentOrderMap)),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: PlaylistApiService, useValue: apiMock },
        {
          provide: PlaylistToastService,
          useValue: {
            showLoadError: vi.fn(),
            showInsertSuccess: vi.fn(),
            showInsertError: vi.fn(),
            showUpdateSuccess: vi.fn(),
            showUpdateError: vi.fn(),
            showTracksAddedSuccess: vi.fn(),
            showTracksAddedError: vi.fn(),
            showDeleteSuccess: vi.fn(),
            showDeleteError: vi.fn(),
          },
        },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not overwrite parentOrderMaps[parentId] when load({}) completes after 500ms', () => {
    const store = TestBed.inject(PlaylistStore);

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
    const store = TestBed.inject(PlaylistStore);

    store.changeRelativeOrder({
      playlistId: 'child-b',
      anchorId: 'child-a',
      placement: DisplayOrderPlacement.BEFORE,
      parentId: 'parent-1',
    });

    expect(store.parentOrderMaps()['parent-1']).toBe(parentOrderMap);
    expect(store.latestOrderMap().size).toBe(0);
  });
});
