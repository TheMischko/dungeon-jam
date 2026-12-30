export class TagsSelectors {
  static readonly SEARCH_INPUT = 'app-tags-page lib-search-bar input';
  static readonly TAG_PILL_BY_TITLE = (title: string) =>
    `app-tags-page lib-tag-pill:has-text("${title}")`;
}
