import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatButton } from '@angular/material/button';
import { OrderedSelectionPickerComponent } from '../../ordered-selection-picker/ordered-selection-picker.component';
import { SongsTableComponent } from '../../../modules/library/pages/library-landing-page/songs-table/songs-table.component';
import { AudioPlayerService } from '../../../services/audio-player.service';
import { UiPreferencesApiService } from '@general';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Track } from '@shared/models/track.model';
import { QueryOptions } from '@shared/models/request.model';
import {
  UiPreferences,
  UiPreferencesKey,
} from '@shared/models/ui-preferences.model';
import { debounceTime, Subscription, take, tap } from 'rxjs';
import { DEFAULT_PAGE_SIZE } from '../../../models/pagination.model';
import { TrackService } from '../../../services/track.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PlayingTrackState } from '../../../models/playback.model';

@Component({
  imports: [MatButton, OrderedSelectionPickerComponent, SongsTableComponent],
  selector: 'app-track-select-editor-modal',
  styleUrl: './track-select-editor-modal.component.scss',
  templateUrl: './track-select-editor-modal.component.html',
})
export class TrackSelectEditorModalComponent {
  protected audioPlayerService = inject(AudioPlayerService);
  protected uiPreferencesService = inject(UiPreferencesApiService);
  protected trackService = inject(TrackService);
  protected destroyRef = inject(DestroyRef);

  readonly dialogRef = inject(MatDialogRef);
  readonly data: TrackSelectEditorData = inject(MAT_DIALOG_DATA);

  readonly tracks = signal<Track[]>([]);
  readonly tracksLoading = signal<boolean>(false);
  readonly tracksQuery = signal<QueryOptions>({});
  readonly uiPreferences = signal<UiPreferences>({} as UiPreferences);
  readonly selection = signal<Track[]>([]);
  readonly selectAllState = signal<'checked' | 'unchecked' | 'indeterminate'>(
    'unchecked'
  );
  readonly trackIdPlaying = signal<string | null>(null);
  protected trackPlayingSubscription: Subscription | undefined;

  protected readonly initialPageSize = computed(
    () => this.uiPreferences().pageSize ?? DEFAULT_PAGE_SIZE
  );

  private selectionInitialized: boolean = false;

  constructor() {
    this.uiPreferencesService
      .getUiPreferences(UiPreferencesKey.SCENE_INTRO_MODAL)
      .pipe(take(1))
      .subscribe((preferences) => {
        this.uiPreferences.set(preferences);
      });

    effect(() => {
      const query = this.tracksQuery();

      this.trackService
        .getAllTracks(query)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          tap(() => this.tracksLoading.set(true))
        )
        .subscribe((tracks) => {
          this.tracks.set(tracks);
          this.tracksLoading.set(false);
          this.initializeSelection(tracks);
        });
    });
  }

  protected save() {
    this.dialogRef.close({
      selection: this.selection().map((track) => track.id),
    } as TrackSelectEditorResult);
  }

  protected cancel() {
    this.dialogRef.close();
  }

  protected async playTrack(track: Track) {
    this.trackPlayingSubscription?.unsubscribe();
    this.audioPlayerService.stop();
    this.trackIdPlaying.set(null);

    this.trackPlayingSubscription = this.audioPlayerService.state$
      .pipe(takeUntilDestroyed(this.destroyRef), debounceTime(100))
      .subscribe((state) => {
        if (state === PlayingTrackState.PLAYING) {
          this.trackIdPlaying.set(track.id);
        } else {
          this.trackIdPlaying.set(null);
        }
      });

    const previewPos = track.duration <= 45 ? 10 : track.duration * 0.62;
    this.trackIdPlaying.set(track.id);
    await this.audioPlayerService.play(track, previewPos);
  }

  protected pauseTrack() {
    this.audioPlayerService.stop();
    this.trackIdPlaying.set(null);
    this.trackPlayingSubscription?.unsubscribe();
  }

  protected updatePageSize(pageSize: number) {
    this.uiPreferencesService
      .patchUiPreferences(
        UiPreferencesKey.SCENE_INTRO_MODAL,
        {
          pageSize,
        },
        false
      )
      .pipe(take(1))
      .subscribe();
  }

  private initializeSelection(tracks: Track[]): void {
    if (this.selectionInitialized) {
      return;
    }

    const trackMap = new Map(tracks.map((track) => [track.id, track]));
    const selectedTracks = this.data.selection
      .map((id) => trackMap.get(id))
      .filter((track) => track !== undefined);

    this.selection.set(selectedTracks);
  }
}

export type TrackSelectEditorData = {
  /* Track IDs. */
  selection: string[];
  title: string;
};

export type TrackSelectEditorResult =
  | undefined
  | {
      /* Track IDs. */
      selection: string[];
    };
