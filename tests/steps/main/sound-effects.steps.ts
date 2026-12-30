import { binding, given, then, when } from 'cucumber-tsflow';
import { expect } from 'playwright/test';
import path from 'node:path';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { SoundEffectsPage } from '../../pages/main/sound-effects.page';
import { createTag } from '../../apis/tags.api';
import { fetchAudioTrackData } from '../../apis/audio-files.api';
import { createSoundEffect } from '../../apis/sound-effects.api';
import { createScene, updateScene } from '../../apis/scenes.api';

@binding([TestContext])
export class SoundEffectsSteps extends BaseSteps {
  private soundEffectsPage: SoundEffectsPage;

  constructor(protected context: TestContext) {
    super(context);
    this.soundEffectsPage = new SoundEffectsPage(context);
  }

  @when('the user clicks play on sound effect card {string}')
  async playSoundEffectFromCard(effectName: string): Promise<void> {
    await this.soundEffectsPage.clickCardPlay(effectName);
    await this.context.windows.mainWindow.waitForTimeout(300);
  }

  @then('the sound effect pill {string} should appear in bottom player')
  async assertSoundEffectPillVisible(effectName: string): Promise<void> {
    const pill = this.soundEffectsPage.getPillLocator(effectName);
    await expect(pill).toBeVisible({ timeout: 5000 });
  }

  @then('the sound effect pill {string} should not be visible in bottom player')
  async assertSoundEffectPillNotVisible(effectName: string): Promise<void> {
    const pill = this.soundEffectsPage.getPillLocator(effectName);
    await expect(pill).not.toBeVisible({ timeout: 5000 });
  }

  @when('the user stops sound effect {string} via pill button')
  @when('the user stops sound effect {string} via pill')
  async stopSoundEffectFromPill(effectName: string): Promise<void> {
    await this.soundEffectsPage.clickPillStop(effectName);
    await this.context.windows.mainWindow.waitForTimeout(300);
  }

  @given(
    'a sound effect {string} with tag {string} and a sound effect {string} are prepared'
  )
  async prepareSoundEffectsWithAndWithoutTag(
    taggedSfxName: string,
    tagTitle: string,
    untaggedSfxName: string
  ): Promise<void> {
    const tag = await createTag(this.soundEffectsPage.page, {
      title: tagTitle,
      color: '#225566',
    });
    const soundPath = path.join(__dirname, '../../fixtures/sounds/a-minor.mp3');
    const [audioTrack] = await fetchAudioTrackData(
      this.soundEffectsPage.page,
      [soundPath]
    );

    await createSoundEffect(this.soundEffectsPage.page, {
      name: taggedSfxName,
      url: soundPath,
      duration: audioTrack.length,
      tags: [tag.id],
    });
    await createSoundEffect(this.soundEffectsPage.page, {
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
    const [audioTrack] = await fetchAudioTrackData(
      this.soundEffectsPage.page,
      [soundPath]
    );
    const sfx = await createSoundEffect(this.soundEffectsPage.page, {
      name: sfxName,
      url: soundPath,
      duration: audioTrack.length,
      tags: [],
    });
    const scene = await createScene(this.soundEffectsPage.page, {
      name: sceneName,
      tags: [],
    });
    await updateScene(this.soundEffectsPage.page, {
      id: scene.id,
      ambienceAdded: [sfx.id],
    });
  }

  @when(
    'the user edits sound effect {string} to add new tag {string} and saves'
  )
  async editSoundEffectToAddTag(
    effectName: string,
    tagName: string
  ): Promise<void> {
    await this.soundEffectsPage.editAndAddTag(effectName, tagName);
  }

  @then('the sound effect card {string} should display tag {string}')
  async assertSoundEffectCardHasTag(
    effectName: string,
    tagName: string
  ): Promise<void> {
    await expect(
      this.soundEffectsPage.getCardTag(effectName, tagName)
    ).toBeVisible({ timeout: 10000 });
  }

  @when('the user searches {string} on the sound effects page')
  async searchSoundEffects(query: string): Promise<void> {
    await this.soundEffectsPage.search(query);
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
      .poll(async () => await this.soundEffectsPage.getCardTitles(), {
        timeout: 10000,
      })
      .toEqual(expected);
  }

  @when('the user deletes sound effect {string} from the sound effects page')
  async deleteSoundEffect(effectName: string): Promise<void> {
    await this.soundEffectsPage.deleteFromGrid(effectName);
  }
}
