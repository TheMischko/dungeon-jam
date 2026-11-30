import { EntitySyncEvent } from '@shared/models/entity-sync.model';

export type EntitySyncWindow = Window &
  typeof globalThis & {
    ENTITY_SYNC_API: {
      onEntitySync: (
        listenerFn: (event: EntitySyncEvent) => void | Promise<void>
      ) => void;
    };
  };
