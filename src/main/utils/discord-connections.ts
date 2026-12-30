import fs from 'node:fs';
import tls from 'node:tls';
import { Client, Collection, IntentsBitField } from 'discord.js';
import {
  DiscordConnectionConfig,
  getDiscordConnectionConfig,
} from '../configs';
import { DiscordTokenManager } from '../managers/discord-token.manager';

export class DiscordConnections {
  readonly clients: Collection<string, Client> = new Collection();
  private trustedMockApiOrigin: string | null = null;

  public async connectToken(token: string) {
    const config = getDiscordConnectionConfig();
    if (config.isMock && config.rest) {
      console.log(
        `[DiscordConnections] Mock Discord mode enabled (API: ${config.rest.api})`
      );
      await this.ensureMockCaTrusted(config);
    }
    const client = new Client({
      intents: this.getIntents(),
      ...(config.rest ? { rest: config.rest } : {}),
    });
    const tokenText = await this.getTokenText(token);
    const ready = this.waitForReady(client);
    try {
      await client.login(token);
      await ready.promise;
      this.clients.set(token, client);

      console.log(`[DiscordConnections] Connected with token: ${tokenText}`);
      return client;
    } catch (e) {
      ready.cancel();
      await client.destroy().catch(() => undefined);
      console.log(
        `[DiscordConnections] Failed to connect with token: ${tokenText}`,
        e
      );
      throw e;
    }
  }

  async disconnectToken(token: string) {
    const client = this.clients.get(token);
    if (client) {
      await client.destroy();
      this.clients.delete(token);
      const tokenText = await this.getTokenText(token);
      console.log(`[DiscordConnections] Disconnected token: ${tokenText}`);
    }
  }

  private waitForReady(client: Client): {
    promise: Promise<void>;
    cancel: () => void;
  } {
    if (client.isReady()) {
      return { promise: Promise.resolve(), cancel: () => undefined };
    }
    let timeout: NodeJS.Timeout | undefined;
    let onReady: (() => void) | undefined;
    const cancel = () => {
      if (timeout) {
        clearTimeout(timeout);
        timeout = undefined;
      }
      if (onReady) {
        client.off('clientReady', onReady);
        onReady = undefined;
      }
    };
    const promise = new Promise<void>((resolve, reject) => {
      onReady = () => {
        cancel();
        resolve();
      };
      timeout = setTimeout(() => {
        cancel();
        reject(new Error('Discord client connection timed out'));
      }, 15000);
      client.once('clientReady', onReady);
    });
    return { promise, cancel };
  }

  private async ensureMockCaTrusted(
    config: DiscordConnectionConfig
  ): Promise<void> {
    if (!config.rest?.api) {
      return;
    }
    const url = new URL(config.rest.api);
    if (this.trustedMockApiOrigin === url.origin) {
      return;
    }

    let caPem: string | null = null;
    const extraCaPath = process.env.NODE_EXTRA_CA_CERTS;
    if (extraCaPath && fs.existsSync(extraCaPath)) {
      caPem = fs.readFileSync(extraCaPath, 'utf8');
    } else if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') {
      const response = await fetch(`${url.origin}/__control/ca.pem`);
      if (response.ok) {
        caPem = await response.text();
      }
    }

    if (
      caPem &&
      typeof tls.setDefaultCACertificates === 'function' &&
      typeof tls.getCACertificates === 'function'
    ) {
      tls.setDefaultCACertificates([
        ...tls.getCACertificates('default'),
        caPem,
      ]);
      this.trustedMockApiOrigin = url.origin;
      console.log(
        `[DiscordConnections] Trusted mock Discord CA certificate for ${url.origin}`
      );
    }
  }

  private getIntents() {
    const intents = new IntentsBitField();
    intents.add(
      IntentsBitField.Flags.Guilds,
      IntentsBitField.Flags.GuildVoiceStates
    );
    return intents;
  }

  private async getTokenText(token: string) {
    const discordTokenManager = await DiscordTokenManager.getInstance();
    return discordTokenManager.redactApiKey({
      apiKey: token,
    }).apiKey;
  }
}
