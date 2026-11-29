import { DatabaseProvider } from '../database/database-provider';
import {
  DisplayOrder,
  DisplayOrderBase,
  DisplayOrderMapQuery,
  DisplayOrderPlacement,
  OrderableEntityType,
  RelativeDisplayOrderQuery,
} from '@shared/models/display-order.model';
import { DatabaseProviderCreator } from '../database/database-provider-creator';
import { Logger } from '../utils/logger';
import { v4 as uuid } from 'uuid';
import { ipcMain } from 'electron';
import { DisplayOrderChannel } from '@shared/models/channels.model';
import { withAppError } from '../utils/ipc-handler';

export class DisplayOrderManager {
  private static instance: DisplayOrderManager;

  private logger = new Logger('DisplayOrder', 'magenta');
  private replaceQueue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly displayOrderProvider: DatabaseProvider<DisplayOrder>
  ) {}

  public static async getInstance(): Promise<DisplayOrderManager> {
    if (!this.instance) {
      const databaseCreator = DatabaseProviderCreator.create<DisplayOrder>();
      const databaseProvider = await databaseCreator
        .setTable('displayOrder')
        .setIdColumn('id')
        .complete();
      this.instance = new DisplayOrderManager(databaseProvider);
      this.instance.registerChannels();
    }
    return this.instance;
  }

  private registerChannels(): void {
    ipcMain.handle(
      DisplayOrderChannel.GET_ORDER_MAP,
      withAppError((_, query: DisplayOrderMapQuery) => {
        this.logger.log('Received request to get display order map', { query });
        return this.getOrderMap(
          query.entityType,
          query.contextType,
          query.contextId
        );
      })
    );
  }

  public async getOrderMap(
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<Map<string, DisplayOrder>> {
    const orderEntities = await this.getMatching(
      entityType,
      contextType,
      contextId
    );

    return orderEntities.reduce((map, entity) => {
      map.set(entity.entityId, entity);
      return map;
    }, new Map<string, DisplayOrder>());
  }

  public async getOrderedEntityIds(
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<string[]> {
    const orderEntities = await this.getMatching(
      entityType,
      contextType,
      contextId
    );

    return orderEntities
      .sort((a, b) => a.order - b.order)
      .map((e) => e.entityId);
  }

  public async appendEntity(
    entityId: string,
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<void> {
    const orderedEntityList = await this.getOrderedEntityIds(
      entityType,
      contextType,
      contextId
    );
    const newOrderEntity: Omit<DisplayOrder, 'id'> = {
      entityId,
      entityType,
      contextType,
      contextId,
      order: orderedEntityList.length,
    };
    await this.displayOrderProvider.create(newOrderEntity);
  }

  public async setDisplayOrder(
    entityId: string,
    newOrder: number,
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<void> {
    const orderedEntityList = await this.getMatching(
      entityType,
      contextType,
      contextId
    );
    const target = orderedEntityList.find((e) => e.entityId === entityId);

    if (!target) {
      this.logger.logErrorMessage('Cannot find entity to change order', {
        entityId,
        newOrder,
        entityType,
        contextType,
        contextId,
      });
      return;
    }

    const oldOrder = target.order;

    const validNewOrder = Math.max(
      0,
      Math.min(newOrder, orderedEntityList.length - 1)
    );

    if (oldOrder === validNewOrder) {
      return;
    }

    const updates = orderedEntityList.map((item) => {
      let updatedOrder = item.order;

      if (item.entityId === entityId) {
        updatedOrder = validNewOrder;
      } else if (
        oldOrder < validNewOrder &&
        item.order > oldOrder &&
        item.order <= validNewOrder
      ) {
        updatedOrder = item.order - 1;
      } else if (
        oldOrder > validNewOrder &&
        item.order >= validNewOrder &&
        item.order < oldOrder
      ) {
        updatedOrder = item.order + 1;
      }

      return updatedOrder !== item.order
        ? { ...item, order: updatedOrder }
        : item;
    });

    const changedEntities = updates.filter(
      (item, index) => item !== orderedEntityList[index]
    );

    await this.displayOrderProvider.replaceMultiple(changedEntities);
  }

  public async setRelativeDisplayOrder(
    query: RelativeDisplayOrderQuery,
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<Map<string, DisplayOrder>> {
    let orderedEntityList = await this.getMatching(
      entityType,
      contextType,
      contextId
    );
    let target = orderedEntityList.find((e) => e.entityId === query.entityId);
    if (!target) {
      this.logger.logErrorMessage(
        'Entity not found in display order context, appending target',
        {
          query,
        }
      );
      await this.appendEntity(
        query.entityId,
        entityType,
        contextType,
        contextId
      );
      orderedEntityList = await this.getMatching(
        entityType,
        contextType,
        contextId
      );
      target = orderedEntityList.find((e) => e.entityId === query.entityId);
    }
    let anchor: DisplayOrder | undefined = query.anchorEntityId
      ? orderedEntityList.find((e) => e.entityId === query.anchorEntityId)
      : undefined;
    if (query.anchorEntityId && !anchor) {
      this.logger.logErrorMessage(
        'Anchor not found in display order context, appending anchor',
        {
          query,
        }
      );
      await this.appendEntity(
        query.anchorEntityId,
        entityType,
        contextType,
        contextId
      );
      orderedEntityList = await this.getMatching(
        entityType,
        contextType,
        contextId
      );
      anchor = orderedEntityList.find(
        (e) => e.entityId === query.anchorEntityId
      );
    }

    const newOrder = this.resolveAbsoluteOrder(
      orderedEntityList,
      anchor,
      query.placement,
      target
    );
    await this.setDisplayOrder(
      query.entityId,
      newOrder,
      entityType,
      contextType,
      contextId
    );
    return await this.getOrderMap(entityType, contextType, contextId);
  }

  public async replaceCollection(
    batch: DisplayOrderBase[],
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ) {
    const run = async () => {
      this.logger.log('Replacing collection of orders', {
        entityType,
        contextType,
        contextId,
        data: batch,
      });
      await this.displayOrderProvider.deleteMultiple((item) =>
        this.matchingFunction(item, entityType, contextType, contextId)
      );
      this.logger.log('Old data deleted for replace', {
        entityType,
        contextType,
        contextId,
      });
      return await this.displayOrderProvider.createMultiple(
        batch.map((base) => ({
          ...base,
          entityType,
          contextType,
          contextId,
          id: uuid(),
        }))
      );
    };
    const next = this.replaceQueue.then(run, run);
    this.replaceQueue = next;
    return await next;
  }

  public async deleteCollection(
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<void> {
    await this.displayOrderProvider.deleteMultiple((item) =>
      this.matchingFunction(item, entityType, contextType, contextId)
    );
  }

  public async removeFromCollection(
    entityId: string,
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<void> {
    const orderedIds = await this.getOrderedEntityIds(
      entityType,
      contextType,
      contextId
    );
    const filteredIds = orderedIds.filter((id) => id !== entityId);

    if (filteredIds.length === orderedIds.length) {
      return;
    }

    if (!filteredIds.length) {
      await this.deleteCollection(entityType, contextType, contextId);
      return;
    }

    const batch = filteredIds.map(
      (val, index) =>
        ({
          entityId: val,
          order: index,
        }) as DisplayOrderBase
    );

    await this.replaceCollection(batch, entityType, contextType, contextId);
  }

  public async repairCollection<T>(
    items: T[],
    idField: keyof T,
    sortFn: (
      a: T,
      orderA: number | undefined,
      b: T,
      orderB: number | undefined
    ) => number,
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<Map<string, DisplayOrder>> {
    if (items.length === 0) {
      this.logger.logErrorMessage(
        'Refusing to repair collection with empty list of items',
        {
          context: { entityType, contextType, contextId },
        }
      );
      return this.getOrderMap(entityType, contextType, contextId);
    }
    const healedRecords: DisplayOrderBase[] = [];

    const currentOrderMap = await this.getOrderMap(
      entityType,
      contextType,
      contextId
    );

    items
      .sort((a, b) =>
        sortFn(
          a,
          currentOrderMap.get(a[idField] as string)?.order,
          b,
          currentOrderMap.get(b[idField] as string)?.order
        )
      )
      .forEach((item, index) => {
        healedRecords.push({
          entityId: item[idField] as string,
          order: index,
        });
      });

    const newOrder = await this.replaceCollection(
      healedRecords,
      entityType,
      contextType,
      contextId
    );

    return new Map(newOrder.map((r) => [r.entityId, r]));
  }

  private async getMatching(
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): Promise<DisplayOrder[]> {
    await this.replaceQueue;
    const matching = await this.displayOrderProvider.getMatching((orderItem) =>
      this.matchingFunction(orderItem, entityType, contextType, contextId)
    );

    const sorted = matching.sort((a, b) => a.order - b.order);
    const seen = new Set<string>();
    const unique: DisplayOrder[] = [];
    let needsRepair = false;

    for (const item of sorted) {
      if (seen.has(item.entityId)) {
        needsRepair = true;
        continue;
      }
      if (item.order !== unique.length) {
        needsRepair = true;
      }
      seen.add(item.entityId);
      unique.push(item);
    }

    if (needsRepair) {
      return await this.replaceCollection(
        unique.map((item, index) => ({
          entityId: item.entityId,
          order: index,
        })),
        entityType,
        contextType,
        contextId
      );
    }

    return unique;
  }

  /**
   * Returns true if `orderItem` matches `entityType, `contextType` and `contextId`.
   */
  private matchingFunction(
    orderItem: DisplayOrder,
    entityType: OrderableEntityType,
    contextType: string,
    contextId?: string
  ): boolean {
    if (orderItem.entityType !== entityType) {
      return false;
    }
    if (orderItem.contextType !== contextType) {
      return false;
    }
    return !(contextId && orderItem.contextId !== contextId);
  }

  private resolveAbsoluteOrder(
    orderedEntityList: DisplayOrder[],
    anchor: DisplayOrder | undefined,
    placement: DisplayOrderPlacement,
    target?: DisplayOrder
  ) {
    if (!anchor) {
      return placement === DisplayOrderPlacement.BEFORE
        ? 0
        : orderedEntityList.length - 1;
    }

    const anchorEffectiveOrder =
      target && target.order < anchor.order ? anchor.order - 1 : anchor.order;
    return placement === DisplayOrderPlacement.BEFORE
      ? anchorEffectiveOrder
      : anchorEffectiveOrder + 1;
  }
}
