import {
  Component,
  computed,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PlaylistGridSmartComponent } from './playlist-grid/playlist-grid-smart/playlist-grid-smart.component';
import { MatButton } from '@angular/material/button';
import { DialogService } from '../../../../services/dialog.service';
import { CreatePlaylistModalComponent } from '../../modals/create-playlist-modal/create-playlist-modal.component';
import { PlaylistInsertQuery } from '@shared/models/playlist.model';
import { PlaylistStore } from '@general/stores/playlist.store';
import { combineLatest, map, of, switchMap, take } from 'rxjs';
import { Tag, TagData } from '@shared/models/tag.model';
import { TagApiService } from '@general/services/tag-api.service';
import { UiPreferencesApiService } from '@general';
import {
  UiPreferences,
  UiPreferencesKey,
} from '@shared/models/ui-preferences.model';
import { PlaylistParentFilterChange } from '../../components/playlist-parent-filter/playlist-parent-filter.component';

@Component({
  selector: 'app-playlists-landing-page',
  imports: [PlaylistGridSmartComponent, MatButton],
  templateUrl: './playlists-landing-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './playlists-landing-page.component.scss',
})
export class PlaylistsLandingPageComponent {
  readonly dialogService = inject(DialogService);
  readonly playlistStore = inject(PlaylistStore);
  readonly tagApiService = inject(TagApiService);
  private readonly uiPreferencesService = inject(UiPreferencesApiService);

  readonly uiPreferences = toSignal(
    this.uiPreferencesService
      .getUiPreferences(UiPreferencesKey.PLAYLISTS_LANDING)
      .pipe(take(1)),
    { initialValue: {} as UiPreferences }
  );

  readonly initialParentFilter = computed<PlaylistParentFilterChange>(
    () => this.uiPreferences()?.parentFilter ?? null
  );

  protected updateParentFilter(parentFilter: PlaylistParentFilterChange) {
    this.uiPreferencesService
      .patchUiPreferences(
        UiPreferencesKey.PLAYLISTS_LANDING,
        { parentFilter },
        false
      )
      .subscribe();
  }

  openCreateDialog() {
    const dialogRef = this.dialogService.open<
      CreatePlaylistModalComponent,
      PlaylistInsertQuery
    >(CreatePlaylistModalComponent);

    dialogRef.afterClosed$
      .pipe(
        switchMap((result) => {
          if (!result) {
            return of(result);
          }
          const tagsToCreate = result.tags.filter(
            (tag) => (tag as TagData).id === undefined
          );
          const tagsReady = result.tags.filter(
            (tag) => (tag as TagData).id !== undefined
          );
          if (tagsToCreate.length === 0) {
            return of(result);
          }

          const requests = tagsToCreate.map((tag: Tag) =>
            this.tagApiService.insertTag(tag)
          );
          return this.tagApiService.clearOrphanedTags().pipe(
            switchMap(() => {
              return combineLatest(requests);
            }),
            map((tags) => {
              return {
                ...result,
                tags: [...tagsReady, ...tags],
              } as PlaylistInsertQuery;
            })
          );
        })
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }
        this.playlistStore.insertNew(result);
      });
  }
}
