import { ipcMain } from 'electron';
import { DatabaseProvider } from '../database/database-provider';
import {
  SessionData,
  SessionInsertQuery,
  SessionSceneRef,
  SessionScenesQuery,
  SessionOrderContext,
  SessionRelativeDisplayOrderQuery,
  SessionUpdateQuery,
} from '@shared/models/session.model';
import { DatabaseProviderCreator } from '../database/database-provider-creator';
import { Logger } from '../utils/logger';
import { withAppError } from '../utils/ipc-handler';
import { QueryRequest } from '@shared/models/request.model';
import { SessionChannel } from '@shared/models/channels.model';
import { createAppError } from '../utils/create-app-error';
import { ErrorCode } from '@shared/models/error.model';
import { Scene } from '@shared/models/scene.model';
import { SceneManager } from './scene.manager';
import { Playlist } from '@shared/models/playlist.model';
import { PlaylistManager } from './playlist.manager';
import { SortDirection } from '@shared/models/common.model';
import { combineImagesFromUrls } from '../utils/combine-images-from-urls';
import { LRUCache } from '../../../frontend/projects/general/src/lib/utils/lru-cache';
import {
  DisplayOrder,
  OrderableEntityType,
} from '@shared/models/display-order.model';
import { DisplayOrderManager } from './display-order.manager';

export class SessionManager {
  private static _instance: SessionManager;

  private readonly logger = new Logger('SessionManager', 'greenBright');
  private readonly imageCache = new LRUCache<string, string | null>(16);

  constructor(
    private readonly database: DatabaseProvider<SessionData>,
    private readonly displayOrderManager: DisplayOrderManager
  ) {}

  public static async getInstance(): Promise<SessionManager> {
    if (!this._instance) {
      const databaseCreator = DatabaseProviderCreator.create<SessionData>();
      const database = await databaseCreator
        .setTable('sessions')
        .setIdColumn('id')
        .setSearch((item, filter) => SessionManager.SearchFn(item, filter))
        .setSort((itemA, itemB, sortBy, direction) =>
          SessionManager.SortFn(itemA, itemB, sortBy, direction)
        )
        .complete();
      const displayOrderManager = await DisplayOrderManager.getInstance();
      this._instance = new SessionManager(database, displayOrderManager);
      this._instance.registerHandlers();
    }
    return this._instance;
  }

  private registerHandlers(): void {
    ipcMain.handle(
      SessionChannel.GET_ALL,
      withAppError(async (_, query: QueryRequest) => {
        this.logger.log('Fetching all sessions.', { query });
        const result = await this.getAll(query);
        this.logger.log(`Found ${result.length} sessions`);
        return result;
      })
    );

    ipcMain.handle(
      SessionChannel.GET_BY_ID,
      withAppError(async (_, sessionId: string) => {
        this.logger.log(`Fetching session with ID.`, { sessionId });
        return await this.getById(sessionId);
      })
    );

    ipcMain.handle(
      SessionChannel.INSERT,
      withAppError(async (_, data: SessionInsertQuery) => {
        this.logger.log('Inserting new session.', { newSessionData: data });
        return await this.insert(data);
      })
    );

    ipcMain.handle(
      SessionChannel.UPDATE,
      withAppError(async (_, data: SessionUpdateQuery) => {
        this.logger.log('Updating session.', { data });
        const result = await this.update(data);
        this.logger.log('Session updated.', { result });
        return result;
      })
    );

    ipcMain.handle(
      SessionChannel.DELETE,
      withAppError(async (_, sessionId: string) => {
        this.logger.log('Deleting session.', { sessionId });
        return await this.delete(sessionId);
      })
    );

    ipcMain.handle(
      SessionChannel.GET_SESSION_SCENES,
      withAppError(async (_, query: SessionScenesQuery) => {
        this.logger.log('Fetching scenes for a session.', { request: query });
        const result = await this.getSessionScenes(query);
        this.logger.log(`Found ${result.length} scenes.`);
        return result;
      })
    );

    ipcMain.handle(
      SessionChannel.GET_IMAGES,
      withAppError(async (_, sessionIds: string[]) => {
        this.logger.log('Building images for sessions', sessionIds);
        return await this.getSessionImages(sessionIds);
      })
    );

    ipcMain.handle(
      SessionChannel.CHANGE_ORDER,
      withAppError(async (_, query: SessionRelativeDisplayOrderQuery) => {
        this.logger.log('Changing relative order of a session.', { query });
        return await this.changeRelativeOrder(query);
      })
    );
  }

  public async getAll(query: QueryRequest): Promise<SessionData[]> {
    const sessions = await this.database.getAll(query);
    let orderMap = await this.displayOrderManager.getOrderMap(
      OrderableEntityType.Session,
      SessionOrderContext.Landing
    );
    if (orderMap.size !== sessions.length && !query.search && !query.filters) {
      orderMap = await this.repairOrderRecords(sessions);
    }
    if (!query.sortBy) {
      sessions.sort(
        (a, b) =>
          (orderMap.get(a.id)?.order ?? 0) -
          (orderMap.get(b.id)?.order ?? 0)
      );
    }
    return sessions;
  }

