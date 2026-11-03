import { ipcRenderer } from 'electron';
import { EntitySyncChannel } from '@shared/models/channels.model';
import { EntitySyncEvent } from '@shared/models/entity-sync.model';

const onEntitySync = (
  listenerFn: (event: EntitySyncEvent) => void | Promise<void>
) => {
  ipcRenderer.addListener(
    EntitySyncChannel.CHANGED,
    async (_, event: EntitySyncEvent) => {
      await listenerFn(event);
    }
  );
};

export default {
  onEntitySync,
};
