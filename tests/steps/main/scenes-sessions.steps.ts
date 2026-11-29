import { binding, then, when } from 'cucumber-tsflow';
import { expect } from 'playwright/test';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { ScenesSessionsPage } from '../../pages/main/scenes-sessions.page';
import { ScenesSessionsSelectors } from '../../selectors/main/scenes-sessions.selectors';

@binding([TestContext])
export class ScenesSessionsSteps extends BaseSteps {
  private page: ScenesSessionsPage;

  constructor(protected context: TestContext) {
    super(context);
    this.page = new ScenesSessionsPage(context);
  }

  @when(
    'the user creates a scene named {string} with tag {string} selecting playlist {string} via autocomplete query {string}'
  )
  async createSceneWithAutocomplete(
    sceneName: string,
    tagName: string,
    playlistName: string,
    query: string
  ): Promise<void> {
    await this.page.createSceneWithPlaylistAutocomplete(
      sceneName,
      query,
      playlistName,
      tagName
    );
  }

  @then('the scene card {string} should display tag {string}')
  async assertSceneCardHasTag(
    sceneName: string,
    tagName: string
  ): Promise<void> {
    await expect(this.page.getSceneCardTag(sceneName, tagName)).toBeVisible({
      timeout: 10000,
    });
  }

  @then('the scene card {string} should display a fallback artwork image')
  async assertSceneCardHasFallbackImage(sceneName: string): Promise<void> {
    const img = this.page.getSceneCardImage(sceneName);
    await expect(img).toBeVisible({ timeout: 10000 });
    await expect(img).toHaveAttribute('src', /^data:image\//);
  }

  @when('the user opens the scene detail for {string}')
  async openSceneDetail(sceneName: string): Promise<void> {
    await this.page.openSceneDetail(sceneName);
  }

  @then('the scene console should display a fallback artwork image')
  async assertSceneConsoleHasFallbackImage(): Promise<void> {
    const img = this.page.getSceneConsoleImage();
    await expect(img).toBeVisible({ timeout: 10000 });
    await expect(img).toHaveAttribute('src', /^data:image\//);
  }

  @then('the scene console should show playlist {string} and track {string}')
  async assertSceneConsolePlaylistAndTrack(
    playlistName: string,
    trackName: string
  ): Promise<void> {
    await expect(this.page.getSceneConsolePlaylistTitle()).toContainText(
      playlistName,
      { timeout: 10000 }
    );
    await expect(this.page.getSceneConsoleTrackRow(trackName)).toBeVisible({
      timeout: 10000,
    });
  }

  @when(
    'the user searches {string} in the select playlist modal and cancels'
  )
  async searchAndCancelPlaylistModal(searchQuery: string): Promise<void> {
    await this.page.openPlaylistSelectionModal();
    await this.page.searchInPlaylistSelectionModal(searchQuery);
    await this.page.page.waitForTimeout(300);
    await this.page.cancelPlaylistSelectionModal();
  }

  @when(
    'the user changes the scene playlist to {string} via the select playlist modal after searching {string}'
  )
  async searchSelectAndSavePlaylistModal(
    playlistName: string,
    searchQuery: string
  ): Promise<void> {
    await this.page.openPlaylistSelectionModal();
    await this.page.searchInPlaylistSelectionModal(searchQuery);
    await this.page.selectAndSaveInPlaylistSelectionModal(playlistName);
  }

  @when(
    'the user opens the session detail for {string} and assigns scene {string}'
  )
  async openSessionAndAssignScene(
    sessionName: string,
    sceneName: string
  ): Promise<void> {
    await this.page.openSessionDetailAndAssignScene(sessionName, sceneName);
  }

  @when('the user unassigns playlist {string} via the scene pencil icon')
  async unassignPlaylistViaPencil(playlistName: string): Promise<void> {
    await this.page.openPlaylistSelectionModal();
    await this.page.selectAndSaveInPlaylistSelectionModal(playlistName);
  }

  @then('the Select playlist button should be visible in the scene console')
  async assertSelectPlaylistButtonVisible(): Promise<void> {
    const btn = this.page.getAssignPlaylistButton();
    await expect(btn).toBeVisible({ timeout: 10000 });
    await expect(btn).toBeInViewport();
  }

  @when('the user clicks Select playlist and assigns {string}')
  async clickSelectPlaylistAndAssign(playlistName: string): Promise<void> {
    await this.page.openPlaylistSelectionViaButton();
    await this.page.selectAndSaveInPlaylistSelectionModal(playlistName);
  }

  @when('the user drags scene {string} to {string}')
  async dragScene(sourceTitle: string, targetTitle: string): Promise<void> {
    await this.page.dragItem(
      ScenesSessionsSelectors.SCENE_DRAG_ITEM(sourceTitle),
      ScenesSessionsSelectors.SCENE_DRAG_ITEM(targetTitle)
    );
    await this.page.page.waitForTimeout(300);
  }

  @then('the scenes should appear in order {string}')
  async assertSceneOrder(commaSeparated: string): Promise<void> {
    const expected = commaSeparated.split(',').map((s) => s.trim());
    await expect
      .poll(async () => await this.page.getSceneTitles(), { timeout: 10000 })
      .toEqual(expected);
  }

  @when('the user drags session {string} to {string}')
  async dragSession(sourceTitle: string, targetTitle: string): Promise<void> {
    await this.page.dragItem(
      ScenesSessionsSelectors.SESSION_DRAG_ITEM(sourceTitle),
      ScenesSessionsSelectors.SESSION_DRAG_ITEM(targetTitle)
    );
    await this.page.page.waitForTimeout(300);
  }

  @then('the sessions should appear in order {string}')
  async assertSessionOrder(commaSeparated: string): Promise<void> {
    const expected = commaSeparated.split(',').map((s) => s.trim());
    await expect
      .poll(async () => await this.page.getSessionTitles(), { timeout: 10000 })
      .toEqual(expected);
  }
}
