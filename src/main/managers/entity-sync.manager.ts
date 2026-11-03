import { ViewManager } from './view.manager';
import { EntitySyncChannel } from '@shared/models/channels.model';
import { EntitySyncEvent } from '@shared/models/entity-sync.model';
import { Logger } from '../utils/logger';

export class EntitySyncManager {
  private static _instance: EntitySyncManager;

  private static logger = new Logger('EntitySyncManager', 'blue');

  constructor(private viewManager: ViewManager) {}

  public static async getInstance(): Promise<EntitySyncManager> {
    if (!this._instance) {
      const viewManager = await ViewManager.getInstance();
      this._instance = new EntitySyncManager(viewManager);
    }
    return this._instance;
  }

  public emitSyncEvent(event: EntitySyncEvent, senderId?: number): void {
    EntitySyncManager.logger.log(`Emitting Sync event for ${event.entityType}`, { event });
    this.viewManager.broadcast(
      EntitySyncChannel.CHANGED,
      senderId ?? null,
      event
    );
  }
}