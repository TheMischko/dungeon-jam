import { describe, expect, it, vi } from 'vitest';
import {
  DisplayOrder,
  DisplayOrderPlacement,
  OrderableEntityType,
} from '@shared/models/display-order.model';
import { DatabaseProvider } from '../database/database-provider';
import { mockElectron } from '../testing/mocks/mock-electron';
import { DisplayOrderManager } from './display-order.manager';

vi.mock('electron', () => mockElectron);

function createMockProvider(initialStore: DisplayOrder[]) {
  let store = [...initialStore];
  let idSeq = 100;
  const provider = {
    getMatching: vi.fn(async (fn: (item: DisplayOrder) => boolean) =>
      store.filter(fn)
    ),
    create: vi.fn(async (item: Omit<DisplayOrder, 'id'>) => {
      const created: DisplayOrder = { ...item, id: `gen-${++idSeq}` };
      store = [...store, created];
      return created;
    }),
    deleteMultiple: vi.fn(async (fn: (item: DisplayOrder) => boolean) => {
      store = store.filter((item) => !fn(item));
      return true;
    }),
    createMultiple: vi.fn(async (items: DisplayOrder[]) => {
      store = [...store, ...items];
      return items;
    }),
    replaceMultiple: vi.fn(async (items: DisplayOrder[]) => {
      const map = new Map(items.map((i) => [i.id, i]));
      store = store.map((item) => map.get(item.id) ?? item);
      return items;
    }),
    getStore: () => store,
  };
  return provider;
}

describe('DisplayOrderManager', () => {
  it('heals duplicate and non-contiguous order records before applying relative reorder', async () => {
    const provider = createMockProvider([
      {
        id: '1',
        entityId: 'scene-18',
        order: 8,
        entityType: OrderableEntityType.Scene,
        contextType: 'landing',
      },
      {
        id: '2',
        entityId: 'scene-19',
        order: 8,
        entityType: OrderableEntityType.Scene,
        contextType: 'landing',
      },
      {
        id: '3',
        entityId: 'scene-20',
        order: 9,
        entityType: OrderableEntityType.Scene,
        contextType: 'landing',
      },
      {
        id: '4',
        entityId: 'scene-18',
        order: 8,
        entityType: OrderableEntityType.Scene,
        contextType: 'landing',
      },
    ]);

    const manager = new DisplayOrderManager(
      provider as unknown as DatabaseProvider<DisplayOrder>
    );

    const afterMove20Between18And19 = await manager.setRelativeDisplayOrder(
      {
        entityId: 'scene-20',
        anchorEntityId: 'scene-19',
        placement: DisplayOrderPlacement.BEFORE,
      },
      OrderableEntityType.Scene,
      'landing'
    );

    expect(afterMove20Between18And19.get('scene-18')?.order).toBe(0);
    expect(afterMove20Between18And19.get('scene-20')?.order).toBe(1);
    expect(afterMove20Between18And19.get('scene-19')?.order).toBe(2);

    const afterMove18Between20And19 = await manager.setRelativeDisplayOrder(
      {
        entityId: 'scene-18',
        anchorEntityId: 'scene-20',
        placement: DisplayOrderPlacement.AFTER,
      },
      OrderableEntityType.Scene,
      'landing'
    );

    expect(afterMove18Between20And19.get('scene-20')?.order).toBe(0);
    expect(afterMove18Between20And19.get('scene-18')?.order).toBe(1);
    expect(afterMove18Between20And19.get('scene-19')?.order).toBe(2);
  });

  it('deletes the last item in a collection without calling createMultiple([])', async () => {
    const provider = createMockProvider([
      {
        id: '1',
        entityId: 'only-child',
        order: 0,
        entityType: OrderableEntityType.Playlist,
        contextType: 'parent',
        contextId: 'parent-1',
      },
    ]);

    const manager = new DisplayOrderManager(
      provider as unknown as DatabaseProvider<DisplayOrder>
    );

    await manager.removeFromCollection(
      'only-child',
      OrderableEntityType.Playlist,
      'parent',
      'parent-1'
    );

    expect(provider.getStore()).toEqual([]);
    expect(provider.createMultiple).not.toHaveBeenCalled();
  });

  it('strictly isolates undefined contextId from scoped contextId records', async () => {
    const provider = createMockProvider([
      {
        id: '1',
        entityId: 'root-item',
        order: 0,
        entityType: OrderableEntityType.Playlist,
        contextType: 'shared',
      },
      {
        id: '2',
        entityId: 'scoped-item',
        order: 0,
        entityType: OrderableEntityType.Playlist,
        contextType: 'shared',
        contextId: 'parent-1',
      },
    ]);

    const manager = new DisplayOrderManager(
      provider as unknown as DatabaseProvider<DisplayOrder>
    );

    const rootIds = await manager.getOrderedEntityIds(
      OrderableEntityType.Playlist,
      'shared'
    );
    const scopedIds = await manager.getOrderedEntityIds(
      OrderableEntityType.Playlist,
      'shared',
      'parent-1'
    );

    expect(rootIds).toEqual(['root-item']);
    expect(scopedIds).toEqual(['scoped-item']);
  });

  it('serializes concurrent appendEntity calls without duplicate order indices', async () => {
    const provider = createMockProvider([]);
    const manager = new DisplayOrderManager(
      provider as unknown as DatabaseProvider<DisplayOrder>
    );

    await Promise.all([
      manager.appendEntity('s1', OrderableEntityType.Scene, 'landing'),
      manager.appendEntity('s2', OrderableEntityType.Scene, 'landing'),
      manager.appendEntity('s3', OrderableEntityType.Scene, 'landing'),
    ]);

    const ordered = await manager.getOrderedEntityIds(
      OrderableEntityType.Scene,
      'landing'
    );
    expect(ordered).toEqual(['s1', 's2', 's3']);
    expect(provider.getStore().map((r) => r.order)).toEqual([0, 1, 2]);
  });
});
