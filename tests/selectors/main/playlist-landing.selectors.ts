export class PlaylistLandingSelectors {
  static readonly ROOT = 'app-playlists-landing-page';
  static readonly CARD = `${PlaylistLandingSelectors.ROOT} app-playlist-grid-item .grid-item`;
  static readonly CARD_TITLE = `.properties .title`;

  static readonly CARD_WITH_TEXT = (title: string) =>
    `${PlaylistLandingSelectors.ROOT} app-playlist-grid-item:has-text("${title}") .grid-item`;

  static readonly CARD_PLAY_BUTTON = (title: string) =>
    `${PlaylistLandingSelectors.ROOT} app-playlist-grid-item:has-text("${title}") .hover-overlay svg`;
}
