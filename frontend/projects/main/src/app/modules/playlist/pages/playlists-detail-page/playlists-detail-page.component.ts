import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { Playlist } from '@shared/models/playlist.model';
import { AudioTrack, Track } from '@shared/models/track.model';
import { SongsTableComponent } from '../../../library/pages/library-landing-page/songs-table/songs-table.component';
import { PlayPauseButtonComponent } from '@general/components/buttons/play-pause-button/play-pause-button.component';
import { ButtonSize, ButtonType, RedirectService } from '@general';
import { ActionsMenuConfig } from '@general/components/display/actions-menu/actions-menu.component';
import { actionsIconSet } from '@general/icons/icons';
import { MatButton } from '@angular/material/button';
import { LucideDynamicIcon } from '@lucide/angular';
import { QueryOptions } from '@shared/models/request.model';
import { SwitchComponent } from '@general/components/controls/switch/switch.component';
import { CollapsibleSectionComponent } from '@general/components/display/collapsible-section/collapsible-section.component';
import { ChildPlaylistActionsSmartComponent } from './child-playlist-actions/child-playlist-actions-smart/child-playlist-actions-smart.component';
import { TagListSmartComponent } from '@general/components/display/tag-list/tag-list-smart/tag-list-smart.component';
import { FilesDropInZoneComponent } from '../../../../components/drag-and-drop/files-drop-in-zone.component';
import { createPlaylistContext } from '../../../../models/track-highlight.model';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { MenuCloseReason } from '@angular/material/menu';
import { PlaylistGridComponent } from '../playlists-landing-page/playlist-grid/playlist-grid.component';
import { PlaylistWithTagData } from '@general/models/playlist.model';
import { GridPlaylistSizeConfig } from '../../../../models/grid-item-size-config.model';
import { MediumSizeGridItemConfig } from '../../../../models/grid.model';
import { addXAxisScrolling } from '@general/utils/add-x-axis-scrolling';
import { scrollPageUp } from '@general/utils/scroll-page-up';
import { RedirectPath } from '@shared/models/redirect.model';
import { ReturnBackButtonComponent } from '../../../../components/return-back-button/return-back-button.component';
import { NoHistoryNavigation } from '../../../../components/return-back-button/return-back-button.types';
import { DEFAULT_PAGE_SIZE } from '../../../../models/pagination.model';

@Component({
  selector: 'app-playlists-detail-page',
  imports: [
    SongsTableComponent,
    PlayPauseButtonComponent,
    MatButton,
    LucideDynamicIcon,
    SwitchComponent,
    CollapsibleSectionComponent,
    ChildPlaylistActionsSmartComponent,
    TagListSmartComponent,
    FilesDropInZoneComponent,
    PlaylistGridComponent,
    ReturnBackButtonComponent,
  ],
  templateUrl: './playlists-detail-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './playlists-detail-page.component.scss',
})
export class PlaylistsDetailPageComponent {
  readonly redirectService = inject(RedirectService);

  readonly playlist = input.required<Playlist | null>();
  readonly playlistImageUrl = input<string | null>();
  readonly tracks = input.required<Track[]>();
  readonly playlistPlaying = input<boolean>(false);
  readonly playingPlaylistId = input<string | null>(null);
  readonly playingTrackId = input<string | undefined>();
  readonly includeChildren = input<boolean>(false);
  readonly songActionsMenuConfig = input<ActionsMenuConfig<Track, Playlist>[]>(
    []
  );
  readonly parentPlaylist = input<Playlist | null>(null);
  readonly childrenPlaylists = input<Playlist[]>([]);
  readonly childrenPlaylistImageMap = input<Record<string, string | null>>({});
  readonly initialPageSize = input<number>(DEFAULT_PAGE_SIZE);

