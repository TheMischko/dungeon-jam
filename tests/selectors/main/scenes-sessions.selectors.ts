export class ScenesSessionsSelectors {
  static readonly CREATE_SCENE_BUTTON = 'button:has-text("Create new scene")';
  static readonly EDIT_SCENE_MODAL = 'app-edit-scene-modal';
  static readonly SCENE_NAME_LABEL = 'Scene name';
  static readonly PLAYLIST_SELECT_LABEL = 'Pick playlist (optional)';
  static readonly AUTOCOMPLETE_OPTION = (name: string) =>
    `div.cdk-overlay-container mat-option:has-text("${name}")`;
  static readonly EDIT_SCENE_SAVE_BUTTON =
    'app-edit-scene-modal .footer button:has-text("Save")';

  static readonly SCENE_GRID_TITLES =
    'app-scenes-grid .scenes-grid app-grid-item .properties .title';
  static readonly SCENE_DRAG_ITEM = (title: string) =>
    `app-scenes-grid .scenes-grid app-grid-item:has-text("${title}")`;
  static readonly SCENE_CARD_IMAGE = (title: string) =>
    `app-scenes-grid .scenes-grid app-grid-item:has-text("${title}") .image-wrapper img`;
  static readonly SCENE_CARD_TAG = (title: string, tag: string) =>
    `app-scenes-grid .scenes-grid app-grid-item:has-text("${title}") .properties .tags .tag:has-text("${tag}")`;
  static readonly EDIT_SCENE_TAG_INPUT = 'app-edit-scene-modal input.tag-input';

  static readonly SCENE_CONSOLE_IMAGE = 'app-scene-console img.scene-image';
  static readonly SCENE_CONSOLE_PLAYLIST_TITLE =
    'app-scene-console .playlist-title';
  static readonly SCENE_CONSOLE_EDIT_PLAYLIST_BUTTON =
    'app-scene-console .edit-playlist-button';
  static readonly SCENE_CONSOLE_ASSIGN_PLAYLIST_BUTTON =
    'app-scene-console button.assign-playlist-button:has-text("Select playlist")';
  static readonly SCENE_CONSOLE_TRACK_ROW = (title: string) =>
    `app-scene-console mat-row:has-text("${title}")`;

  static readonly SCENE_CONSOLE_TRACK_TITLES =
    'app-scene-console app-songs-table mat-row .mat-column-name';
  static readonly SCENE_CONSOLE_MUSIC_MODE_BUTTON = (mode: string) =>
    `app-scene-console .switcher button:has-text("${mode}")`;
  static readonly SCENE_CONSOLE_INTRO_TRACKS_BUTTON =
    'app-scene-console #intro-songs-button button';
  static readonly SCENE_CONSOLE_PLAY_BUTTON =
    'app-scene-console lib-play-pause-button button';

  static readonly SESSION_EDIT_SCENES_BUTTON = 'button:has-text("Edit scenes")';
  static readonly SESSION_SCENE_ASSIGNMENT_MODAL =
    'app-session-scene-assignment-modal';
  static readonly SESSION_SCENE_CHECKBOX = (sceneTitle: string) =>
    `app-session-scene-assignment-modal app-grid-item:has-text("${sceneTitle}") mat-checkbox`;
  static readonly SESSION_SCENE_SAVE =
    'app-session-scene-assignment-modal .footer button:has-text("Save")';

  static readonly PLAYLIST_SELECTION_MODAL = 'app-playlist-selection-modal';
  static readonly PLAYLIST_SELECTION_CARD = (title: string) =>
    `app-playlist-selection-modal app-playlist-grid-item:has-text("${title}") .grid-item`;
  static readonly PLAYLIST_SELECTION_SAVE =
    'app-playlist-selection-modal .footer button:has-text("Save")';
  static readonly PLAYLIST_SELECTION_CANCEL =
    'app-playlist-selection-modal .footer button:has-text("Cancel")';

  static readonly SESSION_GRID_TITLES =
    'app-sessions-grid .sessions-grid app-grid-item .properties .title';
  static readonly SESSION_DRAG_ITEM = (title: string) =>
    `app-sessions-grid .sessions-grid app-grid-item:has-text("${title}")`;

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
}