  public async getById(sessionId: string): Promise<SessionData | null> {
    return (await this.database.getBy('id', sessionId)) ?? null;
  }

  public async delete(sessionId: string): Promise<void> {
    await this.displayOrderManager.removeFromCollection(
      sessionId,
      OrderableEntityType.Session,
      SessionOrderContext.Landing
    );
    await this.database.deleteOne('id', sessionId);
  }

  public async insert(sessionData: SessionInsertQuery): Promise<SessionData> {
    if (!sessionData?.name || sessionData.name.length < 2) {
      throw createAppError(
        ErrorCode.SessionIdRequired,
        `Session name is invalid.`
      );
    }
    const totalCount = await this.getTotalCount();
    const currentDate = new Date();
    const data: Omit<SessionData, 'id'> = {
      name: sessionData.name,
      description: sessionData.description,
      dateOfSession: sessionData.dateOfSession,
      scenes: [],
      order: totalCount ?? 0,
      dateCreated: currentDate,
      dateUpdated: currentDate,
    };

    const result = await this.database.create(data);
    await this.displayOrderManager.appendEntity(
      result.id,
      OrderableEntityType.Session,
      SessionOrderContext.Landing
    );
    return result;
  }

  public async update(updateData: SessionUpdateQuery): Promise<SessionData> {
    const current = await this.getById(updateData.id);
    if (!current) {
      throw createAppError(
        ErrorCode.DatabaseNotFound,
        `Session with ID ${updateData.id} not found for update.`
      );
    }

    const updatedData: SessionData = {
      ...current,
      dateUpdated: new Date(),
      ...(updateData.name && { name: updateData.name }),
      ...(updateData.description !== undefined && {
        description: updateData?.description ?? undefined,
      }),
      ...(updateData.dateOfSession !== undefined && {
        dateOfSession: updateData?.dateOfSession ?? undefined,
      }),
    };

    if (updateData?.scenesRemoved?.length) {
      updatedData.scenes = updatedData.scenes
        .filter((s) => !updateData.scenesRemoved!.includes(s.sceneId))
        .sort(orderSceneRefFn)
        .map(mapRefIndexToOrder);
      return await this.database.replaceRecord(updatedData);
    }

    if (updateData?.scenesAdded?.length) {
      updateData.scenesAdded.forEach((newRef) => {
        updatedData.scenes.push({
          ...newRef,
          order: newRef.order ?? Number.MAX_SAFE_INTEGER,
        });
      });
      updatedData.scenes = updatedData.scenes
        .sort(orderSceneRefFn)
        .map(mapRefIndexToOrder);
      return await this.database.replaceRecord(updatedData);
    }

    if (
      updateData?.scenesReordered?.length &&
      updateData.scenesReordered.length === current.scenes.length
    ) {
      const idOrderMap = new Map(
        updateData.scenesReordered.map((id, index) => [id, index])
      );
      updatedData.scenes = updatedData.scenes
        .sort((a, b) => {
          const indexA = idOrderMap.get(a.sceneId) ?? Number.MAX_SAFE_INTEGER;
          const indexB = idOrderMap.get(b.sceneId) ?? Number.MAX_SAFE_INTEGER;
          return indexA - indexB;
        })
        .map(mapRefIndexToOrder);
      return await this.database.replaceRecord(updatedData);
    }

    return await this.database.replaceRecord(updatedData);
  }

  public async getTotalCount(): Promise<number> {
    const all = await this.getAll({});
    return all.length;
  }

  private async repairOrderRecords(
    sessions: SessionData[]
  ): Promise<Map<string, DisplayOrder>> {
    return this.displayOrderManager.repairCollection(
      sessions,
      'id',
      (a, mapOrderA, b, mapOrderB) =>
        (mapOrderA ?? a.order ?? 0) - (mapOrderB ?? b.order ?? 0),
      OrderableEntityType.Session,
      SessionOrderContext.Landing
    );
  }

  private changeRelativeOrder(
    query: SessionRelativeDisplayOrderQuery
  ): Promise<Map<string, DisplayOrder>> {
    return this.displayOrderManager.setRelativeDisplayOrder(
      query,
      OrderableEntityType.Session,
      query.contextType,
      query.contextId
    );
  }

  public async getSessionScenes(query: SessionScenesQuery): Promise<Scene[]> {
    const session = await this.getById(query.sessionId);
    if (!session) {
      throw createAppError(
        ErrorCode.DatabaseNotFound,
        `Session with ID ${query.sessionId} cannot be found.`
      );
    }

    const sceneManager = await SceneManager.getInstance();
    const scenes = await sceneManager.getAll(query.query);
    const sessionSceneIds = new Set(session.scenes.map((ref) => ref.sceneId));
    const sessionScenes = scenes.filter((s) => sessionSceneIds.has(s.id));
    if (!query.query.sortBy) {
      const direction = query.query?.sortDirection ?? SortDirection.ASC;
      const directionMul = direction === SortDirection.ASC ? 1 : -1;
      const orderMap = new Map(
        session.scenes.map((ref) => [ref.sceneId, ref.order])
      );
      sessionScenes.sort((a, b) => {
        const orderA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
        const orderB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
        return (orderA - orderB) * directionMul;
      });
    }
    return sessionScenes;
  }

