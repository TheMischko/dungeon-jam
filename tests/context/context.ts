import { Page, ElectronApplication } from 'playwright';
import { AudioTrack } from '@shared/models/track.model';

export class TestContext {
  public electronApp!: ElectronApplication;
  public windows!: AppWindows;
  public uploadedTracks: AudioTrack[] = [];
  public storedImagePaths: Record<string, string> = {};
}

export type AppWindows = {
  mainWindow: Page;
  sidebarWindow: Page;
  topbarWindow: Page;
};
