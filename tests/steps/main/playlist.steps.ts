import { binding, given, then, when } from 'cucumber-tsflow';
import path from 'node:path';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { PlaylistLandingPage } from '../../pages/main/playlist-landing.page';
import { expect } from 'playwright/test';
import { createTag } from '../../apis/tags.api';
import { createPlaylist } from '../../apis/playlists.api';
import { createScene } from '../../apis/scenes.api';

@binding([TestContext])
export class PlaylistSteps extends BaseSteps {
  private page: PlaylistLandingPage;
  constructor(protected context: TestContext) {
    super(context);
    this.page = new PlaylistLandingPage(context);
  }

  @then('there should be playlist with name {string}')
  async playlistIsOnLandingPage(playlistName: string): Promise<void> {
    const playlistCard = this.page.getPlaylistCard(playlistName);
    await expect(playlistCard).toBeVisible();
  }

  @given(
    'a playlist {string} with description {string} and tag {string} is prepared'
  )
  async preparePlaylistWithDescriptionAndTag(
    playlistName: string,
    description: string,
    tagTitle: string
  ): Promise<void> {
    const tag = await createTag(this.page.page, {
      title: tagTitle,
      color: '#3a7d44',
    });
    await createPlaylist(this.page.page, {
      name: playlistName,
      description,
      tags: [tag],
    });
  }

  @given(
    'a playlist {string} with image fixture {string} assigned to scene {string} is prepared'
  )
  async preparePlaylistWithImageAssignedToScene(
    playlistName: string,
    imageFixture: string,
    sceneName: string
  ): Promise<void> {
    const fixturePath = path.join(
      __dirname,
      `../../fixtures/images/${imageFixture}`
    );
    const playlist = await createPlaylist(this.page.page, {
      name: playlistName,
      imageUrl: fixturePath,
      tags: [],
    });
    expect(playlist.imageUrl).toBeTruthy();
    expect(playlist.imageUrl).not.toBe(fixturePath);
    this.context.storedImagePaths[playlistName] = playlist.imageUrl!;

    await createScene(this.page.page, {
      name: sceneName,
      playlistId: playlist.id,
      tags: [],
    });
  }

  @when('the user searches {string} on the playlists page')
  async searchPlaylists(query: string): Promise<void> {
    await this.page.search(query);
  }

  @then('the playlists grid should show {string}')
  async assertPlaylistsGridShows(commaSeparatedNames: string): Promise<void> {
    const expected = commaSeparatedNames
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    await expect
      .poll(async () => await this.page.getPlaylistCardTitles(), {
        timeout: 10000,
      })
      .toEqual(expected);
  }

  @when('the user opens and deletes playlist {string}')
  async openAndDeletePlaylist(playlistName: string): Promise<void> {
    await this.page.openAndDeletePlaylist(playlistName);
  }
}
