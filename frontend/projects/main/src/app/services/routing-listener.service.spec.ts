import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { RedirectService } from '@general';
import { RedirectPath, RedirectRequest } from '@shared/models/redirect.model';

import { RoutingListenerService } from './routing-listener.service';

describe('RoutingListenerService', () => {
  let service: RoutingListenerService;
  let redirectSubject: Subject<RedirectRequest | null>;
  let navigateSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    redirectSubject = new Subject<RedirectRequest | null>();
    navigateSpy = vi.fn().mockResolvedValue(true);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: RedirectService,
          useValue: { redirect$: redirectSubject.asObservable() },
        },
        {
          provide: Router,
          useValue: { navigate: navigateSpy },
        },
      ],
    });
    service = TestBed.inject(RoutingListenerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('navigates immediately on Playlists and Settings redirects even when reset to null right after', () => {
    service.initialize();

    redirectSubject.next({ path: RedirectPath.PLAYLISTS });
    redirectSubject.next(null);
    redirectSubject.next({ path: RedirectPath.SETTINGS });
    redirectSubject.next(null);

    expect(navigateSpy).toHaveBeenCalledWith(['playlists', 'playlists']);
    expect(navigateSpy).toHaveBeenCalledWith(['settings', 'general']);
  });
});
