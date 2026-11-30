import {
  patchState,
  signalStore,
  type,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import {
  entityConfig,
  removeEntity,
  setAllEntities,
  setEntities,
  setEntity,
  withEntities,
} from '@ngrx/signals/entities';
import {
  Playlist,
  PlaylistAddTracksData,
  PlaylistInsertQuery,
  PlaylistOrderContext,
  PlaylistUpdateQuery,
} from '@shared/models/playlist.model';
import { DestroyRef, inject } from '@angular/core';
import { PlaylistApiService } from '@general/services/playlist-api.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import {
  catchError,
  concatMap,
  debounceTime,
  EMPTY,
  finalize,
  pipe,
  switchMap,
  tap,
} from 'rxjs';
import { QueryRequest } from '@shared/models/request.model';
import { SortDirection } from '@shared/models/common.model';
import { PlaylistToastService } from '@general/services/toast/playlist-toast.service';
import {
  DisplayOrder,
  DisplayOrderPlacement,
} from '@shared/models/display-order.model';
import { EntitySyncService } from '@general/services/entity-sync.service';
import { SyncEntityType } from '@shared/models/entity-sync.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

type PlaylistStoreState = {
  loading: boolean;
  lastLoadQuery: QueryRequest;
  allParents: Playlist[];
  latestOrderMap: Map<string, DisplayOrder>;
  parentOrderMaps: Record<string, Map<string, DisplayOrder>>;
  orderContextId: undefined | string;
};
const initialState: PlaylistStoreState = {
  loading: false,
  lastLoadQuery: {
    sortBy: 'order',
    sortDirection: SortDirection.ASC,
  },
  allParents: [],
  latestOrderMap: new Map(),
  parentOrderMaps: {},
  orderContextId: undefined,
};
const playlistConfig = entityConfig({
  entity: type<Playlist>(),
});

