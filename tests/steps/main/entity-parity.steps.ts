import { binding, given, then, when } from 'cucumber-tsflow';
import { expect } from 'playwright/test';
import * as fs from 'node:fs';
import path from 'node:path';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { EntityParityPage } from '../../pages/main/entity-parity.page';
import { EntityParitySelectors } from '../../selectors/main/entity-parity.selectors';
import { ScenesSessionsPage } from '../../pages/main/scenes-sessions.page';
import { createTag } from '../../apis/tags.api';
import {
  addTracksToPlaylists,
  createPlaylist,
} from '../../apis/playlists.api';
import { createScene, updateScene } from '../../apis/scenes.api';
import { createSession, updateSession } from '../../apis/sessions.api';
import { createSoundEffect } from '../../apis/sound-effects.api';
import { fetchAudioTrackData } from '../../apis/audio-files.api';
import { createTrack } from '../../apis/tracks.api';

@binding([TestContext])
export class EntityParitySteps extends BaseSteps {
  private page: EntityParityPage;
  private scenesSessionsPage: ScenesSessionsPage;

  constructor(protected context: TestContext) {
    super(context);
    this.page = new EntityParityPage(context);
    this.scenesSessionsPage = new ScenesSessionsPage(context);
  }

  @given(
    'a scene {string} with tag {string} and a sound effect {string} with tag {string} are prepared'
  )
  async prepareSceneAndSfxWithTags(
    sceneName: string,
    sceneTagTitle: string,
    sfxName: string,
    sfxTagTitle: string
  ): Promise<void> {
    const sceneTag = await createTag(this.page.page, {
      title: sceneTagTitle,
      color: '#aa6633',
    });
    const sfxTag = await createTag(this.page.page, {
      title: sfxTagTitle,
      color: '#225566',
    });

    await createScene(this.page.page, {
      name: sceneName,
      tags: [sceneTag.id],
    });

    const soundPath = path.join(__dirname, '../../fixtures/sounds/a-minor.mp3');
    const [audioTrack] = await fetchAudioTrackData(this.page.page, [soundPath]);
    await createSoundEffect(this.page.page, {
      name: sfxName,
      url: soundPath,
      duration: audioTrack.length,
      tags: [sfxTag.id],
    });
  }

  @given(
    'a playlist {string} with description {string} and tag {string} is prepared'
  )
  async preparePlaylistWithDescriptionAndTag(
    playlistName: string,
    description: string,
    tagTitle: string
  ): Promise<void> {
    const tag = await createTag(this.page.page, {
      title: tagTitle,
      color: '#3a7d44',
    });
    await createPlaylist(this.page.page, {
      name: playlistName,
      description,
      tags: [tag],
    });
  }

  @given(
    'a sound effect {string} with tag {string} and a sound effect {string} are prepared'
  )
  async prepareSoundEffectsWithAndWithoutTag(
    taggedSfxName: string,
    tagTitle: string,
    untaggedSfxName: string
  ): Promise<void> {
    const tag = await createTag(this.page.page, {
      title: tagTitle,
      color: '#225566',
    });
    const soundPath = path.join(__dirname, '../../fixtures/sounds/a-minor.mp3');
    const [audioTrack] = await fetchAudioTrackData(this.page.page, [soundPath]);

    await createSoundEffect(this.page.page, {
      name: taggedSfxName,
      url: soundPath,
      duration: audioTrack.length,
      tags: [tag.id],
    });
    await createSoundEffect(this.page.page, {
      name: untaggedSfxName,
      url: soundPath,
      duration: audioTrack.length,
      tags: [],
    });
  }

  @given('a scene {string} using sound effect {string} as ambience is prepared')
  async prepareSceneWithAmbience(
    sceneName: string,
    sfxName: string
  ): Promise<void> {
    const soundPath = path.join(__dirname, '../../fixtures/sounds/a-minor.mp3');
    const [audioTrack] = await fetchAudioTrackData(this.page.page, [soundPath]);
    const sfx = await createSoundEffect(this.page.page, {
      name: sfxName,
      url: soundPath,
      duration: audioTrack.length,
      tags: [],
    });
    const scene = await createScene(this.page.page, {
      name: sceneName,
      tags: [],
    });
    await updateScene(this.page.page, {
      id: scene.id,
      ambienceAdded: [sfx.id],
    });
  }

