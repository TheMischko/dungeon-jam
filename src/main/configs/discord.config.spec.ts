import { afterEach, describe, expect, it } from 'vitest';
import { getDiscordConnectionConfig } from './discord.config';

describe('getDiscordConnectionConfig', () => {
  const originalApiUrl = process.env.DISCORD_API_URL;
  const originalCdnUrl = process.env.DISCORD_CDN_URL;

  afterEach(() => {
    if (originalApiUrl === undefined) {
      delete process.env.DISCORD_API_URL;
    } else {
      process.env.DISCORD_API_URL = originalApiUrl;
    }
    if (originalCdnUrl === undefined) {
      delete process.env.DISCORD_CDN_URL;
    } else {
      process.env.DISCORD_CDN_URL = originalCdnUrl;
    }
  });

  it('defaults to live mode when DISCORD_API_URL is unset', () => {
    delete process.env.DISCORD_API_URL;
    delete process.env.DISCORD_CDN_URL;

    expect(getDiscordConnectionConfig()).toEqual({ isMock: false });
  });

  it('enables mock mode with rest api override when DISCORD_API_URL is set', () => {
    process.env.DISCORD_API_URL = 'http://127.0.0.1:4000/api';
    delete process.env.DISCORD_CDN_URL;

    expect(getDiscordConnectionConfig()).toEqual({
      isMock: true,
      rest: { api: 'http://127.0.0.1:4000/api' },
    });
  });

  it('includes cdn override when DISCORD_CDN_URL is also set', () => {
    process.env.DISCORD_API_URL = 'http://127.0.0.1:4000/api';
    process.env.DISCORD_CDN_URL = 'http://127.0.0.1:4000/cdn';

    expect(getDiscordConnectionConfig()).toEqual({
      isMock: true,
      rest: {
        api: 'http://127.0.0.1:4000/api',
        cdn: 'http://127.0.0.1:4000/cdn',
      },
    });
  });
});