export const PlaylistStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withEntities(playlistConfig),
  withMethods(
    (
      store,
      playlistApiService = inject(PlaylistApiService),
      toastService = inject(PlaylistToastService)
    ) => {
      const _loadPlaylists = (query: QueryRequest) => {
        return playlistApiService.getAllPlaylists(query).pipe(
          tap((playlists) => {
            patchState(store, setAllEntities(playlists));
            updateParents();
          }),
          catchError((err) => {
            toastService.showLoadError(err);
            return EMPTY;
          }),
          finalize(() => {
            patchState(store, { loading: false });
          })
        );
      };

      const updateOrderMap = rxMethod<string | undefined>(
        pipe(
          tap((parentId) => patchState(store, { orderContextId: parentId })),
          switchMap((parentId) => {
            return playlistApiService.getDisplayOrder(parentId).pipe(
              tap((orderMap) => {
                if (parentId) {
                  patchState(store, {
                    parentOrderMaps: {
                      ...store.parentOrderMaps(),
                      [parentId]: orderMap,
                    },
                  });
                } else {
                  patchState(store, { latestOrderMap: orderMap });
                }
              }),
              catchError((err) => {
                toastService.showLoadError(err);
                return EMPTY;
              })
            );
          })
        )
      );

      const load = rxMethod<QueryRequest>(
        pipe(
          tap((query) =>
            patchState(store, { loading: true, lastLoadQuery: query })
          ),
          debounceTime(500),
          switchMap((query) => {
            return _loadPlaylists(query);
          }),
          switchMap(() => {
            return playlistApiService.getDisplayOrder(undefined).pipe(
              tap((orderMap) => {
                patchState(store, { latestOrderMap: orderMap });
              }),
              catchError((err) => {
                toastService.showLoadError(err);
                return EMPTY;
              })
            );
          })
        )
      );

      const loadPlaylists = rxMethod<QueryRequest>(
        pipe(
          switchMap((query) => {
            return _loadPlaylists(query);
          })
        )
      );

      const insertNew = rxMethod<PlaylistInsertQuery>(
        pipe(
          tap(() => patchState(store, { loading: true })),
          switchMap((data) => {
            return playlistApiService.insertPlaylist(data).pipe(
              tap(() => {
                toastService.showInsertSuccess(data.name);
                load(store.lastLoadQuery());
              }),
              catchError((err) => {
                toastService.showInsertError(err);
                patchState(store, { loading: false });
                return EMPTY;
              })
            );
          })
        )
      );

      const update = rxMethod<void>(
        pipe(tap(() => load(store.lastLoadQuery())))
      );

      const updateParents = () => {
        const playlists = store.entities();
        const currentParents = store.allParents();

        const updatedParents = currentParents
          .map((formerParent) => {
            const currentVersion = playlists.find(
              (p) => p.id === formerParent.id
            );
            return currentVersion ?? formerParent;
          })
          .filter((parent) => !!parent.childrenIds?.length);

        const newParents = playlists.filter((p) => {
          return (
            !!p.childrenIds?.length &&
            !updatedParents.some((curr) => curr.id === p.id)
          );
        });

        const parents = [...updatedParents, ...newParents].sort((a, b) => {
          return a.name.localeCompare(b.name);
        });

        patchState(store, { allParents: parents });
      };

      const updatePlaylist = rxMethod<PlaylistUpdateQuery>(
        pipe(
          tap(() => patchState(store, { loading: true })),
          switchMap((query) => {
            return playlistApiService.updatePlaylist(query).pipe(
              tap((updatedPlaylist) => {
                toastService.showUpdateSuccess(updatedPlaylist.name);
                patchState(store, setEntity(updatedPlaylist));
                update();
              }),
              catchError((err) => {
                toastService.showUpdateError(err);
                return EMPTY;
              }),
              finalize(() => {
                patchState(store, { loading: false });
              })
            );
          })
        )
      );

      const addNewTracks = rxMethod<PlaylistAddTracksData>(
        pipe(
          tap(() => patchState(store, { loading: true })),
          switchMap((data) => {
            if (!Object.keys(data).length) {
              return EMPTY;
            }
            return playlistApiService.addTracks(data).pipe(
              tap((updated) => {
                const loadedPlaylistIds = store.ids();
                const updatedPlaylistIds = Array.from(updated.keys()).filter(
                  (key) => loadedPlaylistIds.includes(key)
                );

                const updatedPlaylists = Array.from(updated.values()).filter(
                  (playlist) => updatedPlaylistIds.includes(playlist.id)
                );

                toastService.showTracksAddedSuccess();

                patchState(store, setEntities(updatedPlaylists));
              }),
              catchError((err) => {
                toastService.showTracksAddedError(err);
                return EMPTY;
              }),
              finalize(() => {
                patchState(store, { loading: false });
              })
            );
          })
        )
      );

      const getParent = (playlistId: string) => {
        const playlistMap = store.entityMap();
        const playlist = playlistMap[playlistId];
        const parentId = playlist?.ownershipId;
        if (!parentId) {
          return null;
        }
        return playlistMap[parentId] || null;
      };

      const changeOrder = rxMethod<{ playlistId: string; newOrder: number }>(
        pipe(
          switchMap((query) => {
            return playlistApiService.reorderPlaylist(
              query.playlistId,
              query.newOrder,
              PlaylistOrderContext.Landing
            );
          })
        )
      );

      const changeRelativeOrder = rxMethod<{
        playlistId: string;
        anchorId: string | undefined;
        placement: DisplayOrderPlacement;
        parentId?: string;
      }>(
        pipe(
          concatMap((query) => {
            return playlistApiService
              .reorderPlaylistRelative(
                query.playlistId,
                query.anchorId,
                query.placement,
                query.parentId
                  ? PlaylistOrderContext.Parent
                  : PlaylistOrderContext.Landing,
                query.parentId
              )
              .pipe(
                tap((orderMap) => {
                  if (query.parentId) {
                    patchState(store, {
                      parentOrderMaps: {
                        ...store.parentOrderMaps(),
                        [query.parentId]: orderMap,
                      },
                    });
                  } else {
                    patchState(store, { latestOrderMap: orderMap });
                  }
                })
              );
          })
        )
      );

      const syncPlaylists = (playlists: Playlist[]) => {
        if (!playlists.length) {
          return;
        }
        patchState(store, setEntities(playlists));
        updateParents();
      };

      const deletePlaylist = rxMethod<string>(
        pipe(
          switchMap((playlistId) => {
            return playlistApiService.deletePlaylist(playlistId).pipe(
              tap(() => {
                toastService.showDeleteSuccess();
                patchState(store, removeEntity(playlistId));
                update();
              }),
              catchError((err) => {
                toastService.showDeleteError(err);
                return EMPTY;
              })
            );
          })
        )
      );

      return {
        load,
        loadPlaylists,
        insertNew,
        addNewTracks,
        getParent,
        updatePlaylist,
        changeOrder,
        changeRelativeOrder,
        deletePlaylist,
        updateOrderMap,
        syncPlaylists,
      };
    }
  ),
  withHooks(
    (
      store,
      destroyRef = inject(DestroyRef),
      entitySyncService = inject(EntitySyncService)
    ) => ({
      onInit: () => {
        entitySyncService
          .listenToEntitySync(SyncEntityType.Playlist)
          .pipe(takeUntilDestroyed(destroyRef))
          .subscribe((event) => {
            if (event.change === 'reordered') {
              if (event.contextId) {
                if (
                  event.contextId === store.orderContextId() ||
                  event.contextId in store.parentOrderMaps()
                ) {
                  store.updateOrderMap(event.contextId);
                }
              } else if (store.orderContextId() === undefined) {
                store.updateOrderMap(undefined);
              }
              return;
            }
            if (event.contextId === undefined) {
              store.loadPlaylists(store.lastLoadQuery() ?? {});
            }
          });
      },
    })
  )
);
