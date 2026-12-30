import { BaseSidebarPage } from '../_base/base-sidebar.page';
import { TestContext } from '../../context/context';
import { StreamSettingsSelectors } from '../../selectors/sidebar/stream-settings.selectors';

export class StreamSettingsPage extends BaseSidebarPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  get trigger() {
    return this.page.locator(StreamSettingsSelectors.TRIGGER);
  }

  get streamDescription() {
    return this.page.locator(StreamSettingsSelectors.STREAM_DESCRIPTION);
  }

  async openDestinationMenu(): Promise<void> {
    await this.trigger.waitFor({ state: 'visible', timeout: 10000 });
    await this.trigger.click();
    await this.page
      .locator(StreamSettingsSelectors.MENU_OVERLAY)
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async selectChannel(guildName: string, channelName: string): Promise<void> {
    const label = `${guildName} - ${channelName}`;
    await this.openDestinationMenu();
    const item = this.page
      .locator(StreamSettingsSelectors.MENU_OVERLAY)
      .getByText(label, { exact: false })
      .first();
    await item.waitFor({ state: 'visible', timeout: 10000 });
    await item.click();
  }
}
