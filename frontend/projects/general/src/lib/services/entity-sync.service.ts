import { Service } from '@angular/core';
import { EntitySyncWindow } from '@general/models/api/entity-sync.model';
import { filter, Observable, Subject } from 'rxjs';
import {
  EntitySyncEvent,
  SyncEntityType,
} from '@shared/models/entity-sync.model';

@Service()
export class EntitySyncService {
  private window = <EntitySyncWindow>window;

  private entitySyncEventSub = new Subject<EntitySyncEvent>();

  constructor() {
    this.window.ENTITY_SYNC_API.onEntitySync((event) => {
      this.entitySyncEventSub.next(event);
    });
  }

  listenToEntitySync(entity: SyncEntityType): Observable<EntitySyncEvent> {
    return this.entitySyncEventSub
      .asObservable()
      .pipe(filter((event) => event.entityType === entity));
  }
}
