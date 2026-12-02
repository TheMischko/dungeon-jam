import { BasePage } from './base.page';
import { TestContext } from '../../context/context';
import { Locator, Page } from 'playwright';
import { MainSelectors } from '../../selectors/main/main.selectors';

export class BaseMainPage extends BasePage {
  get page(): Page {
    return this.context.windows.mainWindow;
  }
  constructor(protected context: TestContext) {
    super(context);
  }

  get pageTitle(): Locator {
    return this.page.locator(MainSelectors.PAGE_TITLE).first();
  }

  async searchInInput(selector: string, query: string): Promise<void> {
    const input = this.page.locator(selector).first();
    await input.waitFor({ state: 'visible' });
    await input.fill(query);
  }

  async confirmDialog(): Promise<void> {
    const confirmBtn = this.page
      .locator(MainSelectors.CONFIRMATION_CONFIRM_BUTTON)
      .first();
    await confirmBtn.waitFor({ state: 'visible' });
    await confirmBtn.click();
    await confirmBtn
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
  }
}
