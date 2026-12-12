import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import {
  Scene,
  SceneInsertQuery,
  SceneUpdateQuery,
} from '@shared/models/scene.model';
import { PlaylistStore } from '@general/stores/playlist.store';
import { PlaylistTracksStore } from '../../../../stores/playlist-tracks.store';
import { SoundEffectStore } from '@general/stores/sound-effect.store';
import { Playlist } from '@shared/models/playlist.model';
import { PlaylistTracksQuery, Track } from '@shared/models/track.model';
import { SoundEffect } from '@shared/models/sound-effect.model';
import { TagsStore } from '@general/stores/tags.store';
import {
  SceneConsoleComponent,
  SceneMusicMode,
} from '../scene-console/scene-console.component';
import { ImageApiService } from '@general/services/image-api.service';
import { ListChanged } from '@general/models/list-changed.model';
import { ScenesStore } from '@general/stores/scenes.store';
import { DialogService } from '../../../../services/dialog.service';
import { SelectSoundEffectsModalComponent } from '../../../sound-effects/modals/select-sound-effects-modal/select-sound-effects-modal.component';
import { SelectSoundEffectsSelection } from '../../../sound-effects/modals/select-sound-effects-modal/select-sound-effects-modal.types';
import {
  takeUntilDestroyed,
  toObservable,
  toSignal,
} from '@angular/core/rxjs-interop';
import { combineLatest, debounceTime, map, Observable, of } from 'rxjs';
import { SoundEffectVolumeChange } from '../../../../models/sound-effect.model';
import { PlaybackService } from '../../../../services/playback.service';
import { SoundEffectsPlayerService } from '../../../../services/sound-effects-player.service';
import { ScenePlayerService } from '../../../../services/scene-player.service';
import { QueryOptions } from '@shared/models/request.model';
import {
  EditSceneModalComponent,
  EditSceneModalData,
} from '../../modals/edit-scene-modal/edit-scene-modal.component';
import { sceneInsertQueryToUpdateQuery } from '../../utils/scene-insert-query-to-update-query';
import {
  createSceneContext,
  createSessionContext,
  TrackHighlightContext,
} from '../../../../models/track-highlight.model';
import {
  PlaylistSelectionModalComponent,
  PlaylistSelectionModalData,
} from '../../../playlist/modals/playlist-selection-modal/playlist-selection-modal.component';
import { RedirectService } from '@general';
import { RedirectPath } from '@shared/models/redirect.model';
import { UiPreferencesApiService } from '@general';
import {
  UiPreferences,
  UiPreferencesKey,
} from '@shared/models/ui-preferences.model';
import { take } from 'rxjs';
import { DEFAULT_PAGE_SIZE } from '../../../../models/pagination.model';
import { IntroTrackStore } from '../../stores/intro-track.store';
import {
  TrackSelectEditorModalComponent,
  TrackSelectEditorResult,
} from '../../../../components/modals/track-select-editor-modal/track-select-editor-modal.component';
import { TrackHighlightService } from '../../../../services/track-highlight.service';

@Component({
  selector: 'app-scene-console-smart',
  imports: [SceneConsoleComponent],
  templateUrl: './scene-console-smart.component.html',
  styleUrl: './scene-console-smart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [PlaylistTracksStore, IntroTrackStore],
})
export class SceneConsoleSmartComponent implements OnInit {
  readonly playlistStore = inject(PlaylistStore);
  readonly playlistTracksStore = inject(PlaylistTracksStore);
  readonly soundEffectStore = inject(SoundEffectStore);
  readonly tagsStore = inject(TagsStore);
  readonly imageApiService = inject(ImageApiService);
  readonly scenesStore = inject(ScenesStore);
  readonly introTrackStore = inject(IntroTrackStore);
  readonly dialogService = inject(DialogService);
  readonly destroyRef = inject(DestroyRef);
  readonly playbackService = inject(PlaybackService);
  readonly soundEffectsPlayerService = inject(SoundEffectsPlayerService);
  readonly scenePlayerService = inject(ScenePlayerService);
  readonly redirectService = inject(RedirectService);
  readonly uiPreferencesService = inject(UiPreferencesApiService);
  readonly trackHighlightService = inject(TrackHighlightService);

  readonly scene = input.required<Scene>();
  readonly viewMode = input<boolean>(false);
  readonly initContentHidden = input<boolean>(false);
  readonly sessionId = input<string>();

