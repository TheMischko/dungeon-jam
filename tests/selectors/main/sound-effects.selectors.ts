export class SoundEffectsSelectors {
  static readonly CARD_WITH_NAME = (name: string) =>
    `app-sound-effect-card:has-text("${name}")`;
  static readonly CARD_PLAY_BUTTON = (name: string) =>
    `app-sound-effect-card:has-text("${name}") lib-play-pause-button button`;
  static readonly BAR_PILL_WITH_NAME = (name: string) =>
    `app-sound-effect-bar-pill:has-text("${name}")`;
  static readonly BAR_PILL_STOP_BUTTON = (name: string) =>
    `app-sound-effect-bar-pill:has-text("${name}") app-sound-effect-pill-icon-button button`;
  static readonly CONTROL_PILL_STOP_ALL_BUTTON =
    'app-sound-effect-control-pill app-sound-effect-pill-icon-button button';

  static readonly SEARCH_INPUT =
    'app-sound-effects-library lib-search-bar input';
  static readonly CARD_TITLES =
    'app-sound-effects-library app-sound-effect-card .item-name';
  static readonly CARD_MENU_BUTTON = (name: string) =>
    `app-sound-effects-library app-sound-effect-card:has-text("${name}") .actions lib-icon-button button`;
  static readonly CARD_TAG = (name: string, tag: string) =>
    `app-sound-effects-library app-sound-effect-card:has-text("${name}") lib-tag-pill:has-text("${tag}")`;
  static readonly EDIT_MODAL = 'app-sound-effect-edit-modal';
  static readonly EDIT_TAG_INPUT =
    'app-sound-effect-edit-modal input.tag-input';
  static readonly EDIT_TAG_PILL = (tag: string) =>
    `app-sound-effect-edit-modal lib-tag-pill:has-text("${tag}")`;
  static readonly EDIT_SAVE_BUTTON =
    'app-sound-effect-edit-modal .footer button:has-text("Save")';
}
