import {
  UiPreferences,
  UiPreferencesData,
  UiPreferencesKey,
  UiPreferencesUpdateData,
} from '@shared/models/ui-preferences.model';
import { ipcMain } from 'electron';
import { withAppError } from '../utils/ipc-handler';
import { UiPreferencesChannel } from '@shared/models/channels.model';
import { Logger } from '../utils/logger';
import { DatabaseWrapper } from '../database/database';

export class UiPreferencesManager {
  private static _instance: UiPreferencesManager;

  private readonly DB_TABLE = 'uiPreferences';
  private logger = new Logger('UiPreferencesManager', 'whiteBright');
  private updateQueue: Promise<unknown> = Promise.resolve();

  constructor(private readonly database: DatabaseWrapper) {}

  public static async getInstance(): Promise<UiPreferencesManager> {
    if (!this._instance) {
      const databaseWrapper = await DatabaseWrapper.getInstance();
      this._instance = new UiPreferencesManager(databaseWrapper);
      this._instance.registerChannels();
    }
    return this._instance;
  }

  private registerChannels(): void {
    ipcMain.handle(
      UiPreferencesChannel.GET,
      withAppError(async (_, key: UiPreferencesKey) => {
        this.logger.log(
          `Received request to get UI preferences for key: ${key}`
        );
        return await this.getUiPreferences(key);
      })
    );

    ipcMain.handle(
      UiPreferencesChannel.UPDATE,
      withAppError(async (_, request: UiPreferencesUpdateData) => {
        this.logger.log(
          `Received request to update UI preferences for key: ${request.key}`,
          {
            request,
          }
        );
        return await this.updateUiPreferences(
          request.key,
          request.data,
          request.override
        );
      })
    );
  }

  public async getUiPreferences(key: UiPreferencesKey): Promise<UiPreferences> {
    const preferenceData = this.database.readTable<UiPreferencesData>(
      this.DB_TABLE
    );
    return preferenceData?.[key] || {};
  }

  public async updateUiPreferences(
    key: UiPreferencesKey,
    data: UiPreferences,
    override: boolean = false
  ): Promise<void> {
    await this.enqueueUpdate(async () => {
      const preferenceData = this.readDatabase();
      const currentDataForKey = preferenceData[key] ?? {};

      const dataToSave = override
        ? {
            ...data,
          }
        : {
            ...currentDataForKey,
            ...data,
          };

      await this.database.updateTable(this.DB_TABLE, {
        ...preferenceData,
        [key]: dataToSave,
      });
    });
  }

  private readDatabase(): UiPreferencesData {
    return this.database.readTable<UiPreferencesData>(this.DB_TABLE) ?? {};
  }

  private enqueueUpdate<T>(task: () => Promise<T>): Promise<T> {
    const next = this.updateQueue.then(task, task);
    this.updateQueue = next;
    return next;
  }
}