  readonly deleteScene = output<Scene>();

  readonly tagsMap = this.tagsStore.entityMap;
  readonly playlist = signal<Playlist | null | undefined>(undefined);
  readonly introTracks = this.introTrackStore.entities;
  readonly ambience = signal<SoundEffect[]>([]);
  readonly stingers = signal<SoundEffect[]>([]);
  readonly sceneImageUrl = signal<string | undefined>(undefined);
  readonly soundEffectsVolumeMap = signal<Record<string, number>>({});
  readonly tracksQuery = signal<QueryOptions>({});
  readonly includeChildrenTracks = signal<boolean>(false);
  readonly playingSoundEffects = toSignal(
    this.soundEffectsPlayerService.playingEffects$,
    { initialValue: [] }
  );
  readonly musicMode = signal<SceneMusicMode>('playlist');
  private readonly playbackState = toSignal(this.playbackService.playback$);

  readonly tracks = computed<Track[]>(() => {
    if (!this.playlist()) {
      return [];
    }

    if (this.musicMode() === 'intro') {
      return this.introTracks();
    }

    return this.playlistTracksStore.entities();
  });

  readonly playingTrack = computed(() => {
    const playbackState = this.playbackState();
    if (
      !playbackState ||
      !playbackState.isPlaying ||
      playbackState.sceneId !== this.scene().id
    ) {
      return null;
    }
    return playbackState.currentTrack ?? null;
  });

  readonly ambiencePlaying = computed(() => {
    const ambience = this.ambience();
    const playingSoundEffectIds = this.playingSoundEffects().map((r) => r.id);
    return ambience.some((soundEffect) =>
      playingSoundEffectIds.includes(soundEffect.id)
    );
  });

  readonly scenePlaying = computed(() => {
    const sceneId = this.scene().id;
    const playbackState = this.playbackState();
    const musicPlayingForScene =
      !!playbackState?.isPlaying && playbackState.sceneId === sceneId;
    const ambiencePlayingForScene =
      this.scenePlayerService.playingSceneId?.() === sceneId &&
      this.ambiencePlaying();
    return musicPlayingForScene || ambiencePlayingForScene;
  });

  readonly playMap = computed(() => {
    return this.playingSoundEffects().reduce(
      (playMap, soundEffect) => {
        return {
          [soundEffect.id]: true,
          ...playMap,
        };
      },
      {} as Record<string, boolean>
    );
  });

  readonly playlistTracksQuery = computed<PlaylistTracksQuery>(() => ({
    playlistId: this.playlist()?.id ?? '',
    includeChildren: this.includeChildrenTracks(),
    ...this.tracksQuery(),
  }));
  readonly playlistTracksQuery$ = toObservable(this.playlistTracksQuery).pipe(
    debounceTime(500)
  );

  readonly trackHighlightContext = computed<TrackHighlightContext>(() => {
    const scene = this.scene();
    const sessionId = this.sessionId();
    if (sessionId) {
      return createSessionContext(sessionId);
    }
    return createSceneContext(scene.id);
  });
  readonly uiPreferences = toSignal(
    this.uiPreferencesService
      .getUiPreferences(UiPreferencesKey.SCENE_PLAYLIST_TRACKS)
      .pipe(take(1)),
    { initialValue: {} as UiPreferences }
  );
  readonly initialPageSize = computed(
    () => this.uiPreferences().pageSize ?? DEFAULT_PAGE_SIZE
  );

