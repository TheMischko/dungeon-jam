export class PlaylistLandingSelectors {
  static readonly ROOT = 'app-playlists-landing-page';
  static readonly CARD = `${PlaylistLandingSelectors.ROOT} app-playlist-grid-item .grid-item`;
  static readonly CARD_TITLE = `.properties .title`;

  static readonly CARD_WITH_TEXT = (title: string) =>
    `${PlaylistLandingSelectors.ROOT} app-playlist-grid-item:has-text("${title}") .grid-item`;

  static readonly CARD_PLAY_BUTTON = (title: string) =>
    `${PlaylistLandingSelectors.ROOT} app-playlist-grid-item:has-text("${title}") .hover-overlay svg`;

  static readonly SEARCH_INPUT =
    `${PlaylistLandingSelectors.ROOT} lib-search-bar input`;
  static readonly CARD_TITLES =
    `${PlaylistLandingSelectors.ROOT} app-playlist-grid-item ${PlaylistLandingSelectors.CARD_TITLE}`;
  static readonly DETAIL_DELETE_BUTTON = 'button:has-text("Delete playlist")';
}
