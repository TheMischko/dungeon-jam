import { Tag, TagData } from '@shared/models/tag.model';
import { Page } from 'playwright';

export async function createTag(page: Page, tag: Tag): Promise<TagData> {
  return await page.evaluate(async (tagData) => {
    return await (window as any).TAG_API.insertTag(tagData);
  }, tag);
}
