import { BaseMainPage } from '../_base/base-main.page';
import { TestContext } from '../../context/context';
import { MainSelectors } from '../../selectors/main/main.selectors';
import { SoundEffectsSelectors } from '../../selectors/main/sound-effects.selectors';
import { Locator } from 'playwright';

export class SoundEffectsPage extends BaseMainPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  async clickCardPlay(effectName: string): Promise<void> {
    const card = this.page.locator(SoundEffectsSelectors.CARD_WITH_NAME(effectName)).first();
    await card.waitFor({ state: 'visible' });
    const btn = card.locator('lib-play-pause-button button').first();
    await btn.waitFor({ state: 'visible' });
    await btn.click();
  }

  getPillLocator(effectName: string): Locator {
    return this.page
      .locator(SoundEffectsSelectors.BAR_PILL_WITH_NAME(effectName))
      .first();
  }

  async clickPillStop(effectName: string): Promise<void> {
    const pill = this.getPillLocator(effectName);
    await pill.waitFor({ state: 'visible' });
    const stopBtn = pill.locator('app-sound-effect-pill-icon-button button').first();
    await stopBtn.waitFor({ state: 'visible' });
    await stopBtn.click();
  }

  async search(query: string): Promise<void> {
    await this.searchInInput(SoundEffectsSelectors.SEARCH_INPUT, query);
  }

  async getCardTitles(): Promise<string[]> {
    const titles = await this.page
      .locator(SoundEffectsSelectors.CARD_TITLES)
      .allInnerTexts();
    return titles.map((t) => t.trim());
  }

  getCardTag(effectName: string, tagName: string): Locator {
    return this.page
      .locator(SoundEffectsSelectors.CARD_TAG(effectName, tagName))
      .first();
  }

  async editAndAddTag(effectName: string, tagName: string): Promise<void> {
    const menuBtn = this.page
      .locator(SoundEffectsSelectors.CARD_MENU_BUTTON(effectName))
      .first();
    await menuBtn.waitFor({ state: 'visible' });
    await menuBtn.click();

    const editItem = this.page.locator(MainSelectors.MENU_EDIT_ITEM).first();
    await editItem.waitFor({ state: 'visible' });
    await editItem.click();

    const modal = this.page.locator(SoundEffectsSelectors.EDIT_MODAL);
    await modal.waitFor({ state: 'visible' });

    const tagInput = this.page.locator(SoundEffectsSelectors.EDIT_TAG_INPUT);
    await tagInput.waitFor({ state: 'visible' });
    await tagInput.click();
    await tagInput.pressSequentially(tagName);
    await tagInput.press('Enter');

    await this.page
      .locator(SoundEffectsSelectors.EDIT_TAG_PILL(tagName))
      .first()
      .waitFor({ state: 'visible' });

    await this.page.locator(SoundEffectsSelectors.EDIT_SAVE_BUTTON).click();
    await modal.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  }

  async deleteFromGrid(effectName: string): Promise<void> {
    const menuBtn = this.page
      .locator(SoundEffectsSelectors.CARD_MENU_BUTTON(effectName))
      .first();
    await menuBtn.waitFor({ state: 'visible' });
    await menuBtn.click();

    const deleteItem = this.page
      .locator(MainSelectors.MENU_DELETE_ITEM)
      .first();
    await deleteItem.waitFor({ state: 'visible' });
    await deleteItem.click();

    await this.confirmDialog();
  }
}
