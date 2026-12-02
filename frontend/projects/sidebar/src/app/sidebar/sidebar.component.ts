import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import { RedirectPath, RedirectRequest } from '@shared/models/redirect.model';
import { SidebarItem } from '../../models/sidebar.model';
import { SidebarItemComponent } from './sidebar-item/sidebar-item.component';
import { RedirectService } from '@general';
import { PlaylistStore } from '@general/stores/playlist.store';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { StreamSettingsComponent } from '../stream-settings/stream-settings.component';

@Component({
  selector: 'app-sidebar',
  imports: [SidebarItemComponent, StreamSettingsComponent],
  templateUrl: './sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly redirectService = inject(RedirectService);
  private readonly playlistApiService = inject(PlaylistApiService);
  readonly playlistStore = inject(PlaylistStore);

  readonly playlists = computed(() => {
    const items = this.playlistStore.entities();
    const orderMap = this.playlistStore.latestOrderMap();
    return [...items]
      .sort((a, b) => {
        const orderA = orderMap.get(a.id)?.order ?? Number.MAX_SAFE_INTEGER;
        const orderB = orderMap.get(b.id)?.order ?? Number.MAX_SAFE_INTEGER;
        return orderA - orderB;
      })
      .filter((item) => !item.ownershipId);
  });

  readonly activePath = toSignal(
    this.redirectService.redirect$.pipe(filter((v) => v !== null)),
    { initialValue: null }
  );

  readonly activeRootPlaylistId = computed<string | null>(() => {
    const activeRequest = this.activePath();
    if (activeRequest?.path !== RedirectPath.PLAYLISTS) {
      return null;
    }
    const playlistId = activeRequest.params?.['playlistId'];
    if (!playlistId) {
      return null;
    }
    const entityMap = this.playlistStore.entityMap();
    const visited = new Set<string>();
    let current = entityMap[playlistId];
    let currentId: string = playlistId;
    while (current?.ownershipId && !visited.has(currentId)) {
      visited.add(currentId);
      currentId = current.ownershipId;
      current = entityMap[currentId];
    }
    return currentId;
  });

  readonly items = computed<SidebarItem[]>(() => {
    const activeRequest = this.activePath();
    const activePath = activeRequest?.path ?? RedirectPath.HOME;
    const activeRootPlaylistId = this.activeRootPlaylistId();
    return [
      {
        title: 'Home',
        redirectRequest: { path: RedirectPath.HOME },
        active: activePath === RedirectPath.HOME,
      },
      {
        title: 'Library',
        redirectRequest: { path: RedirectPath.LIBRARY },
        active: activePath === RedirectPath.LIBRARY,
      },
      {
        title: 'Playlists',
        redirectRequest: { path: RedirectPath.PLAYLISTS },
        active: activePath === RedirectPath.PLAYLISTS,
        children: this.playlists().map((playlist) => ({
          title: playlist.name,
          redirectRequest: {
            path: RedirectPath.PLAYLISTS,
            params: { playlistId: playlist.id },
          },
          active:
            activePath === RedirectPath.PLAYLISTS &&
            activeRootPlaylistId === playlist.id,
        })),
      },
      {
        title: 'Sound Effects',
        redirectRequest: { path: RedirectPath.SOUND_EFFECTS },
        active: activePath === RedirectPath.SOUND_EFFECTS,
      },
      {
        title: 'Scenes',
        redirectRequest: { path: RedirectPath.SCENES },
        active:
          activePath === RedirectPath.SCENES ||
          activePath === RedirectPath.SESSIONS,
        children: [
          {
            title: 'Scenes',
            redirectRequest: { path: RedirectPath.SCENES },
            active: activePath === RedirectPath.SCENES,
          },
          {
            title: 'Sessions',
            redirectRequest: { path: RedirectPath.SESSIONS },
            active: activePath === RedirectPath.SESSIONS,
          },
        ],
      },
      {
        title: 'Tags',
        redirectRequest: { path: RedirectPath.TAGS },
        active: activePath === RedirectPath.TAGS,
      },
      {
        title: 'Settings',
        redirectRequest: { path: RedirectPath.SETTINGS },
        active: activePath === RedirectPath.SETTINGS,
      },
    ];
  });

  ngOnInit() {
    this.playlistApiService
      .onPlaylistsChanged()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.playlistStore.load({});
      });

    setTimeout(() => {
      this.playlistStore.load({});
    }, 250);
  }

  triggerRedirect(request: RedirectRequest) {
    this.redirectService.triggerRedirect(request);
  }
}
