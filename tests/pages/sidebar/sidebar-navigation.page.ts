import { SidebarSelectors } from '../../selectors/sidebar/sidebar.selectors';
import { BaseSidebarPage } from '../_base/base-sidebar.page';
import { TestContext } from '../../context/context';

export class SidebarNavigationPage extends BaseSidebarPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  async clickOnItem(itemText: string): Promise<void> {
    if (itemText === 'Sessions') {
      const childItem = this.page
        .locator('app-sidebar-item .child-item', { hasText: 'Sessions' })
        .first();
      if (!(await childItem.isVisible())) {
        const scenesToggle = this.page
          .locator('app-sidebar-item', { hasText: 'Scenes' })
          .locator('.toggle-button')
          .first();
        await scenesToggle.click();
      }
      await childItem.waitFor({ state: 'visible' });
      await childItem.click();
      return;
    }
    const items = this.page.locator(SidebarSelectors.SIDEBAR_ITEM);
    const item = items.getByText(itemText, { exact: false });
    await item.click({
      position: {
        x: 15,
        y: 15,
      },
    });
  }
}