  constructor() {
    this.playlistTracksStore.load(
      toSignal(this.playlistTracksQuery$, { initialValue: { playlistId: '' } })
    );

    effect(() => {
      const scene = this.scene();
      const playlists = this.playlistStore.entityMap();
      if (!scene.playlistId) {
        console.warn(`Scene ${scene.name} has no playlistId`);
        this.playlist.set(null);
        return;
      }
      const playlist = playlists[scene.playlistId];
      if (!playlist) {
        console.warn(`Playlist ${scene.playlistId} not found`);
        this.playlist.set(null);
        return;
      }
      this.playlist.set(playlist);
    });

    effect(() => {
      const scene = this.scene();
      const soundEffects = this.soundEffectStore.entityMap();

      if (!scene || !soundEffects) {
        return;
      }

      const ambience = scene.ambience
        .map((soundEffectRef) => {
          const soundEffect = soundEffects[soundEffectRef.soundEffectId];
          if (!soundEffect) {
            return undefined;
          }
          return {
            ...soundEffect,
            volume: soundEffectRef.volume,
          } as SoundEffect;
        })
        .filter((sfx) => !!sfx);
      this.ambience.set(ambience);

      const stingers = scene.stingers
        .map((soundEffectRef) => {
          const soundEffect = soundEffects[soundEffectRef.soundEffectId];
          if (!soundEffect) {
            return undefined;
          }
          return {
            ...soundEffect,
            volume: soundEffectRef.volume,
          } as SoundEffect;
        })
        .filter((sfx) => !!sfx);
      this.stingers.set(stingers);

      this.soundEffectsVolumeMap.update((volumeMap) => {
        const ambienceMap = ambience.reduce(
          (sfxMap, sfx) => ({ [sfx.id]: sfx?.volume ?? 0.5, ...sfxMap }),
          {} as Record<string, number>
        );
        const stingersMap = stingers.reduce(
          (sfxMap, sfx) => ({ [sfx.id]: sfx?.volume ?? 0.5, ...sfxMap }),
          {} as Record<string, number>
        );
        return {
          ...ambienceMap,
          ...stingersMap,
          ...volumeMap,
        };
      });
    });

    effect(() => {
      const scene = this.scene();
      if (!scene) {
        return;
      }
      this.includeChildrenTracks.set(scene.includeChildrenTracks ?? false);
      const imageSub = this.loadSceneImage(scene).subscribe((image) => {
        this.sceneImageUrl.set(image ?? undefined);
      });

      return () => {
        imageSub.unsubscribe();
      };
    });

    effect(() => {
      const scene = this.scene();
      if (!scene) {
        return;
      }
      this.introTrackStore.initializeScene(scene);
    });

    effect((onCleanup) => {
      const highlightContext = this.trackHighlightContext();
      const highlightSub = combineLatest([
        this.trackHighlightService.listenForHighlightedTrack(highlightContext),
        this.playbackService.playback$,
      ]).subscribe((values) => {
        const [trackId, playback] = values;
        if (!trackId) {
          return;
        }
        const introTracks = this.introTracks();
        const playlistTracks = this.playlistTracksStore.entities();
        const isIntroTrack = introTracks.some((track) => track.id === trackId);
        if (playback.currentTrackIsInjected && isIntroTrack) {
          this.musicMode.set('intro');
          return;
        }
        const isPlaylistTrack = playlistTracks.some(
          (track) => track.id === trackId
        );
        if (isPlaylistTrack) {
          this.musicMode.set('playlist');
        }
      });

      onCleanup(() => {
        highlightSub.unsubscribe();
      });
    });
  }

  ngOnInit() {
    if (
      !this.playlistStore.entities().length &&
      !this.playlistStore.loading()
    ) {
      this.playlistStore.load({});
    }
    if (
      !this.soundEffectStore.entities().length &&
      !this.soundEffectStore.loading()
    ) {
      this.soundEffectStore.loadAll({});
    }
    if (!this.tagsStore.entities().length && !this.tagsStore.loading()) {
      this.tagsStore.loadAll({});
    }
  }

  changeAmbienceSelection(): void {
    const ambience = this.ambience();
    this.changeSelectionInModal(ambience).subscribe((selection) => {
      if (!selection) {
        return;
      }
      const changes = this.getSelectionChanges(ambience, selection);
      this.updateAmbience(changes);
    });
  }

  changeStingerSelection(): void {
    const stingers = this.stingers();
    this.changeSelectionInModal(stingers).subscribe((selection) => {
      if (!selection) {
        return;
      }
      const changes = this.getSelectionChanges(stingers, selection);
      this.updateStingers(changes);
    });
  }

  protected updateAmbience(changes: ListChanged<SoundEffect>): void {
    this.scenesStore.update({
      id: this.scene().id,
      ...(changes.added && {
        ambienceAdded: changes.added.map((soundEffect) => soundEffect.id),
      }),
      ...(changes.removed && {
        ambienceRemoved: changes.removed.map((soundEffect) => soundEffect.id),
      }),
    });
  }

