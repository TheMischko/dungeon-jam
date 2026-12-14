import { Locator } from 'playwright';
import { TestContext } from '../../context/context';
import { BaseMainPage } from '../_base/base-main.page';
import { ScenesSessionsSelectors } from '../../selectors/main/scenes-sessions.selectors';

export class ScenesSessionsPage extends BaseMainPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  async createSceneWithPlaylistAutocomplete(
    sceneName: string,
    playlistSearch: string,
    playlistName: string,
    tagName?: string
  ): Promise<void> {
    await this.page
      .locator(ScenesSessionsSelectors.CREATE_SCENE_BUTTON)
      .click();

    const modal = this.page.locator(ScenesSessionsSelectors.EDIT_SCENE_MODAL);
    await modal.waitFor({ state: 'visible' });

    await modal
      .getByLabel(ScenesSessionsSelectors.SCENE_NAME_LABEL)
      .fill(sceneName);

    if (tagName) {
      const tagInput = this.page.locator(
        ScenesSessionsSelectors.EDIT_SCENE_TAG_INPUT
      );
      await tagInput.fill(tagName);
      await tagInput.press('Enter');
    }

    const playlistInput = modal.getByRole('combobox', {
      name: ScenesSessionsSelectors.PLAYLIST_SELECT_LABEL,
    });
    await playlistInput.click();
    await playlistInput.fill(playlistSearch);

    const option = this.page
      .locator(ScenesSessionsSelectors.AUTOCOMPLETE_OPTION(playlistName))
      .first();
    await option.waitFor({ state: 'visible' });
    await option.click();

    await this.page
      .locator(ScenesSessionsSelectors.EDIT_SCENE_SAVE_BUTTON)
      .click();
    await modal.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  }

  getSceneCardTag(sceneName: string, tagName: string): Locator {
    return this.page
      .locator(ScenesSessionsSelectors.SCENE_CARD_TAG(sceneName, tagName))
      .first();
  }

  getSceneCardImage(sceneName: string): Locator {
    return this.page
      .locator(ScenesSessionsSelectors.SCENE_CARD_IMAGE(sceneName))
      .first();
  }

  async openSceneDetail(sceneName: string): Promise<void> {
    const card = this.page
      .locator(ScenesSessionsSelectors.SCENE_DRAG_ITEM(sceneName))
      .first();
    await card.waitFor({ state: 'visible' });
    await card.click();
  }

  getSceneConsoleImage(): Locator {
    return this.page.locator(ScenesSessionsSelectors.SCENE_CONSOLE_IMAGE);
  }

  getSceneConsolePlaylistTitle(): Locator {
    return this.page.locator(
      ScenesSessionsSelectors.SCENE_CONSOLE_PLAYLIST_TITLE
    );
  }

  getSceneConsoleTrackRow(trackTitle: string): Locator {
    return this.page
      .locator(ScenesSessionsSelectors.SCENE_CONSOLE_TRACK_ROW(trackTitle))
      .first();
  }

  async openPlaylistSelectionModal(): Promise<void> {
    const editBtn = this.page.locator(
      ScenesSessionsSelectors.SCENE_CONSOLE_EDIT_PLAYLIST_BUTTON
    );
    await editBtn.waitFor({ state: 'visible' });
    await editBtn.click();
    await this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_MODAL)
      .waitFor({ state: 'visible' });
  }

  async searchInPlaylistSelectionModal(query: string): Promise<void> {
    const searchInput = this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_MODAL)
      .getByLabel('Search');
    await searchInput.fill(query);
  }

  async cancelPlaylistSelectionModal(): Promise<void> {
    await this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_CANCEL)
      .click();
    await this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_MODAL)
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
  }

  async selectAndSaveInPlaylistSelectionModal(
    playlistName: string
  ): Promise<void> {
    const card = this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_CARD(playlistName))
      .first();
    await card.waitFor({ state: 'visible' });
    await card.click();

    await this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_SAVE)
      .click();
    await this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_MODAL)
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
  }

  getAssignPlaylistButton(): Locator {
    return this.page.locator(
      ScenesSessionsSelectors.SCENE_CONSOLE_ASSIGN_PLAYLIST_BUTTON
    );
  }

  async openSessionDetailAndAssignScene(
    sessionName: string,
    sceneName: string
  ): Promise<void> {
    const card = this.page
      .locator(ScenesSessionsSelectors.SESSION_DRAG_ITEM(sessionName))
      .first();
    await card.waitFor({ state: 'visible' });
    await card.click();

    const editScenesBtn = this.page.locator(
      ScenesSessionsSelectors.SESSION_EDIT_SCENES_BUTTON
    );
    await editScenesBtn.waitFor({ state: 'visible' });
    await editScenesBtn.click();

    const modal = this.page.locator(
      ScenesSessionsSelectors.SESSION_SCENE_ASSIGNMENT_MODAL
    );
    await modal.waitFor({ state: 'visible' });

    const checkbox = this.page
      .locator(ScenesSessionsSelectors.SESSION_SCENE_CHECKBOX(sceneName))
      .first();
    await checkbox.waitFor({ state: 'visible' });
    await checkbox.click();

    await this.page
      .locator(ScenesSessionsSelectors.SESSION_SCENE_SAVE)
      .click();
    await modal.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  }

  async openPlaylistSelectionViaButton(): Promise<void> {
    const btn = this.getAssignPlaylistButton();
    await btn.waitFor({ state: 'visible' });
    await btn.click();
    await this.page
      .locator(ScenesSessionsSelectors.PLAYLIST_SELECTION_MODAL)
      .waitFor({ state: 'visible' });
  }

  async getSceneTitles(): Promise<string[]> {
    const titles = await this.page
      .locator(ScenesSessionsSelectors.SCENE_GRID_TITLES)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  async getSessionTitles(): Promise<string[]> {
    const titles = await this.page
      .locator(ScenesSessionsSelectors.SESSION_GRID_TITLES)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  async dragItem(sourceSelector: string, targetSelector: string): Promise<void> {
    const source = this.page.locator(sourceSelector).first();
    const target = this.page.locator(targetSelector).first();
    await source.waitFor({ state: 'visible' });
    await target.waitFor({ state: 'visible' });

    const sourceBox = await source.boundingBox();
    const targetBox = await target.boundingBox();
    if (!sourceBox || !targetBox) {
      throw new Error('Could not resolve drag item bounding boxes');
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

  async searchSessions(query: string): Promise<void> {
    await this.searchInInput(
      ScenesSessionsSelectors.SESSIONS_SEARCH_INPUT,
      query
    );
  }

  getSessionCardImage(sessionTitle: string): Locator {
    return this.page
      .locator(ScenesSessionsSelectors.SESSION_CARD_IMAGE(sessionTitle))
      .first();
  }

  async deleteCurrentScene(): Promise<void> {
    const deleteBtn = this.page
      .locator(ScenesSessionsSelectors.SCENE_DELETE_BUTTON)
      .first();
    await deleteBtn.waitFor({ state: 'visible' });
    await deleteBtn.click();

    await this.confirmDialog();
  }

  async openSessionDetail(sessionName: string): Promise<void> {
    const card = this.page
      .locator(ScenesSessionsSelectors.SESSION_DRAG_ITEM(sessionName))
      .first();
    await card.waitFor({ state: 'visible' });
    await card.click();
  }

  getSessionSceneConsoles(): Locator {
    return this.page.locator(
      ScenesSessionsSelectors.SESSION_DETAIL_SCENE_CONSOLES
    );
  }

  getSceneEmptySections(): Locator {
    return this.page.locator(ScenesSessionsSelectors.SCENE_AMBIENCE_EMPTY);
  }

  async getSceneConsoleTrackTitles(): Promise<string[]> {
    const titles = await this.page
      .locator(ScenesSessionsSelectors.SCENE_CONSOLE_TRACK_TITLES)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  async switchSceneConsoleMusicMode(mode: string): Promise<void> {
    const btn = this.getSceneConsoleMusicModeButton(mode);
    await btn.waitFor({ state: 'visible' });
    await btn.click();
  }

  getSceneConsoleMusicModeButton(mode: string): Locator {
    return this.page
      .locator(ScenesSessionsSelectors.SCENE_CONSOLE_MUSIC_MODE_BUTTON(mode))
      .first();
  }

  getSceneConsoleIntroTracksButton(): Locator {
    return this.page
      .locator(ScenesSessionsSelectors.SCENE_CONSOLE_INTRO_TRACKS_BUTTON)
      .first();
  }

  async openIntroTracksEditor(): Promise<void> {
    const btn = this.getSceneConsoleIntroTracksButton();
    await btn.waitFor({ state: 'visible' });
    await btn.click();
  }

  async clickScenePlay(): Promise<void> {
    const btn = this.page
      .locator(ScenesSessionsSelectors.SCENE_CONSOLE_PLAY_BUTTON)
      .first();
    await btn.waitFor({ state: 'visible' });
    await btn.click();
  }
}