  private async getSessionImages(
    sessionIds: string[]
  ): Promise<Record<string, string | null>> {
    const idsSet = new Set(sessionIds);
    const imageMap: Record<string, string | null> = {};

    const sessions = await this.database.getSome('id', sessionIds);
    const sessionsMap = new Map(sessions.map((s) => [s.id, s]));

    const scenesManager = await SceneManager.getInstance();
    const scenes = await scenesManager.getAll({});
    const scenesMap = new Map(scenes.map((s) => [s.id, s]));

    let playlistsMap: Map<string, Playlist> | undefined;
    if (scenes.some((s) => !s.imageUrl && !!s.playlistId)) {
      const playlistManager = await PlaylistManager.getInstance();
      const playlists = await playlistManager.getAll();
      playlistsMap = new Map(playlists.map((p) => [p.id, p]));
    }

    let cachedImages = 0;
    let builtImages = 0;
    for (const sessionId of idsSet.values()) {
      const session = sessionsMap.get(sessionId);
      if (!session) continue;
      const imageUrls = this.resolveSessionImageUrls(
        session,
        scenesMap,
        playlistsMap
      );
      if (!imageUrls.length) {
        imageMap[sessionId] = null;
        continue;
      }
      const cacheKey = `${session.id}:${imageUrls.join('|')}`;
      const cachedImage = this.imageCache.get(cacheKey);
      if (cachedImage !== undefined) {
        imageMap[sessionId] = cachedImage;
        cachedImages++;
        continue;
      }
      const newImage = await combineImagesFromUrls(imageUrls);
      builtImages++;
      this.imageCache.put(cacheKey, newImage);
      imageMap[sessionId] = newImage;
    }

    this.logger.log(
      `Session images - ${cachedImages} used from cache - ${builtImages} new images`
    );

    return imageMap;
  }

  private resolveSessionImageUrls(
    session: SessionData,
    scenesMap: Map<string, Scene>,
    playlistsMap?: Map<string, Playlist>
  ): string[] {
    return [...session.scenes]
      .sort(orderSceneRefFn)
      .map((ref) => scenesMap.get(ref.sceneId))
      .filter((scene): scene is Scene => scene !== undefined)
      .map(
        (scene) =>
          scene.imageUrl ||
          (scene.playlistId
            ? playlistsMap?.get(scene.playlistId)?.imageUrl
            : undefined)
      )
      .filter((url): url is string => !!url);
  }

  private static SearchFn(item: SessionData, filter: string): boolean {
    if (!filter) {
      return true;
    }
    const filterLower = filter.toLowerCase();
    return (
      item.name.toLowerCase().includes(filterLower) ||
      (item.description?.toLowerCase().includes(filterLower) ?? false)
    );
  }

  private static SortFn(
    itemA: SessionData,
    itemB: SessionData,
    sortBy: keyof SessionData | string,
    direction: SortDirection
  ) {
    const directionMul = direction === SortDirection.ASC ? 1 : -1;
    switch (sortBy) {
      case 'order':
        return (itemA.order - itemB.order) * directionMul;
      case 'name':
        return itemA.name.localeCompare(itemB.name) * directionMul;
      case 'dateOfSession':
        return (
          SessionManager.CompareDates(itemA, itemB, 'dateOfSession') *
          directionMul
        );
      case 'dateCreated':
        return (
          SessionManager.CompareDates(itemA, itemB, 'dateCreated') *
          directionMul
        );
      default:
        return (
          SessionManager.CompareDates(itemA, itemB, 'dateUpdated') *
          directionMul
        );
    }
  }

  private static CompareDates(
    itemA: SessionData,
    itemB: SessionData,
    property: 'dateOfSession' | 'dateCreated' | 'dateUpdated'
  ): number {
    if (itemA[property] === undefined && itemB[property] === undefined) {
      return 0;
    }
    if (itemA[property] === undefined) {
      return -1;
    }
    if (itemB[property] === undefined) {
      return 1;
    }
    return itemA[property]!.getTime() - itemB[property]!.getTime();
  }
}

// Used to order `SessionSceneRef` by their `order` values.
const orderSceneRefFn = (
  refA: SessionSceneRef,
  refB: SessionSceneRef
): number => {
  return refA.order - refB.order;
};

// Sets current index in the list as order value for `SessionSceneRef`.
const mapRefIndexToOrder = (
  ref: SessionSceneRef,
  index: number
): SessionSceneRef => ({
  ...ref,
  order: index,
});