  protected updateStingers(changes: ListChanged<SoundEffect>): void {
    this.scenesStore.update({
      id: this.scene().id,
      ...(changes.added && {
        stingersAdded: changes.added.map((soundEffect) => soundEffect.id),
      }),
      ...(changes.removed && {
        stingersRemoved: changes.removed.map((soundEffect) => soundEffect.id),
      }),
    });
  }

  protected getSelectionChanges(
    originals: SoundEffect[],
    updated: SoundEffect[]
  ): ListChanged<SoundEffect> {
    const added = updated.filter(
      (soundEffect) => !originals.includes(soundEffect)
    );
    const removed = originals.filter(
      (soundEffect) => !updated.includes(soundEffect)
    );

    return {
      added,
      removed,
    };
  }

  protected changeSelectionInModal(
    selection: SoundEffect[] = []
  ): Observable<SoundEffect[] | undefined> {
    const dialog = this.dialogService.open<
      SelectSoundEffectsModalComponent,
      SelectSoundEffectsSelection
    >(SelectSoundEffectsModalComponent, {
      data: {
        selectedSoundEffects: selection,
      },
    });

    return dialog.afterClosed$.pipe(
      takeUntilDestroyed(this.destroyRef),
      map((response: SelectSoundEffectsSelection | undefined) => {
        return response?.selectedSoundEffects;
      })
    );
  }

  protected playScene() {
    const scene = this.scene();
    if (scene.playlistId && !this.tracks().length) {
      this.scenePlayerService
        .playScene(scene.id, this.sessionId())
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe();
      return;
    }
    this.scenePlayerService
      .playSceneWithData(
        scene,
        this.tracks(),
        this.introTracks(),
        this.ambience(),
        this.sessionId()
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected stopScene() {
    this.scenePlayerService.stopScene(this.scene());
  }

  protected async playAmbience() {
    const ambience = this.ambience();
    if (!ambience.length) {
      return;
    }
    for (const soundEffect of ambience) {
      await this.soundEffectsPlayerService.playEffect(soundEffect, true);
    }
  }

  protected pauseAmbience() {
    const ambience = this.ambience();
    if (!ambience.length) {
      return;
    }
    for (const soundEffect of ambience) {
      this.soundEffectsPlayerService.stopEffect(soundEffect.id);
    }
  }

  protected async playSoundEffect(
    soundEffect: SoundEffect,
    loop: boolean = false
  ) {
    await this.soundEffectsPlayerService.playEffect(
      {
        ...soundEffect,
        looping: loop,
      },
      loop
    );
  }

  protected pauseSoundEffect(soundEffect: SoundEffect) {
    this.soundEffectsPlayerService.stopEffect(soundEffect.id);
  }

  protected changeSoundEffectVolume(event: SoundEffectVolumeChange) {
    this.scenesStore.updateSoundEffectVolume({
      sceneId: this.scene().id,
      updatedReference: {
        soundEffectId: event.soundEffect.id,
        volume: event.volume,
      },
    });
    this.soundEffectsPlayerService.setEffectVolume(
      event.soundEffect.id,
      event.volume
    );
    this.soundEffectsVolumeMap.update((volumeMap) => ({
      ...volumeMap,
      [event.soundEffect.id]: event.volume,
    }));
  }

  protected updateTracksQuery(event: QueryOptions) {
    this.tracksQuery.set(event);
  }

  protected async playSceneTrack(track: Track) {
    const tracks = this.tracks();
    const trackIndex = tracks.findIndex((t) => t.id === track.id);
    const restOfSceneTracks =
      trackIndex >= 0
        ? [...tracks.slice(trackIndex + 1), ...tracks.slice(0, trackIndex)]
        : tracks.filter((t) => t.id !== track.id);
    const sessionId = this.sessionId();
    await this.playbackService.play(track, restOfSceneTracks, {
      sceneId: this.scene().id,
      ...(sessionId && { sessionId }),
    });
  }

  protected pauseSceneTrack() {
    this.playbackService.pause();
  }

  protected openEditSceneModal(scene: Scene) {
    const tags = scene.tags
      .map((tagId) => this.tagsMap()[tagId])
      .filter((v) => !!v);

    const dialogRef = this.dialogService.open<
      EditSceneModalComponent,
      SceneInsertQuery
    >(EditSceneModalComponent, {
      data: {
        formData: {
          name: scene.name,
          description: scene.description ?? null,
          tags,
          imageUrl: scene.imageUrl ?? null,
          playlist: this.playlist() ?? null,
        },
      } as EditSceneModalData,
    });

    dialogRef.afterClosed$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (!result) {
          return;
        }

        const currentScene = this.scene();
        const nextPlaylistId = result.playlistId ?? null;
        this.scenesStore.update(
          sceneInsertQueryToUpdateQuery(result, currentScene)
        );
        if (nextPlaylistId !== currentScene.playlistId && this.scenePlaying()) {
          void this.scenePlayerService.continueWithNewPlaylist(
            { ...currentScene, playlistId: nextPlaylistId },
            this.sessionId()
          );
        }
      });
  }

