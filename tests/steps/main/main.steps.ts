import { binding, then, when } from 'cucumber-tsflow';
import * as fs from 'node:fs';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { BaseMainPage } from '../../pages/_base/base-main.page';
import { expect } from 'playwright/test';

@binding([TestContext])
export class MainSteps extends BaseSteps {
  protected page: BaseMainPage;

  constructor(protected context: TestContext) {
    super(context);
    this.page = new BaseMainPage(context);
  }

  @when('the user clicks the back link {string}')
  async clickBackLink(linkText: string): Promise<void> {
    const link = this.page.page
      .locator('.header-back-link a', { hasText: linkText })
      .first();
    await expect(link).toBeVisible();
    await link.click();
  }

  @then('the page title should be {string}')
  async titleMatches(value: string) {
    await expect(this.page.pageTitle).toHaveText(value, {
      ignoreCase: true,
    });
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
