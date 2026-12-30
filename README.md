# DungeonJam - Local audio Discord streaming app

[![Release](https://img.shields.io/github/v/release/TheMischko/dungeon-jam?include_prereleases&color=blue)](https://github.com/TheMischko/dungeon-jam/releases)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![CI Status](https://github.com/TheMischko/dungeon-jam/actions/workflows/ci.yml/badge.svg)](https://github.com/TheMischko/dungeon-jam/actions)

**Dungeon Jam** is a desktop music player application built with **Electron** and **Angular** (v22) designed for TTRPG Game Masters and music enthusiasts that enables users to:
- Organize and play local music files with full library management
- Stream audio to Discord voice channels via a Discord bot integration
- Capture audio from the application and forward it to connected Discord servers
- Create Scenes, Playlists, and Sound Effect boards for immersive live gaming sessions

---

## Downloads & Alpha Release

You can download the latest pre-built installers for **Windows**, **macOS**, and **Linux** from the [GitHub Releases](https://github.com/TheMischko/dungeon-jam/releases) page.

---

## General Workflow
- **Library:** Drag and drop local audio files onto the Library page, fill in details, and upload.
- **Sound Effects:** Upload sound effect triggers via drag and drop for quick playback during sessions.
- **Playlists:** Organize uploaded tracks into custom playlists.
- **Scenes & Sessions:** Combine playlists with sound effect triggers into Scenes, and organize Scenes into Sessions for effortless access during live DMing.

---

## Connecting to a Discord Server

1. Navigate to the [Discord Developer Portal](https://discord.com/developers/applications) and sign in with your Discord account.
2. Click the **New Application** button in the top right corner.
3. Fill in a default name for your new Discord bot and confirm.
4. Navigate to **OAuth2** settings page under the **Overview** tab on the left side panel.
5. Find the **OAuth2 URL Generator** section and check the **bot** option.
6. Under **Bot permissions**, select **Connect** and **Speak** permissions in the **Voice permissions** column.
7. Scroll down, copy the **Generated URL**, and open it in a new browser tab.
8. Select the Discord server where the bot should be added and authorize it.
9. Head back to the [Discord Developer Portal](https://discord.com/developers/applications).
10. Navigate to **Bot** settings page under the **Overview** tab.
11. Find the **Token** section and click **Reset token**.
12. Copy the generated Bot Token.
13. Open **DungeonJam**, navigate to the **Settings** page.
14. Click **Create token**, enter a label, and paste the token into the **Discord API key** field.
15. Click **Save**, and toggle the connection switch to connect the bot.
16. Once connected, click on the **Destination control** in the left panel (currently showing *Playing locally*) and select the voice channel where the bot should join.
17. You are ready to stream audio directly into Discord!

---

## Feedback & Bug Reporting

Found a bug or have a suggestion?
- Report issues on our [GitHub Issues](https://github.com/TheMischko/dungeon-jam/issues) page.
- Need to share logs? Open **Settings** in DungeonJam and click **Open logs** to attach your most recent `*.log` file.

---

## Development

### Requirements

| Requirement | Version |
|-------------|---------|
| [Node.js](https://nodejs.org/en) | \>= 20  |
| [TypeScript](https://www.typescriptlang.org/) | \>= 5.0 |

### Setup
1. Clone the repository and install root dependencies:
   ```bash
   npm install
   ```
2. Install frontend dependencies:
   ```bash
   cd frontend && npm install && cd ..
   ```
3. Start the Angular frontend development server:
   ```bash
   npm run start:frontend
   ```
4. Start the main Electron application:
   ```bash
   npm run start
   ```

### Command Line Flags & Environment Variables

| Flag / Variable | Description | Command / Usage |
| --- | --- | --- |
| `--temp-db`<br>`TEMP_DB=true` | Launches the app in **temporary database mode**. Starts with a fresh, empty database (`db_temp.json`) that is automatically erased when the app closes. | `npm run start:temp`<br>*or*<br>`electron build/src/index.js --temp-db` |
| `DISCORD_API_URL` | Overrides the Discord REST API base URL (enables **mock Discord mode**; live Discord is used when unset). | `npm run start:mock`<br>*or*<br>`DISCORD_API_URL=http://127.0.0.1:4000/api` |
| `DISCORD_CDN_URL` | Optional override for the Discord CDN base URL when running in mock mode. | `DISCORD_CDN_URL=http://127.0.0.1:4000/cdn` |
| `MOCK_DISCORD_SERVER_PATH` | Path to the built `dungeon-jam-mock-server` entrypoint (`dist/index.js`) used by `@discord-mock` E2E tests (read from `.env`). Defaults to `../dungeon-jam-mock-server/dist/index.js`. | `MOCK_DISCORD_SERVER_PATH="../dungeon-jam-mock-server/dist/index.js"` |

### Mock Discord Server Setup (Local Dev & E2E Tests)

To test Discord connections, voice streaming, and error/disconnect scenarios without hitting official Discord servers, clone and build the companion [`dungeon-jam-mock-server`](https://github.com/TheMischko/dungeon-jam-mock-server) repository:

1. Clone the mock server repo (by default as a sibling directory next to `dungeon-jam`):
   ```bash
   git clone git@github.com:TheMischko/dungeon-jam-mock-server.git ../dungeon-jam-mock-server
   cd ../dungeon-jam-mock-server
   npm install
   npm run build
   ```
2. Configure `.env` in the `dungeon-jam` root (copied from `.env.example`):
   ```env
   MOCK_DISCORD_SERVER_PATH="../dungeon-jam-mock-server/dist/index.js"
   ```
   *(If you cloned the mock server somewhere else, point `MOCK_DISCORD_SERVER_PATH` to its `dist/index.js`.)*
3. **For local development:**
   * Start the mock server in one terminal:
     ```bash
     cd ../dungeon-jam-mock-server
     npm run dev
     ```
   * Open `http://127.0.0.1:4000/ui` to inspect sessions, voice state, audio stats, and trigger disconnects/faults.
   * Launch Dungeon Jam in mock mode in a second terminal:
     ```bash
     npm run start:mock
     ```
     *(Use seeded token `mock-valid-token`, or enable **Accept any token** in the mock UI. The mock CA certificate is loaded automatically on `127.0.0.1` / `localhost`.)*
4. **For E2E tests:**
   ```bash
   npm run test:e2e -- --tags "@discord-mock"
   ```
   The test suite automatically starts and stops the mock server from `MOCK_DISCORD_SERVER_PATH` on ephemeral ports.

---

## License

This project is licensed under the **GNU General Public License v3.0** - see the [LICENSE](LICENSE) file for details.

### Disclaimer
- File [PCMStream.worklet.js](src/sound-capture/PCMStream.worklet.js) comes from the [Kenku FM](https://github.com/owlbear-rodeo/kenku-fm) repository.