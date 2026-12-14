import { binding, given, then, when } from 'cucumber-tsflow';
import { expect } from 'playwright/test';
import path from 'node:path';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { ScenesSessionsPage } from '../../pages/main/scenes-sessions.page';
import { ScenesSessionsSelectors } from '../../selectors/main/scenes-sessions.selectors';
import { createPlaylist, getPlaylists } from '../../apis/playlists.api';
import { createScene, getScenes, updateScene } from '../../apis/scenes.api';
import { getTracks } from '../../apis/tracks.api';
import { createSession, updateSession } from '../../apis/sessions.api';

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

  @given('a scene {string} exists')
  async createSimpleScene(sceneName: string): Promise<void> {
    await createScene(this.page.page, {
      name: sceneName,
      tags: [],
    });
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

  @given(
    'a session {string} with description {string} and scene {string} using playlist {string} with image {string} is prepared'
  )
  async prepareSessionWithPlaylistArtworkFallback(
    sessionName: string,
    description: string,
    sceneName: string,
    playlistName: string,
    imageFixture: string
  ): Promise<void> {
    const imagePath = path.join(
      __dirname,
      `../../fixtures/images/${imageFixture}`
    );
    const playlist = await createPlaylist(this.page.page, {
      name: playlistName,
      imageUrl: imagePath,
      tags: [],
    });
    const scene = await createScene(this.page.page, {
      name: sceneName,
      playlistId: playlist.id,
      tags: [],
    });
    const session = await createSession(this.page.page, {
      name: sessionName,
      description,
    });
    await updateSession(this.page.page, {
      id: session.id,
      scenesAdded: [{ sceneId: scene.id, order: 0 }],
    });
  }

  @given(
    'a scene {string} with image fixture {string} assigned to session {string} is prepared'
  )
  async prepareSceneWithImageAssignedToSession(
    sceneName: string,
    imageFixture: string,
    sessionName: string
  ): Promise<void> {
    const fixturePath = path.join(
      __dirname,
      `../../fixtures/images/${imageFixture}`
    );
    const scene = await createScene(this.page.page, {
      name: sceneName,
      imageUrl: fixturePath,
      tags: [],
    });
    expect(scene.imageUrl).toBeTruthy();
    expect(scene.imageUrl).not.toBe(fixturePath);
    this.context.storedImagePaths[sceneName] = scene.imageUrl!;

    const session = await createSession(this.page.page, {
      name: sessionName,
    });
    await updateSession(this.page.page, {
      id: session.id,
      scenesAdded: [{ sceneId: scene.id, order: 0 }],
    });
  }

  @when('the user searches {string} on the sessions page')
  async searchSessions(query: string): Promise<void> {
    await this.page.searchSessions(query);
  }

  @then('the session card {string} should display a generated collage image')
  async assertSessionCardHasCollage(sessionName: string): Promise<void> {
    const img = this.page.getSessionCardImage(sessionName);
    await expect(img).toBeVisible({ timeout: 10000 });
    await expect(img).toHaveAttribute('src', /^data:image\//);
  }

  @then('the scene console should have no assigned ambience or stingers')
  async assertSceneHasNoSoundEffects(): Promise<void> {
    await expect(this.page.getSceneEmptySections()).toHaveCount(2, {
      timeout: 10000,
    });
  }

  @when('the user deletes the current scene from scene detail')
  async deleteCurrentScene(): Promise<void> {
    await this.page.deleteCurrentScene();
  }

  @when(
    'the user opens the session detail for {string} and verifies no scenes remain'
  )
  async openSessionAndVerifyEmptyScenes(sessionName: string): Promise<void> {
    await this.page.openSessionDetail(sessionName);
    await expect(this.page.getSessionSceneConsoles()).toHaveCount(0, {
      timeout: 10000,
    });
  }

  @given('there is a scene prepared called {string} using playlist {string}')
  async prepareSceneWithPlaylist(
    sceneName: string,
    playlistName: string
  ): Promise<void> {
    const playlists = await getPlaylists(this.page.page);
    const playlist = playlists.find((p) => p.name === playlistName);
    expect(playlist, `Playlist "${playlistName}" not prepared`).toBeTruthy();
    await createScene(this.page.page, {
      name: sceneName,
      playlistId: playlist!.id,
      tags: [],
    });
  }

  @given('the scene {string} has intro tracks {string} prepared')
  async prepareSceneIntroTracks(
    sceneName: string,
    commaSeparatedTrackNames: string
  ): Promise<void> {
    const scenes = await getScenes(this.page.page);
    const scene = scenes.find((s) => s.name === sceneName);
    expect(scene, `Scene "${sceneName}" not prepared`).toBeTruthy();

    const tracks = await getTracks(this.page.page);
    const introTrackIds = commaSeparatedTrackNames
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => {
        const track = tracks.find((t) => t.name === name);
        expect(track, `Track "${name}" not prepared`).toBeTruthy();
        return track!.id;
      });

    await updateScene(this.page.page, { id: scene!.id, introTrackIds });
  }

  @when('the user switches the scene console to {string} music mode')
  async switchSceneConsoleMusicMode(mode: string): Promise<void> {
    await this.page.switchSceneConsoleMusicMode(mode);
  }

  @then('the scene console should be in {string} music mode')
  async assertSceneConsoleMusicMode(mode: string): Promise<void> {
    await expect(this.page.getSceneConsoleMusicModeButton(mode)).toHaveClass(
      /active/,
      { timeout: 10000 }
    );
  }

  @when('the user opens the intro tracks editor in the scene console')
  async openIntroTracksEditor(): Promise<void> {
    await this.page.openIntroTracksEditor();
  }

  @then('the intro tracks button in the scene console should read {string}')
  async assertIntroTracksButtonText(text: string): Promise<void> {
    await expect(this.page.getSceneConsoleIntroTracksButton()).toHaveText(
      text,
      { timeout: 10000 }
    );
  }

  @then('the scene console should list tracks {string} in order')
  async assertSceneConsoleTracks(commaSeparated: string): Promise<void> {
    const expected = commaSeparated
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await expect
      .poll(async () => await this.page.getSceneConsoleTrackTitles(), {
        timeout: 10000,
      })
      .toEqual(expected);
  }

  @then('the scene console should list no tracks')
  async assertSceneConsoleHasNoTracks(): Promise<void> {
    await expect
      .poll(async () => await this.page.getSceneConsoleTrackTitles(), {
        timeout: 10000,
      })
      .toEqual([]);
  }

  @when('the user clicks play scene in the scene console')
  async clickScenePlay(): Promise<void> {
    await this.page.clickScenePlay();
  }
}
