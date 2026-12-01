import { Locator } from 'playwright';
import { TestContext } from '../../context/context';
import { BaseMainPage } from '../_base/base-main.page';
import { EntityParitySelectors } from '../../selectors/main/entity-parity.selectors';
import { PlaylistLandingSelectors } from '../../selectors/main/playlist-landing.selectors';
import { ScenesSessionsSelectors } from '../../selectors/main/scenes-sessions.selectors';

export class EntityParityPage extends BaseMainPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  async searchInInput(selector: string, query: string): Promise<void> {
    const input = this.page.locator(selector).first();
    await input.waitFor({ state: 'visible' });
    await input.fill(query);
  }

  getTagPill(title: string): Locator {
    return this.page
      .locator(EntityParitySelectors.TAG_PILL_BY_TITLE(title))
      .first();
  }

  async getPlaylistCardTitles(): Promise<string[]> {
    const titles = await this.page
      .locator(EntityParitySelectors.PLAYLIST_CARD_TITLES)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  async getSoundEffectCardTitles(): Promise<string[]> {
    const titles = await this.page
      .locator(EntityParitySelectors.SOUND_EFFECT_CARD_TITLES)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  getSessionCardImage(sessionTitle: string): Locator {
    return this.page
      .locator(EntityParitySelectors.SESSION_CARD_IMAGE(sessionTitle))
      .first();
  }

  async editSoundEffectAndAddTag(
    effectName: string,
    tagName: string
  ): Promise<void> {
    const menuBtn = this.page
      .locator(EntityParitySelectors.SOUND_EFFECT_CARD_MENU_BUTTON(effectName))
      .first();
    await menuBtn.waitFor({ state: 'visible' });
    await menuBtn.click();

    const editItem = this.page
      .locator(EntityParitySelectors.MENU_EDIT_ITEM)
      .first();
    await editItem.waitFor({ state: 'visible' });
    await editItem.click();

    const modal = this.page.locator(
      EntityParitySelectors.SOUND_EFFECT_EDIT_MODAL
    );
    await modal.waitFor({ state: 'visible' });

    const tagInput = this.page.locator(
      EntityParitySelectors.SOUND_EFFECT_EDIT_TAG_INPUT
    );
    await tagInput.waitFor({ state: 'visible' });
    await tagInput.click();
    await tagInput.pressSequentially(tagName);
    await tagInput.press('Enter');

    await this.page
      .locator(EntityParitySelectors.SOUND_EFFECT_EDIT_TAG_PILL(tagName))
      .first()
      .waitFor({ state: 'visible' });

    await this.page
      .locator(EntityParitySelectors.SOUND_EFFECT_EDIT_SAVE_BUTTON)
      .click();
    await modal.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  }

  getSoundEffectCardTag(effectName: string, tagName: string): Locator {
    return this.page
      .locator(EntityParitySelectors.SOUND_EFFECT_CARD_TAG(effectName, tagName))
      .first();
  }

  async deleteSoundEffectFromGrid(effectName: string): Promise<void> {
    const menuBtn = this.page
      .locator(EntityParitySelectors.SOUND_EFFECT_CARD_MENU_BUTTON(effectName))
      .first();
    await menuBtn.waitFor({ state: 'visible' });
    await menuBtn.click();

    const deleteItem = this.page
      .locator(EntityParitySelectors.MENU_DELETE_ITEM)
      .first();
    await deleteItem.waitFor({ state: 'visible' });
    await deleteItem.click();

    await this.confirmDialog();
  }

  async openAndDeletePlaylist(playlistName: string): Promise<void> {
    const card = this.page
      .locator(PlaylistLandingSelectors.CARD_WITH_TEXT(playlistName))
      .first();
    await card.waitFor({ state: 'visible' });
    await card.click();

    const deleteBtn = this.page
      .locator(EntityParitySelectors.PLAYLIST_DETAIL_DELETE_BUTTON)
      .first();
    await deleteBtn.waitFor({ state: 'visible' });
    await deleteBtn.click();

    await this.confirmDialog();
  }

  async deleteCurrentScene(): Promise<void> {
    const deleteBtn = this.page
      .locator(EntityParitySelectors.SCENE_DELETE_BUTTON)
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
      EntityParitySelectors.SESSION_DETAIL_SCENE_CONSOLES
    );
  }

  getSceneEmptySections(): Locator {
    return this.page.locator(EntityParitySelectors.SCENE_AMBIENCE_EMPTY);
  }

  private async confirmDialog(): Promise<void> {
    const confirmBtn = this.page
      .locator(EntityParitySelectors.CONFIRMATION_CONFIRM_BUTTON)
      .first();
    await confirmBtn.waitFor({ state: 'visible' });
    await confirmBtn.click();
    await confirmBtn
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
  }
}
