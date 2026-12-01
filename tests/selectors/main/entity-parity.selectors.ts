export class EntityParitySelectors {
  static readonly TAGS_SEARCH_INPUT = 'app-tags-page lib-search-bar input';
  static readonly TAG_PILL_BY_TITLE = (title: string) =>
    `app-tags-page lib-tag-pill:has-text("${title}")`;

  static readonly PLAYLISTS_SEARCH_INPUT =
    'app-playlists-landing-page lib-search-bar input';
  static readonly PLAYLIST_CARD_TITLES =
    'app-playlists-landing-page app-playlist-grid-item .properties .title';
  static readonly PLAYLIST_DETAIL_DELETE_BUTTON =
    'button:has-text("Delete playlist")';

  static readonly SOUND_EFFECTS_SEARCH_INPUT =
    'app-sound-effects-library lib-search-bar input';
  static readonly SOUND_EFFECT_CARD_TITLES =
    'app-sound-effects-library app-sound-effect-card .item-name';
  static readonly SOUND_EFFECT_CARD_MENU_BUTTON = (name: string) =>
    `app-sound-effects-library app-sound-effect-card:has-text("${name}") .actions lib-icon-button button`;
  static readonly SOUND_EFFECT_CARD_TAG = (name: string, tag: string) =>
    `app-sound-effects-library app-sound-effect-card:has-text("${name}") lib-tag-pill:has-text("${tag}")`;
  static readonly MENU_EDIT_ITEM =
    'div.cdk-overlay-container button[mat-menu-item]:has-text("Edit")';
  static readonly MENU_DELETE_ITEM =
    'div.cdk-overlay-container button[mat-menu-item]:has-text("Delete")';
  static readonly SOUND_EFFECT_EDIT_MODAL = 'app-sound-effect-edit-modal';
  static readonly SOUND_EFFECT_EDIT_TAG_INPUT =
    'app-sound-effect-edit-modal input.tag-input';
  static readonly SOUND_EFFECT_EDIT_TAG_PILL = (tag: string) =>
    `app-sound-effect-edit-modal lib-tag-pill:has-text("${tag}")`;
  static readonly SOUND_EFFECT_EDIT_SAVE_BUTTON =
    'app-sound-effect-edit-modal .footer button:has-text("Save")';

  static readonly SESSIONS_SEARCH_INPUT =
    'app-sessions-landing lib-search-bar input';
  static readonly SESSION_CARD_IMAGE = (title: string) =>
    `app-sessions-grid .sessions-grid app-grid-item:has-text("${title}") .image-wrapper img`;
  static readonly SESSION_DETAIL_SCENE_CONSOLES =
    'app-session-detail app-scene-console';

  static readonly SCENE_DELETE_BUTTON =
    'app-scene-console button:has-text("Delete scene")';
  static readonly SCENE_AMBIENCE_EMPTY =
    'app-scene-console app-add-sound-effects-section';

  static readonly CONFIRMATION_CONFIRM_BUTTON =
    'app-confirmation-dialog .footer button';
}
