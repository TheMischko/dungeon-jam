export class PlaylistTracksSelectors {
  static readonly ADD_TRACKS_BUTTON = 'button:has-text("Add tracks from library")';
  static readonly MODAL_OVERLAY = 'div.cdk-overlay-container';

  static readonly MODAL_ROW_WITH_TEXT = (title: string) =>
    `${PlaylistTracksSelectors.MODAL_OVERLAY} mat-row:has-text("${title}")`;

  static readonly MODAL_SAVE_BUTTON = `${PlaylistTracksSelectors.MODAL_OVERLAY} button:has-text("Save")`;

  static readonly MODAL_CANCEL_BUTTON = `${PlaylistTracksSelectors.MODAL_OVERLAY} button:has-text("Cancel")`;

  static readonly MODAL_SELECTED_ITEM_LABELS = `${PlaylistTracksSelectors.MODAL_OVERLAY} .selected-items .item-label`;

  static readonly MODAL_SELECTED_ITEM_CHECKBOX = (title: string) =>
    `${PlaylistTracksSelectors.MODAL_OVERLAY} .selected-items .selected-item:has-text("${title}") mat-checkbox`;

  static readonly DETAIL_TRACK_ROW_WITH_TEXT = (title: string) =>
    `app-playlists-detail-page div.content mat-row:has-text("${title}")`;

  static readonly DETAIL_TRACK_ROW_ACTIONS_BUTTON = (title: string) =>
    `app-playlists-detail-page div.content mat-row:has-text("${title}") .actions-button`;

  static readonly MENU_ITEM_WITH_TEXT = (text: string) =>
    `${PlaylistTracksSelectors.MODAL_OVERLAY} button[mat-menu-item]:has-text("${text}")`;

  static readonly PLAYLIST_HEADER_PLAY_BUTTON =
    'div.header-controls lib-play-pause-button button';

  static readonly CREATE_CHILD_PLAYLIST_BUTTON =
    'app-playlists-detail-page .child-playlists-section button:has-text("Create new playlist")';

  static readonly CHILD_CARD_TITLES =
    'app-playlists-detail-page .child-playlists-section app-playlist-grid-item .properties .title';

  static readonly CHILD_DRAG_ITEM = (title: string) =>
    `app-playlists-detail-page .child-playlists-section app-playlist-grid-item:has-text("${title}")`;

  static readonly CHILD_CARD_WITH_TEXT = (title: string) =>
    `app-playlists-detail-page .child-playlists-section app-playlist-grid-item:has-text("${title}") .grid-item`;

  static readonly CHILD_CARD_PLAY_BUTTON = (title: string) =>
    `app-playlists-detail-page .child-playlists-section app-playlist-grid-item:has-text("${title}") .hover-overlay svg`;
}
