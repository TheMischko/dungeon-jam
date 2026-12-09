import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { inject } from '@angular/core';
import { TrackService } from '../../../services/track.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { filter, forkJoin, map, pipe, switchMap, tap } from 'rxjs';
import { removeAllEntities, withEntities } from '@ngrx/signals/entities';
import { Track } from '@shared/models/track.model';
import { Scene } from '@shared/models/scene.model';

type IntroTrackStoreState = {
  loading: boolean;
};

const initialState: IntroTrackStoreState = {
  loading: false,
};

export const IntroTrackStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withEntities<Track>(),
  withMethods((store, trackService = inject(TrackService)) => {
    const initializeScene = rxMethod<Scene>(
      pipe(
        filter((scene) => scene !== undefined && scene !== null),
        tap(() => {
          patchState(store, { loading: false }, removeAllEntities());
        }),
        filter(
          (scene) => !!scene.introTracks && scene.introTracks.length !== 0
        ),
        tap(() => {
          patchState(store, { loading: true });
        }),
        switchMap((scene) => {
          const trackRequests = scene.introTracks!.map((trackId) =>
            trackService.getTrackById(trackId)
          );

          const orderMap = scene.introTracks!.reduce(
            (map, trackId, index) => {
              return {
                ...map,
                [trackId]: index,
              };
            },
            {} as Record<string, number>
          );

          return forkJoin(trackRequests).pipe(
            map((trackResponses) => {
              return trackResponses
                .filter((track) => !!track)
                .sort((a, b) => {
                  const orderA = orderMap[a.id] ?? Number.MAX_SAFE_INTEGER;
                  const orderB = orderMap[b.id] ?? Number.MAX_SAFE_INTEGER;
                  return orderA - orderB;
                });
            })
          );
        })
      )
    );

    return {
      initializeScene,
    };
  })
);
