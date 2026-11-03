import { TestBed } from '@angular/core/testing';
import { EntitySyncService } from './entity-sync.service';

describe('EntitySyncService', () => {
  let service: EntitySyncService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EntitySyncService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
