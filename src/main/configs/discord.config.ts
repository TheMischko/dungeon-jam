export interface DiscordConnectionConfig {
  isMock: boolean;
  rest?: {
    api: string;
    cdn?: string;
  };
}

/**
 * Returns Discord connection configuration derived from environment variables.
 * Defaults to live official Discord servers when DISCORD_API_URL is unset.
 */
export function getDiscordConnectionConfig(): DiscordConnectionConfig {
  const api = process.env.DISCORD_API_URL?.trim();
  if (!api) {
    return { isMock: false };
  }

  const cdn = process.env.DISCORD_CDN_URL?.trim();
  return {
    isMock: true,
    rest: {
      api,
      ...(cdn ? { cdn } : {}),
    },
  };
}