  protected playTrackNext(track: Track) {
    this.playbackService.injectNext(track);
  }

  private loadSceneImage(scene: Scene): Observable<string | null> {
    if (!scene) {
      return of(null);
    }

    if (!scene.imageUrl) {
      if (scene.playlistId) {
        const playlistMap = this.playlistStore.entityMap();
        const playlist = playlistMap[scene.playlistId];
        if (playlist && playlist.imageUrl) {
          return this.imageApiService.fetchImage(playlist.imageUrl);
        }
      }
      return of(null);
    }

    return this.imageApiService.fetchImage(scene.imageUrl);
  }

  protected toggleIncludeChildrenTrack(value: boolean) {
    this.includeChildrenTracks.set(value);
    const scene = this.scene();
    const updateQuery: SceneUpdateQuery = {
      id: scene.id,
      includeChildrenTracks: value,
    };
    this.scenesStore.update(updateQuery);
    if (scene.playlistId && this.scenePlaying()) {
      void this.scenePlayerService.continueWithNewPlaylist(
        { ...scene, includeChildrenTracks: value },
        this.sessionId()
      );
    }
  }

  protected openSelectPlaylistDialog() {
    const data: PlaylistSelectionModalData = {
      selectedPlaylist: this.playlist() ?? null,
    };

    const dialogRef = this.dialogService.open<
      PlaylistSelectionModalComponent,
      Playlist | null
    >(PlaylistSelectionModalComponent, { data });

    dialogRef.afterClosed$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        this.handlePlaylistSelected(result);
      });
  }

  private handlePlaylistSelected(playlist: undefined | null | Playlist): void {
    if (playlist === undefined) {
      return;
    }

    const currentPlaylist = this.playlist();
    if (playlist === null && currentPlaylist === null) {
      return;
    }

    if (
      currentPlaylist &&
      playlist !== null &&
      playlist.id === currentPlaylist.id
    ) {
      return;
    }

    const scene = this.scene();
    const nextPlaylistId = !!playlist ? playlist.id : playlist;
    this.scenesStore.update({
      id: scene.id,
      playlistId: nextPlaylistId,
    });
    if (this.scenePlaying()) {
      void this.scenePlayerService.continueWithNewPlaylist(
        { ...scene, playlistId: nextPlaylistId },
        this.sessionId()
      );
    }
  }

  protected navigateToCurrentPlaylist() {
    const playlist = this.playlist();
    if (!playlist) {
      return;
    }
    this.redirectService.triggerRedirect({
      path: RedirectPath.PLAYLISTS,
      params: { playlistId: playlist.id },
    });
  }

  protected storePageSize(pageSize: number): void {
    this.uiPreferencesService
      .patchUiPreferences(
        UiPreferencesKey.SCENE_PLAYLIST_TRACKS,
        {
          pageSize,
        },
        false
      )
      .pipe(take(1))
      .subscribe();
  }

  protected changeMusicMode(mode: SceneMusicMode) {
    this.musicMode.set(mode);
  }

  protected openEditIntroTracksModal() {
    const dialogRef = this.dialogService.open<
      TrackSelectEditorModalComponent,
      TrackSelectEditorResult
    >(TrackSelectEditorModalComponent, {
      data: {
        selection: this.introTracks().map((track) => track.id),
      },
    });

    dialogRef.afterClosed$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result: TrackSelectEditorResult) => {
        if (result === undefined) {
          return;
        }

        const scene = this.scene();

        this.scenesStore.update({
          id: scene.id,
          introTrackIds: result.selection ?? [],
        });

        this.introTrackStore.initializeScene({
          ...scene,
          introTrackIds: result.selection ?? [],
        });
      });
  }
}
