import { binding, given, then, when } from 'cucumber-tsflow';
import { expect } from 'playwright/test';
import path from 'node:path';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { TagsPage } from '../../pages/main/tags.page';
import { createTag } from '../../apis/tags.api';
import { createScene } from '../../apis/scenes.api';
import { createSoundEffect } from '../../apis/sound-effects.api';
import { fetchAudioTrackData } from '../../apis/audio-files.api';

@binding([TestContext])
export class TagsSteps extends BaseSteps {
  private page: TagsPage;

  constructor(protected context: TestContext) {
    super(context);
    this.page = new TagsPage(context);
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

  @then('the tags page should list tags {string}')
  async assertTagsVisible(commaSeparatedTags: string): Promise<void> {
    const expected = commaSeparatedTags.split(',').map((t) => t.trim());
    for (const title of expected) {
      await expect(this.page.getTagPill(title)).toBeVisible({ timeout: 10000 });
    }
  }

  @when('the user searches {string} on the tags page')
  async searchTags(query: string): Promise<void> {
    await this.page.search(query);
  }

  @then('the tag {string} should not be visible on the tags page')
  async assertTagNotVisible(title: string): Promise<void> {
    await expect(this.page.getTagPill(title)).toBeHidden({ timeout: 10000 });
  }
}
