import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

const repoRoot = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(repoRoot, '.env'), quiet: true });

export interface MockDiscordState {
  sessions: Array<{
    sessionId: string;
    tokenPreview: string;
    status: string;
  }>;
  voiceConnections: Array<{
    guildId: string;
    channelId: string | null;
    status: string;
    ssrc: number;
  }>;
  guilds: Array<{
    id: string;
    name: string;
    channels: Array<{ id: string; name: string; type: number }>;
  }>;
}

export interface MockDiscordHandle {
  urls: {
    apiUrl: string;
    cdnUrl: string;
    controlUrl: string;
    caCertPath: string;
  };
  reset(): Promise<void>;
  stop(): Promise<void>;
  getState(): MockDiscordState;
}

type StartMockDiscordFn = (options?: {
  port?: number;
  voicePort?: number;
  udpPort?: number;
  enableUi?: boolean;
}) => Promise<MockDiscordHandle>;

export class MockDiscordTestServer {
  private static instance: MockDiscordTestServer;
  private static warningPrinted = false;
  private server: MockDiscordHandle | null = null;

  public static getInstance(): MockDiscordTestServer {
    if (!MockDiscordTestServer.instance) {
      MockDiscordTestServer.instance = new MockDiscordTestServer();
    }
    return MockDiscordTestServer.instance;
  }

  public static resolveModulePath(): string {
    const configuredPath = process.env.MOCK_DISCORD_SERVER_PATH?.trim();
    return configuredPath
      ? path.resolve(repoRoot, configuredPath)
      : path.resolve(repoRoot, '../dungeon-jam-mock-server/dist/index.js');
  }

  public static isAvailable(): boolean {
    return fs.existsSync(MockDiscordTestServer.resolveModulePath());
  }

  public static warnIfUnavailable(): void {
    if (MockDiscordTestServer.warningPrinted) {
      return;
    }
    MockDiscordTestServer.warningPrinted = true;
    const expectedPath = MockDiscordTestServer.resolveModulePath();
    const border = '!'.repeat(76);
    console.warn(
      [
        '',
        border,
        'WARNING: MOCK DISCORD SERVER NOT FOUND — SKIPPING @discord-mock E2E TESTS!',
        `Expected entrypoint: ${expectedPath}`,
        '',
        'To enable these tests:',
        '  1. Clone & build: git clone git@github.com:TheMischko/dungeon-jam-mock-server.git ../dungeon-jam-mock-server',
        '     cd ../dungeon-jam-mock-server && npm install && npm run build',
        '  2. Or set MOCK_DISCORD_SERVER_PATH in .env to its built dist/index.js',
        border,
        '',
      ].join('\n')
    );
  }

  public async start(): Promise<MockDiscordHandle> {
    if (this.server) {
      await this.server.reset();
      return this.server;
    }

    const modulePath = MockDiscordTestServer.resolveModulePath();

    // Loaded dynamically so non-Discord E2E tests do not require the sibling repo build.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(modulePath) as { startMockDiscord: StartMockDiscordFn };
    this.server = await mod.startMockDiscord({
      port: 0,
      voicePort: 0,
      udpPort: 0,
      enableUi: false,
    });
    return this.server;
  }

  public getHandle(): MockDiscordHandle {
    if (!this.server) {
      throw new Error('MockDiscordTestServer has not been started');
    }
    return this.server;
  }

  public async stop(): Promise<void> {
    if (this.server) {
      await this.server.stop();
      this.server = null;
    }
  }
}
