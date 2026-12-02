import { DestroyRef, inject, Injectable, NgZone } from '@angular/core';
import { RedirectService } from '@general';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { RedirectPath, RedirectRequest } from '@shared/models/redirect.model';
import { playlistRouteStrings } from '../modules/playlist/playlist-route-strings';
import { routesStrings } from '../routes-strings';
import { libraryRouteStrings } from '../modules/library/library-route-strings';
import { homeRouteStrings } from '../modules/home/home-route-strings';
import { settingsRouteStrings } from '../modules/settings/settings-route-strings';
import { soundEffectsRouteStrings } from '../modules/sound-effects/sound-effects-route-strings';
import { scenesRouteStrings } from '../modules/scenes/scenes-route-strings';
import { sessionsRouteStrings } from '../modules/sessions/sessions-route-strings';
import { tagRouteStrings } from '../modules/tags/tag-route-strings';

@Injectable({
  providedIn: 'root',
})
export class RoutingListenerService {
  private readonly redirectService = inject(RedirectService);
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private isInitialized = false;

  constructor() {}

  initialize(): void {
    if (this.isInitialized) {
      return;
    }

    this.redirectService.redirect$
      .pipe(
        filter((redirect): redirect is RedirectRequest => redirect !== null),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((redirect) => {
        void this.ngZone.run(() => this.navigateForRedirect(redirect));
      });

    this.isInitialized = true;
  }

  private async navigateForRedirect(redirect: RedirectRequest): Promise<void> {
    try {
      switch (redirect.path) {
        // Home
        case RedirectPath.HOME:
          await this.router.navigate([
            routesStrings.home,
            homeRouteStrings.home,
          ]);
          break;

        // Playlists
        case RedirectPath.PLAYLISTS:
          const playlistId = redirect.params?.['playlistId'];
          if (playlistId) {
            await this.router.navigate([
              routesStrings.playlists,
              playlistRouteStrings.detail,
              playlistId,
            ]);
          } else {
            await this.router.navigate([
              routesStrings.playlists,
              playlistRouteStrings.playlists,
            ]);
          }
          break;

        // Library
        case RedirectPath.LIBRARY:
          await this.router.navigate([
            routesStrings.library,
            libraryRouteStrings.library,
          ]);
          break;

        // Tags
        case RedirectPath.TAGS:
          const tagId: string | undefined = redirect.params?.['tagId'];
          if (tagId) {
            await this.router.navigate([
              routesStrings.tags,
              tagRouteStrings.detail,
              tagId,
            ]);
            break;
          }
          await this.router.navigate([routesStrings.tags]);
          break;

        // Settings
        case RedirectPath.SETTINGS:
          await this.router.navigate([
            routesStrings.settings,
            settingsRouteStrings.general,
          ]);
          break;

        // Sound Effects
        case RedirectPath.SOUND_EFFECTS:
          const soundEffectId: string | undefined =
            redirect.params?.['soundEffectId'];

          if (soundEffectId) {
            await this.router.navigate([
              routesStrings.soundEffects,
              soundEffectsRouteStrings.library,
              soundEffectId,
            ]);
            break;
          }
          await this.router.navigate([
            routesStrings.soundEffects,
            soundEffectsRouteStrings.library,
          ]);
          break;

        // Scenes
        case RedirectPath.SCENES:
          const sceneId: string | undefined = redirect.params?.['sceneId'];
          if (sceneId) {
            await this.router.navigate([
              routesStrings.scenes,
              scenesRouteStrings.sceneDetail,
              sceneId,
            ]);
            break;
          }

          await this.router.navigate([
            routesStrings.scenes,
            scenesRouteStrings.scenesLanding,
          ]);
          break;

        // Sessions
        case RedirectPath.SESSIONS:
          const sessionId: string | undefined = redirect.params?.['sessionId'];
          if (sessionId) {
            await this.router.navigate([
              routesStrings.sessions,
              sessionsRouteStrings.sessionDetail,
              sessionId,
            ]);
            break;
          }
          await this.router.navigate([
            routesStrings.sessions,
            sessionsRouteStrings.sessionsLanding,
          ]);
          break;
        default:
          console.error(`Unknow redirect to: ${redirect.path}`);
          break;
      }
    } catch (error) {
      console.error(`Failed to navigate for redirect "${redirect.path}":`, error);
    }
  }
}
