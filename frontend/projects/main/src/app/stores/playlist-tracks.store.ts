import {
  patchState,
  signalStore,
  type,
  withMethods,
  withState,
} from '@ngrx/signals';
import {
  entityConfig,
  setAllEntities,
  withEntities,
} from '@ngrx/signals/entities';
import { PlaylistTracksQuery, Track } from '@shared/models/track.model';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import {
  catchError,
  concatMap,
  EMPTY,
  filter,
  finalize,
  firstValueFrom,
  from,
  of,
  pipe,
  switchMap,
  tap,
  toArray,
} from 'rxjs';
import { inject } from '@angular/core';
import { TrackService } from '../services/track.service';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { ToastService } from '@general/services/toast.service';
import { ToastType } from '@general/models/toast.model';
import { PlaylistStore } from '@general/stores/playlist.store';
import { PlaybackService } from '../services/playback.service';

type PlaylistTracksStoreState = {
  loading: boolean;
  lastLoadOptions: PlaylistTracksQuery | undefined;
};

const initialState: PlaylistTracksStoreState = {
  loading: false,
  lastLoadOptions: undefined,
};

const trackEntityConfig = entityConfig({
  entity: type<Track>(),
});

export const PlaylistTracksStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withEntities(trackEntityConfig),
  withMethods(
    (
      store,
      trackService = inject(TrackService),
      playlistService = inject(PlaylistApiService),
      playlistStore = inject(PlaylistStore),
      toastService = inject(ToastService),
      playbackService = inject(PlaybackService)
    ) => {
      const load = rxMethod<PlaylistTracksQuery>(
        pipe(
          filter((query) => !!query.playlistId),
          tap(() => {
            patchState(store, { loading: true });
          }),
          switchMap((query) => {
            return trackService.getTracksByPlaylist(query).pipe(
              tap((tracks) => {
                patchState(store, setAllEntities(tracks));
              }),
              catchError((err) => {
                toastService.createToast('Load error', err, ToastType.Error);
                return EMPTY;
              }),
              finalize(() => {
                patchState(store, { loading: false, lastLoadOptions: query });
              })
            );
          })
        )
      );

      const isPlaylistOrAncestorActive = (
        playlistId: string,
        activePlaylistId: string | undefined
      ): boolean => {
        if (!activePlaylistId) {
          return false;
        }
        let currentId: string | undefined = playlistId;
        while (currentId) {
          if (currentId === activePlaylistId) {
            return true;
          }
          currentId = playlistStore.getParent(currentId)?.id;
        }
        return false;
      };

      const removeTrackFromPlaylist = rxMethod<{
        playlistId: string | string[];
        trackId: string;
      }>(
        pipe(
          switchMap(({ playlistId, trackId }) => {
            const ids = Array.isArray(playlistId) ? playlistId : [playlistId];
            if (!ids.length) {
              return EMPTY;
            }
            return from(ids).pipe(
              concatMap((id) => playlistService.removeTracks(id, [trackId])),
              toArray(),
              switchMap((updatedPlaylists) =>
                from(firstValueFrom(playbackService.playback$)).pipe(
                  switchMap((currentPlaybackState) => {
                    const trackPartOfActivePlaylist = ids.some((id) =>
                      isPlaylistOrAncestorActive(
                        id,
                        currentPlaybackState.playlistId
                      )
                    );
                    return trackPartOfActivePlaylist
                      ? from(playbackService.clearTrack(trackId))
                      : of(undefined);
                  }),
                  tap(() => {
                    playlistStore.syncPlaylists(updatedPlaylists);
                    playlistStore.load(playlistStore.lastLoadQuery());
                    const lastLoadOptions = store.lastLoadOptions();
                    if (lastLoadOptions) {
                      load(lastLoadOptions);
                    }
                  })
                )
              ),
              catchError((err) => {
                toastService.createToast('Save error', err, ToastType.Error);
                return EMPTY;
              })
            );
          })
        )
      );

      return {
        load,
        removeTrackFromPlaylist,
      };
    }
  )
);
