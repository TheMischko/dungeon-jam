import { BaseMainPage } from '../_base/base-main.page';
import { TestContext } from '../../context/context';
import { Locator } from 'playwright';
import { PlayerSelectors } from '../../selectors/main/player.selectors';

export class PlayerPage extends BaseMainPage {
  constructor(protected context: TestContext) {
    super(context);
  }

  getActiveTrackNameLocator(): Locator {
    return this.page.locator(PlayerSelectors.ACTIVE_TRACK_NAME).first();
  }

  getPlayPauseButtonLocator(): Locator {
    return this.page.locator(PlayerSelectors.PLAY_PAUSE_BUTTON).first();
  }

  getTrackPositionLocator(): Locator {
    return this.page.locator(PlayerSelectors.TRACK_POSITION).first();
  }

  async clickPlayPause(force = false): Promise<void> {
    const btn = this.getPlayPauseButtonLocator();
    await btn.waitFor({ state: 'visible' });
    await btn.click({ force });
  }

  async pressAndHoldPlayPause(
    holdMs: number,
    button: 'left' | 'right' | 'middle' = 'left'
  ): Promise<void> {
    const btn = this.getPlayPauseButtonLocator();
    await btn.waitFor({ state: 'visible' });
    const box = await btn.boundingBox();
    if (!box) {
      throw new Error('Play/Pause button bounding box not found');
    }
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await this.page.mouse.move(x, y);
    await this.page.mouse.down({ button });
    await this.page.waitForTimeout(holdMs);
  }

  async releaseMouse(
    button: 'left' | 'right' | 'middle' = 'left'
  ): Promise<void> {
    await this.page.mouse.up({ button });
  }

  async moveMouseAwayFromPlayPause(): Promise<void> {
    const btn = this.getPlayPauseButtonLocator();
    const box = await btn.boundingBox();
    if (!box) {
      return;
    }
    await this.page.mouse.move(box.x + box.width + 60, box.y);
  }

  async moveMouseBackToPlayPause(): Promise<void> {
    const btn = this.getPlayPauseButtonLocator();
    const box = await btn.boundingBox();
    if (!box) {
      return;
    }
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  }

  async blurPlayPause(): Promise<void> {
    const btn = this.getPlayPauseButtonLocator();
    await btn.evaluate((el) => (el as HTMLElement).blur());
    await this.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  }

  async focusPlayPause(): Promise<void> {
    const btn = this.getPlayPauseButtonLocator();
    await btn.waitFor({ state: 'visible' });
    await btn.focus();
  }

  async holdSpaceKey(holdMs: number): Promise<void> {
    await this.focusPlayPause();
    await this.page.keyboard.down('Space');
    await this.page.waitForTimeout(holdMs);
  }

  async holdGlobalSpaceKey(holdMs: number): Promise<void> {
    await this.page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await this.page.keyboard.down('Space');
    await this.page.waitForTimeout(holdMs);
  }

  async releaseSpaceKey(): Promise<void> {
    await this.page.keyboard.up('Space');
  }

  async setRepeatMode(mode: 'none' | 'all' | 'single'): Promise<void> {
    const stateEl = this.page.locator(PlayerSelectors.REPEAT_STATE).first();
    const btn = this.page.locator(PlayerSelectors.REPEAT_BUTTON).first();
    await btn.waitFor({ state: 'visible' });
    for (let i = 0; i < 3; i++) {
      const cls = (await stateEl.getAttribute('class')) ?? '';
      if (cls.split(/\s+/).includes(mode)) {
        return;
      }
      await btn.click();
      await this.page.waitForFunction(
        ({ selector, prevClass }) => {
          const el = document.querySelector(selector);
          return el && el.getAttribute('class') !== prevClass;
        },
        { selector: PlayerSelectors.REPEAT_STATE, prevClass: cls },
        { timeout: 2000 }
      );
    }
    throw new Error(`Could not switch repeat mode to ${mode}`);
  }

  async clickNext(): Promise<void> {
    const btn = this.page.locator(PlayerSelectors.NEXT_BUTTON).first();
    await btn.waitFor({ state: 'visible' });
    await btn.click();
  }

  async clickPrev(): Promise<void> {
    const btn = this.page.locator(PlayerSelectors.PREV_BUTTON).first();
    await btn.waitFor({ state: 'visible' });
    await btn.click();
  }

  async setVolume(value: number): Promise<void> {
    const input = this.page.locator(PlayerSelectors.VOLUME_SLIDER_INPUT).first();
    await input.waitFor({ state: 'attached' });
    await input.evaluate((el: HTMLInputElement, val: number) => {
      el.value = val.toString();
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  }

  getVolumeIconLocator(): Locator {
    return this.page.locator(PlayerSelectors.VOLUME_ICON).first();
  }
}
