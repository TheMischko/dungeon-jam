import { binding, then, when } from 'cucumber-tsflow';
import { expect } from 'playwright/test';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { PlaylistTracksPage } from '../../pages/main/playlist-tracks.page';
import { EditPlaylistPage } from '../../pages/main/edit-playlist.page';

@binding([TestContext])
export class PlaylistTracksSteps extends BaseSteps {
  private page: PlaylistTracksPage;
  private editModalPage: EditPlaylistPage;

  constructor(protected context: TestContext) {
    super(context);
    this.page = new PlaylistTracksPage(context);
    this.editModalPage = new EditPlaylistPage(context);
  }

  @when('the user opens the playlist detail for {string}')
  async openPlaylistDetail(playlistName: string): Promise<void> {
    await this.page.openPlaylistDetail(playlistName);
  }

  @when('the user clicks "Add tracks from library" on the playlist detail page')
  async clickAddTracksFromLibrary(): Promise<void> {
    await this.page.clickAddTracksFromLibrary();
  }

  @when('the user selects the track {string} in the select tracks modal')
  async selectTrackInModal(title: string): Promise<void> {
    await this.page.selectTrackInModal(title);
  }

  @when('the user unselects the track {string} in the select tracks modal')
  async unselectTrackInModal(title: string): Promise<void> {
    await this.page.unselectTrackInModal(title);
  }

  @then('the select tracks modal should list selected tracks in order {string}')
  async assertSelectedTracksInModal(commaSeparated: string): Promise<void> {
    const expected = commaSeparated
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await expect
      .poll(async () => await this.page.getSelectedTrackTitlesInModal(), {
        timeout: 10000,
      })
      .toEqual(expected);
  }

  @when('the user cancels the select tracks modal')
  async cancelSelectTracksModal(): Promise<void> {
    await this.page.clickCancelInModal();
  }

  @when('the user clicks save in the select tracks modal')
  async clickSaveInModal(): Promise<void> {
    await this.page.clickSaveInModal();
  }

  @then('the playlist detail page should display the track {string}')
  async detailPageShowsTrack(title: string): Promise<void> {
    const row = this.page.getDetailTrackRow(title);
    await expect(row).toBeVisible();
  }

  @then('the playlist detail page should not display the track {string}')
  async detailPageHidesTrack(title: string): Promise<void> {
    const row = this.page.getDetailTrackRow(title);
    await expect(row).toBeHidden();
  }

  @when('the user creates a child playlist named {string}')
  async createChildPlaylist(childName: string): Promise<void> {
    await this.page.clickCreateChildPlaylist();
    await this.editModalPage.fillName(childName);
    await this.editModalPage.clickSave();
    await expect(this.page.getChildPlaylistCard(childName)).toBeVisible({
      timeout: 10000,
    });
  }

  @when('the user drags child playlist {string} to {string}')
  async dragChildPlaylist(
    sourceTitle: string,
    targetTitle: string
  ): Promise<void> {
    await this.page.dragChildPlaylistTo(sourceTitle, targetTitle);
  }

  @when('the user waits {int} milliseconds')
  async waitMilliseconds(waitMs: number): Promise<void> {
    await this.page.page.waitForTimeout(waitMs);
  }

  @then('the child playlists should appear in order {string}')
  async assertChildPlaylistOrder(commaSeparatedNames: string): Promise<void> {
    const expected = commaSeparatedNames.split(',').map((n) => n.trim());
    await expect
      .poll(async () => await this.page.getChildPlaylistTitles(), {
        timeout: 10000,
      })
      .toEqual(expected);
  }

  @when('the user moves track {string} to child playlist {string}')
  async moveTrackToChild(
    trackTitle: string,
    childPlaylistName: string
  ): Promise<void> {
    await this.page.moveTrackToChildPlaylist(trackTitle, childPlaylistName);
  }

  @when('the user hovers over child playlist card {string} and clicks play')
  async playChildPlaylistCard(childPlaylistName: string): Promise<void> {
    await this.page.clickChildPlaylistCardPlayButton(childPlaylistName);
  }

  @when('the user removes track {string} from the playlist')
  async removeTrackFromPlaylist(trackTitle: string): Promise<void> {
    await this.page.removeTrackFromPlaylist(trackTitle);
  }
}
