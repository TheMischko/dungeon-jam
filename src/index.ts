import { app, BrowserWindow, powerSaveBlocker } from 'electron';
import { StartupManager } from './main/managers/startup.manager';
import { Logger } from './main/utils/logger';
import os from 'node:os';
import path from 'path';
import { AppInfoManager } from './main/managers/app-info.manager';
import pkg from '../package.json';

import { DatabaseWrapper } from './main/database/database';
import { MediaProtocolManager } from './main/managers/media-protocol.manager';

const ENV = process.env.ENV || process.env.DEFAULT_ENV || 'production';
const appLogger = new Logger('APP', 'cyanBright');
let startupManager: StartupManager;
let powerSaveBlockerId: number | null = null;
// Prevent Chromium from throttling renderers and timers when window is minimized or hidden on Windows
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch(
  'disable-features',
  'CalculateNativeWinOcclusion,UseEcoQoSForBackgroundProcess,IntensiveWakeUpThrottling'
);

const versionArg = process.argv.find((arg) => arg.startsWith('--app-version='));
const appVersion = versionArg
  ? versionArg.split('=')[1]
  : process.env.TEST_APP_VERSION || pkg.version;
app.name = pkg.name;
// @ts-ignore
app.version = appVersion;
app.getVersion = () => appVersion;
MediaProtocolManager.RegisterMediaProtocol();

if (!app.isPackaged) {
  const appData = app.getPath('appData');
  app.setPath('userData', path.join(appData, app.name));
}

Logger.initGlobalErrorHandlers();
Logger.cleanOldLogs(20);

app.on('ready', async () => {
  try {
    try {
      os.setPriority(os.constants.priority.PRIORITY_ABOVE_NORMAL);
    } catch (e) {
      appLogger.logWarning('Could not set process priority', {
        error: String(e),
      });
    }

    // Prevent app suspension and aggressive power throttling on Windows
    powerSaveBlockerId = powerSaveBlocker.start('prevent-app-suspension');

    appLogger.log(`Starting DungeonJam v${app.getVersion()}`, {
      env: ENV,
    });
    // Must run before any window is created/navigates, otherwise its
    // webContents won't route media:// requests until the next navigation.
    MediaProtocolManager.getInstance();
    startupManager = StartupManager.getInstance(__dirname, ENV);
    const managersInitSuccess = await startupManager.initializeAllManagers();
    const resourcesInitSuccess = await startupManager.initializeResources();
    const initSuccess = managersInitSuccess && resourcesInitSuccess;
    if (!initSuccess) {
      appLogger.logErrorMessage('Failed to initialize all managers. Exiting.');
      app.quit();
      return;
    } else {
      const appInfoManager = await AppInfoManager.getInstance();
      appInfoManager.sendAppReadySignal();
    }
    await startupManager.afterAllInitialized();
    boostAudioProcessPriorities();
  } catch (e) {
    appLogger.logErrorMessage('Fatal error during startup', {
      error: String(e),
    });
    app.quit();
  }
});

function boostAudioProcessPriorities(): void {
  const apply = () => {
    for (const metric of app.getAppMetrics()) {
      if (
        metric.type === 'Browser' ||
        metric.type === 'Tab' ||
        metric.type === 'Utility'
      ) {
        try {
          os.setPriority(
            metric.pid,
            os.constants.priority.PRIORITY_ABOVE_NORMAL
          );
        } catch {
          // Ignore processes that exited or disallow priority changes
        }
      }
    }
  };

  apply();
  app.on('browser-window-created', (_event, win) => {
    win.on('minimize', () => setTimeout(apply, 150));
  });
  for (const win of BrowserWindow.getAllWindows()) {
    win.on('minimize', () => setTimeout(apply, 150));
  }
}

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', async () => {
  if (
    powerSaveBlockerId !== null &&
    powerSaveBlocker.isStarted(powerSaveBlockerId)
  ) {
    powerSaveBlocker.stop(powerSaveBlockerId);
  }
  DatabaseWrapper.cleanupTempDb();
  await startupManager.onAppEnd();
});
