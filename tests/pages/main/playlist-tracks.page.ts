import { Locator } from 'playwright';
import { TestContext } from '../../context/context';
import { BaseMainPage } from '../_base/base-main.page';
import { PlaylistLandingSelectors } from '../../selectors/main/playlist-landing.selectors';
import { PlaylistTracksSelectors } from '../../selectors/main/playlist-tracks.selectors';

export class PlaylistTracksPage extends BaseMainPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  async openPlaylistDetail(playlistName: string): Promise<void> {
    await this.page
      .locator(PlaylistLandingSelectors.CARD_WITH_TEXT(playlistName))
      .first()
      .click();
  }

  async clickAddTracksFromLibrary(): Promise<void> {
    await this.page.locator(PlaylistTracksSelectors.ADD_TRACKS_BUTTON).click();
  }

  async selectTrackInModal(title: string): Promise<void> {
    const row = this.page
      .locator(PlaylistTracksSelectors.MODAL_ROW_WITH_TEXT(title))
      .first();
    await row.waitFor({ state: 'visible' });
    await row.locator('mat-checkbox').click();
  }

  async unselectTrackInModal(title: string): Promise<void> {
    const checkbox = this.page
      .locator(PlaylistTracksSelectors.MODAL_SELECTED_ITEM_CHECKBOX(title))
      .first();
    await checkbox.waitFor({ state: 'visible' });
    await checkbox.click();
  }

  async getSelectedTrackTitlesInModal(): Promise<string[]> {
    const titles = await this.page
      .locator(PlaylistTracksSelectors.MODAL_SELECTED_ITEM_LABELS)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  async clickCancelInModal(): Promise<void> {
    await this.page.locator(PlaylistTracksSelectors.MODAL_CANCEL_BUTTON).click();
    await this.page
      .locator(
        PlaylistTracksSelectors.MODAL_OVERLAY + ' .mat-mdc-dialog-container'
      )
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
  }

  async clickSaveInModal(): Promise<void> {
    await this.page.locator(PlaylistTracksSelectors.MODAL_SAVE_BUTTON).click();
    await this.page
      .locator(
        PlaylistTracksSelectors.MODAL_OVERLAY + ' .mat-mdc-dialog-container'
      )
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
  }

  getDetailTrackRow(title: string): Locator {
    return this.page
      .locator(PlaylistTracksSelectors.DETAIL_TRACK_ROW_WITH_TEXT(title))
      .first();
  }

  async clickPlayPlaylist(): Promise<void> {
    const playBtn = this.page.locator(
      PlaylistTracksSelectors.PLAYLIST_HEADER_PLAY_BUTTON
    );
    await playBtn.waitFor({ state: 'visible' });
    await playBtn.click();
  }

  async clickCreateChildPlaylist(): Promise<void> {
    const btn = this.page.locator(
      PlaylistTracksSelectors.CREATE_CHILD_PLAYLIST_BUTTON
    );
    await btn.waitFor({ state: 'visible' });
    await btn.click();
  }

  async getChildPlaylistTitles(): Promise<string[]> {
    const titles = await this.page
      .locator(PlaylistTracksSelectors.CHILD_CARD_TITLES)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  getChildPlaylistCard(title: string): Locator {
    return this.page
      .locator(PlaylistTracksSelectors.CHILD_CARD_WITH_TEXT(title))
      .first();
  }

  async dragChildPlaylistTo(
    sourceTitle: string,
    targetTitle: string
  ): Promise<void> {
    const source = this.page
      .locator(PlaylistTracksSelectors.CHILD_DRAG_ITEM(sourceTitle))
      .first();
    const target = this.page
      .locator(PlaylistTracksSelectors.CHILD_DRAG_ITEM(targetTitle))
      .first();
    await source.waitFor({ state: 'visible' });
    await target.waitFor({ state: 'visible' });

    const sourceBox = await source.boundingBox();
    const targetBox = await target.boundingBox();
    if (!sourceBox || !targetBox) {
      throw new Error('Could not resolve child playlist card bounding boxes');
    }

    const startX = sourceBox.x + sourceBox.width / 2;
    const startY = sourceBox.y + sourceBox.height / 2;
    const endX =
      targetBox.x >= sourceBox.x
        ? targetBox.x + targetBox.width - 8
        : targetBox.x + 8;
    const endY = targetBox.y + targetBox.height / 2;

    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    await this.page.mouse.move(startX + 10, startY, { steps: 5 });
    await this.page.mouse.move(endX, endY, { steps: 20 });
    await this.page.waitForTimeout(150);
    await this.page.mouse.up();
  }

  async moveTrackToChildPlaylist(
    trackTitle: string,
    childPlaylistName: string
  ): Promise<void> {
    const actionsBtn = this.page
      .locator(PlaylistTracksSelectors.DETAIL_TRACK_ROW_ACTIONS_BUTTON(trackTitle))
      .first();
    await actionsBtn.waitFor({ state: 'visible' });
    await actionsBtn.click();

    const moveMenuItem = this.page
      .locator(PlaylistTracksSelectors.MENU_ITEM_WITH_TEXT('Move to child playlist'))
      .first();
    await moveMenuItem.waitFor({ state: 'visible' });
    await moveMenuItem.click();

    const childMenuItem = this.page
      .locator(PlaylistTracksSelectors.MENU_ITEM_WITH_TEXT(childPlaylistName))
      .first();
    await childMenuItem.waitFor({ state: 'visible' });
    await childMenuItem.click();
  }

  async clickChildPlaylistCardPlayButton(title: string): Promise<void> {
    const card = this.getChildPlaylistCard(title);
    await card.waitFor({ state: 'visible' });
    await card.hover();
    const playBtn = this.page
      .locator(PlaylistTracksSelectors.CHILD_CARD_PLAY_BUTTON(title))
      .first();
    await playBtn.waitFor({ state: 'visible' });
    await playBtn.click();
  }

  async removeTrackFromPlaylist(trackTitle: string): Promise<void> {
    const actionsBtn = this.page
      .locator(PlaylistTracksSelectors.DETAIL_TRACK_ROW_ACTIONS_BUTTON(trackTitle))
      .first();
    await actionsBtn.waitFor({ state: 'visible' });
    await actionsBtn.click();

    const removeOption = this.page
      .locator(PlaylistTracksSelectors.MENU_ITEM_WITH_TEXT('Remove from playlist'))
      .first();
    await removeOption.waitFor({ state: 'visible' });
    await removeOption.click();
  }
}