  @given(
    'a playlist {string} with image fixture {string} assigned to scene {string} is prepared'
  )
  async preparePlaylistWithImageAssignedToScene(
    playlistName: string,
    imageFixture: string,
    sceneName: string
  ): Promise<void> {
    const fixturePath = path.join(
      __dirname,
      `../../fixtures/images/${imageFixture}`
    );
    const playlist = await createPlaylist(this.page.page, {
      name: playlistName,
      imageUrl: fixturePath,
      tags: [],
    });
    expect(playlist.imageUrl).toBeTruthy();
    expect(playlist.imageUrl).not.toBe(fixturePath);
    this.context.storedImagePaths[playlistName] = playlist.imageUrl!;

    await createScene(this.page.page, {
      name: sceneName,
      playlistId: playlist.id,
      tags: [],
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
    'cross-entity search fixtures are prepared for playlists, scenes, sessions, and sound effects'
  )
  async prepareCrossEntitySearchFixtures(): Promise<void> {
    const swampTag = await createTag(this.page.page, {
      title: 'SwampMood',
      color: '#3a7d44',
    });
    const forestTag = await createTag(this.page.page, {
      title: 'NightForest',
      color: '#225566',
    });
    const campTag = await createTag(this.page.page, {
      title: 'RestCamp',
      color: '#aa6633',
    });

    await createPlaylist(this.page.page, {
      name: 'Misty Marsh',
      description: 'Foggy bog theme',
      tags: [swampTag],
    });
    await createPlaylist(this.page.page, {
      name: 'Royal Fanfare',
      description: 'Throne room brass',
      tags: [],
    });

    const soundPath = path.join(__dirname, '../../fixtures/sounds/a-minor.mp3');
    const [audioTrack] = await fetchAudioTrackData(this.page.page, [soundPath]);

    await createSoundEffect(this.page.page, {
      name: 'Distant Owl',
      url: soundPath,
      duration: audioTrack.length,
      tags: [forestTag.id],
    });
    await createSoundEffect(this.page.page, {
      name: 'Sword Clash',
      url: soundPath,
      duration: audioTrack.length,
      tags: [],
    });

    await createScene(this.page.page, {
      name: 'Campfire Clearing',
      description: 'Quiet evening rest',
      tags: [campTag.id],
    });

    await createSession(this.page.page, {
      name: 'Chapter One',
      description: 'Ambush in the Whispering Woods',
    });
    await createSession(this.page.page, {
      name: 'Chapter Two',
      description: 'Harbor market intrigue',
    });
  }

  @given(
    'a linked session {string} with scene {string}, playlist {string} using image {string}, and sound effect {string} is prepared'
  )
  async prepareLinkedEntitiesForCleanup(
    sessionName: string,
    sceneName: string,
    playlistName: string,
    imageFixture: string,
    sfxName: string
  ): Promise<void> {
    const imagePath = path.join(
      __dirname,
      `../../fixtures/images/${imageFixture}`
    );
    const soundPath = path.join(__dirname, '../../fixtures/sounds/a-minor.mp3');
    const [audioTrack] = await fetchAudioTrackData(this.page.page, [soundPath]);

    const createdTrack = await createTrack(this.page.page, {
      name: audioTrack.title,
      url: soundPath,
      duration: audioTrack.length,
    });

    const playlist = await createPlaylist(this.page.page, {
      name: playlistName,
      imageUrl: imagePath,
      tags: [],
    });
    await addTracksToPlaylists(this.page.page, {
      [playlist.id]: [createdTrack.id],
    });

    const sfx = await createSoundEffect(this.page.page, {
      name: sfxName,
      url: soundPath,
      duration: audioTrack.length,
      tags: [],
    });

    const scene = await createScene(this.page.page, {
      name: sceneName,
      playlistId: playlist.id,
      tags: [],
    });
    await updateScene(this.page.page, {
      id: scene.id,
      ambienceAdded: [sfx.id],
      introTrackIds: [createdTrack.id],
    });

    const session = await createSession(this.page.page, {
      name: sessionName,
    });
    await updateSession(this.page.page, {
      id: session.id,
      scenesAdded: [{ sceneId: scene.id, order: 0 }],
    });
  }

  @then('the tags page should list tags {string}')
  async assertTagsVisible(commaSeparatedTags: string): Promise<void> {
    const expected = commaSeparatedTags.split(',').map((t) => t.trim());
    for (const title of expected) {
      await expect(this.page.getTagPill(title)).toBeVisible({ timeout: 10000 });
    }
  }

  @when('the user searches {string} on the tags page')
  async searchTags(query: string): Promise<void> {
    await this.page.searchInInput(
      EntityParitySelectors.TAGS_SEARCH_INPUT,
      query
    );
  }

  @then('the tag {string} should not be visible on the tags page')
  async assertTagNotVisible(title: string): Promise<void> {
    await expect(this.page.getTagPill(title)).toBeHidden({ timeout: 10000 });
  }

  @when('the user searches {string} on the playlists page')
  async searchPlaylists(query: string): Promise<void> {
    await this.page.searchInInput(
      EntityParitySelectors.PLAYLISTS_SEARCH_INPUT,
      query
    );
  }

  @then('the playlists grid should show {string}')
  async assertPlaylistsGridShows(commaSeparatedNames: string): Promise<void> {
    const expected = commaSeparatedNames
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    await expect
      .poll(async () => await this.page.getPlaylistCardTitles(), {
        timeout: 10000,
      })
      .toEqual(expected);
  }

  @when('the user searches {string} on the sound effects page')
  async searchSoundEffects(query: string): Promise<void> {
    await this.page.searchInInput(
      EntityParitySelectors.SOUND_EFFECTS_SEARCH_INPUT,
      query
    );
  }

  @then('the sound effects grid should show {string}')
  async assertSoundEffectsGridShows(
    commaSeparatedNames: string
  ): Promise<void> {
    const expected = commaSeparatedNames
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    await expect
      .poll(async () => await this.page.getSoundEffectCardTitles(), {
        timeout: 10000,
      })
      .toEqual(expected);
  }

  @when('the user searches {string} on the sessions page')
  async searchSessions(query: string): Promise<void> {
    await this.page.searchInInput(
      EntityParitySelectors.SESSIONS_SEARCH_INPUT,
      query
    );
  }

  @then('the session card {string} should display a generated collage image')
  async assertSessionCardHasCollage(sessionName: string): Promise<void> {
    const img = this.page.getSessionCardImage(sessionName);
    await expect(img).toBeVisible({ timeout: 10000 });
    await expect(img).toHaveAttribute('src', /^data:image\//);
  }

  @when(
    'the user edits sound effect {string} to add new tag {string} and saves'
  )
  async editSoundEffectToAddTag(
    effectName: string,
    tagName: string
  ): Promise<void> {
    await this.page.editSoundEffectAndAddTag(effectName, tagName);
  }

  @then('the sound effect card {string} should display tag {string}')
  async assertSoundEffectCardHasTag(
    effectName: string,
    tagName: string
  ): Promise<void> {
    await expect(
      this.page.getSoundEffectCardTag(effectName, tagName)
    ).toBeVisible({ timeout: 10000 });
  }

  @when('the user deletes sound effect {string} from the sound effects page')
  async deleteSoundEffect(effectName: string): Promise<void> {
    await this.page.deleteSoundEffectFromGrid(effectName);
  }

  @then('the scene console should have no assigned ambience or stingers')
  async assertSceneHasNoSoundEffects(): Promise<void> {
    await expect(this.page.getSceneEmptySections()).toHaveCount(2, {
      timeout: 10000,
    });
  }

  @when('the user opens and deletes playlist {string}')
  async openAndDeletePlaylist(playlistName: string): Promise<void> {
    await this.page.openAndDeletePlaylist(playlistName);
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

  @given(
    'a playlist {string} with image fixture {string} and a scene {string} with image fixture {string} are prepared'
  )
  async preparePlaylistAndSceneWithImages(
    playlistName: string,
    playlistImageFixture: string,
    sceneName: string,
    sceneImageFixture: string
  ): Promise<void> {
    const playlistFixturePath = path.join(
      __dirname,
      `../../fixtures/images/${playlistImageFixture}`
    );
    const sceneFixturePath = path.join(
      __dirname,
      `../../fixtures/images/${sceneImageFixture}`
    );

    const playlist = await createPlaylist(this.page.page, {
      name: playlistName,
      imageUrl: playlistFixturePath,
      tags: [],
    });
    const scene = await createScene(this.page.page, {
      name: sceneName,
      imageUrl: sceneFixturePath,
      tags: [],
    });

    expect(playlist.imageUrl).toBeTruthy();
    expect(scene.imageUrl).toBeTruthy();
    expect(playlist.imageUrl).not.toBe(playlistFixturePath);
    expect(scene.imageUrl).not.toBe(sceneFixturePath);

    this.context.storedImagePaths[playlistName] = playlist.imageUrl!;
    this.context.storedImagePaths[sceneName] = scene.imageUrl!;
  }

  @then('the stored image file for {string} should exist on disk')
  async assertStoredImageExists(entityName: string): Promise<void> {
    const imagePath = this.context.storedImagePaths[entityName];
    expect(imagePath).toBeTruthy();
    await expect
      .poll(() => fs.existsSync(imagePath), { timeout: 10000 })
      .toBe(true);
  }

  @then('the stored image file for {string} should be deleted from disk')
  async assertStoredImageDeleted(entityName: string): Promise<void> {
    const imagePath = this.context.storedImagePaths[entityName];
    expect(imagePath).toBeTruthy();
    await expect
      .poll(() => fs.existsSync(imagePath), { timeout: 10000 })
      .toBe(false);
  }
}