  readonly playPlaylist = output();
  readonly playChildPlaylist = output<string>();
  readonly playTrack = output<Track>();
  readonly pause = output();
  readonly queryChange = output<QueryOptions>();
  readonly openAddTracks = output<void>();
  readonly includeChildrenChange = output<boolean>();
  readonly editPlaylist = output<void>();
  readonly deletePlaylist = output<void>();
  readonly openDiscover = output<void>();
  readonly audioDropped = output<AudioTrack[]>();
  readonly reorderChildren = output<CdkDragDrop<PlaylistWithTagData[]>>();
  readonly actionMenuClosed = output<MenuCloseReason | string>();
  readonly pageSizeChange = output<number>();

  readonly noTracksWarning =
    'There are no tracks yet. You need to add some from Library or through the Discover mode.';

  readonly childrenPlaylistsTagged = computed<PlaylistWithTagData[]>(() => {
    return this.childrenPlaylists().map(
      (playlist: Playlist): PlaylistWithTagData => ({
        ...playlist,
        tags: [],
      })
    );
  });

  readonly childrenSectionConfig = computed(() => {
    if (!this.playlist()) {
      return [] as {
        value: Playlist[];
        title: string;
        template: TemplateRef<{ $implicit: Playlist[] }>;
      }[];
    }
    return [
      {
        value: this.childrenPlaylists(),
        title: 'Child Playlists',
        template: this.childrenSectionTemplate(),
      },
    ];
  });

  readonly trackHighlightContext = computed(() => {
    const playlist = this.playlist();
    if (!playlist) {
      return;
    }
    return createPlaylistContext(playlist.id);
  });

  readonly backToParentNavigation = computed<NoHistoryNavigation | undefined>(
    () => {
      const parentPlaylist = this.parentPlaylist();
      if (!parentPlaylist) {
        return;
      }
      return {
        redirect: {
          path: RedirectPath.PLAYLISTS,
          params: {
            playlistId: parentPlaylist.id,
          },
        },
        text: `Back to ${parentPlaylist.name}`,
      };
    }
  );

  readonly childrenSectionTemplate =
    viewChild.required<TemplateRef<{ $implicit: Playlist[] }>>(
      'childrenTemplate'
    );
  readonly childPlaylistGridRef = viewChild<
    PlaylistGridComponent,
    ElementRef<HTMLElement>
  >(PlaylistGridComponent, {
    read: ElementRef,
  });

  readonly buttonType = ButtonType.Flat;
  readonly buttonSize: ButtonSize = 'large';
  readonly playButtonState = computed<'play' | 'pause'>(() => {
    return this.playlistPlaying() ? 'pause' : 'play';
  });
  readonly addTracksIcon = actionsIconSet.AddIcon;
  protected childrenGridConfig: GridPlaylistSizeConfig = {
    ...MediumSizeGridItemConfig,
    trackCountSize: 14,
    titleBold: false,
    showTags: false,
    hideTracks: false,
    hideParentInfo: true,
  };
  protected readonly SCROLL_TIMEOUT = 250;
  private previousPlaylistId: string | undefined;

  constructor() {
    effect(() => {
      const id = this.playlist()?.id;
      if (id && id !== this.previousPlaylistId) {
        this.previousPlaylistId = id;
        void scrollPageUp(this.SCROLL_TIMEOUT);
      }
    });

    effect((onCleanup) => {
      const gridElement =
        this.childPlaylistGridRef()?.nativeElement.querySelector<HTMLElement>(
          '.grid-content'
        );
      const cleanup = addXAxisScrolling(gridElement);
      onCleanup(cleanup);
    });
  }

  playPauseClicked(state: 'play' | 'pause') {
    if (state === 'play') {
      return this.playPlaylist.emit();
    }
    this.pause.emit();
  }

  protected toggleIncludeChildren(include: boolean) {
    this.includeChildrenChange.emit(include);
  }

  protected childPlaylistDropped(event: CdkDragDrop<PlaylistWithTagData[]>) {
    this.reorderChildren.emit(event);
  }

  protected navigateToChildPlaylist(playlistId: string) {
    this.redirectService.triggerRedirect({
      path: RedirectPath.PLAYLISTS,
      params: {
        playlistId,
      },
    });
  }
}
