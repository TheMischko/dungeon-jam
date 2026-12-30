import fs from 'node:fs';
import path from 'node:path';
import { after, binding, given, then, when } from 'cucumber-tsflow';
import { expect } from 'playwright/test';
import { TestContext } from '../../context/context';
import { BaseSteps } from '../base.steps';
import { StreamSettingsPage } from '../../pages/sidebar/stream-settings.page';
import { MockDiscordTestServer } from '../../utils/mock-discord-server';

const dbPath = path.join(__dirname, '../../../build/src/db_test.json');

@binding([TestContext])
export class DiscordMockSteps extends BaseSteps {
  private readonly streamSettingsPage: StreamSettingsPage;
  private readonly mockDiscord = MockDiscordTestServer.getInstance();

  constructor(protected context: TestContext) {
    super(context);
    this.streamSettingsPage = new StreamSettingsPage(this.context);
  }

  @given('the mock Discord server is running with an active mock bot token')
  async startMockDiscordWithActiveToken(): Promise<void> {
    const server = await this.mockDiscord.start();

    let dbContent: Record<string, unknown> = {};
    if (fs.existsSync(dbPath)) {
      dbContent = JSON.parse(await fs.promises.readFile(dbPath, 'utf-8'));
    }
    const now = new Date().toISOString();
    dbContent.discordTokens = [
      {
        id: 'mock-token-id-1',
        apiKey: 'mock-valid-token',
        name: 'Mock Bot',
        active: true,
        updatedAt: now,
        lastUsedAt: now,
      },
    ];
    await fs.promises.writeFile(dbPath, JSON.stringify(dbContent, null, 2), 'utf-8');

    await this.restartApplication({
      DISCORD_API_URL: server.urls.apiUrl,
      DISCORD_CDN_URL: server.urls.cdnUrl,
      NODE_EXTRA_CA_CERTS: server.urls.caCertPath,
    });

    await expect
      .poll(
        () =>
          server.getState().sessions.some((s) => s.status === 'connected'),
        { timeout: 15000 }
      )
      .toBe(true);
  }

  @when('the user joins Discord voice channel {string} in guild {string}')
  async joinDiscordVoiceChannel(
    channelName: string,
    guildName: string
  ): Promise<void> {
    await this.streamSettingsPage.selectChannel(guildName, channelName);
  }

  @then('the sidebar should show Discord channel {string} in guild {string}')
  async verifySidebarShowsChannel(
    channelName: string,
    guildName: string
  ): Promise<void> {
    await expect(this.streamSettingsPage.streamDescription).toContainText(
      `Channel: ${guildName} - ${channelName}`,
      { timeout: 15000 }
    );
  }

  @then(
    'the mock Discord server should show the bot connected to voice channel {string} in guild {string}'
  )
  async verifyMockServerVoiceConnection(
    channelName: string,
    guildName: string
  ): Promise<void> {
    const server = this.mockDiscord.getHandle();
    await expect
      .poll(
        () => {
          const state = server.getState();
          const guild = state.guilds.find((g) => g.name === guildName);
          const channel = guild?.channels.find((c) => c.name === channelName);
          if (!guild || !channel) {
            return false;
          }
          return state.voiceConnections.some(
            (v) =>
              v.guildId === guild.id &&
              v.channelId === channel.id &&
              v.status === 'ready'
          );
        },
        { timeout: 15000 }
      )
      .toBe(true);
  }

  @after({ tag: '@discord-mock' })
  async stopMockDiscord(): Promise<void> {
    await this.mockDiscord.stop();
  }
}
