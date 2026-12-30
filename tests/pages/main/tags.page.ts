import { Locator } from 'playwright';
import { TestContext } from '../../context/context';
import { BaseMainPage } from '../_base/base-main.page';
import { TagsSelectors } from '../../selectors/main/tags.selectors';

export class TagsPage extends BaseMainPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  async search(query: string): Promise<void> {
    await this.searchInInput(TagsSelectors.SEARCH_INPUT, query);
  }

  getTagPill(title: string): Locator {
    return this.page.locator(TagsSelectors.TAG_PILL_BY_TITLE(title)).first();
  }
}
