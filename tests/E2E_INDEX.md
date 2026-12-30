# E2E Test Suite Index

This document provides a catalog of all End-to-End (E2E) tests in **Dungeon Jam**, built using **Playwright**, **Cucumber (Gherkin)**, and **cucumber-tsflow**.

> **Note for Developers & AI Agents:**  
> When creating, modifying, or removing E2E tests, **always update this index** so the catalog and documentation remain accurate and comprehensive.

---

## Quick Execution Reference

Run all E2E tests:
```bash
npm run test:e2e
```

Run tests filtered by tags:
```bash
# Playback & audio tests
npm run test:e2e -- --tags "@playback"

# Player controls (play, pause, next, prev)
npm run test:e2e -- --tags "@player-controls"

# Player volume & mute
npm run test:e2e -- --tags "@volume"

# Playlist switching on landing page
npm run test:e2e -- --tags "@switching"

# All playlist-related scenarios
npm run test:e2e -- --tags "@playlists"

# Library scenarios
npm run test:e2e -- --tags "@library"

# Library search
npm run test:e2e -- --tags "@search"

# Sound effects
npm run test:e2e -- --tags "@sound-effects"

# Auto Update & New Version Available modal
npm run test:e2e -- --tags "@updates"

# Scenes & Sessions
npm run test:e2e -- --tags "@scenes"
npm run test:e2e -- --tags "@sessions"

# Tags & managed image cleanup
npm run test:e2e -- --tags "@tags"
npm run test:e2e -- --tags "@images"

# Sidebar navigation
npm run test:e2e -- --tags "@sidebar"

# Discord mock server scenarios (requires sibling dungeon-jam-mock-server built)
npm run test:e2e -- --tags "@discord-mock"
```

---

## Test Scenarios Catalog

| Feature File | Tags | Scenarios Summary | Key Focus |
|---|---|---|---|
| [`tests/features/main/playback-audio.feature`](./features/main/playback-audio.feature) | `@playlists`<br>`@playback`<br>`@audio` | 1. **Application emits audible sound when playback is started**<br>2. **Application emits silence when playback is not active** | Verifies true audible output (RMS > 0.01) via Web Audio API analysis, and ensures silence when idle. |
| [`tests/features/main/playback-playlist-switching.feature`](./features/main/playback-playlist-switching.feature) | `@playlists`<br>`@playback`<br>`@audio`<br>`@switching` | 1. **Switching between two playlists plays audio for each playlist** | Tests hovering over playlist cards on the Playlists landing page, starting playback, and switching between playlists with active track verification. |
| [`tests/features/main/playback-player-controls.feature`](./features/main/playback-player-controls.feature) | `@playlists`<br>`@playback`<br>`@audio`<br>`@player-controls` | 1. **User can pause, resume, and skip between tracks in bottom player**<br>2. **Hold to fade out and stop cues next track at position 0**<br>3. **Click during fade-out stops immediately and cues next track**<br>4. **Releasing before fill completes cancels stop and keeps playing**<br>5. **Hold to stop clears player when queue is empty and repeat is off**<br>6. **Hold to stop cues current track on Single repeat**<br>7. **Hold to stop cues first history track on All repeat**<br>8. **Play-pause button does nothing when player is empty**<br>9. **Right and middle clicks do not trigger hold-to-stop or pause**<br>10. **Moving mouse out and back in before fill completes cancels stop**<br>11. **Focus loss cancels hold-to-stop**<br>12. **Space key short press pauses and hold-to-stop cues next track**<br>13. **Global Space key short press pauses and hold-to-stop cues next track** | Verifies bottom player controls: play/pause/resume/skip, hold-to-stop with fade-out, immediate stop on click during fade-out, repeat/empty-queue stop behavior, empty-player no-op, primary mouse button guard, pointer-leave cancellation, focus-loss cancellation, and focused + global Space key hold-to-stop. |
| [`tests/features/main/playback-player-volume.feature`](./features/main/playback-player-volume.feature) | `@playlists`<br>`@playback`<br>`@audio`<br>`@volume` | 1. **User can adjust playback volume and mute audio using volume slider** | Verifies volume slider adjustment, muting to 0 (silence + muted icon), restoring volume (audible + unmuted icon). |
| [`tests/features/main/playback-sound-effects.feature`](./features/main/playback-sound-effects.feature) | `@sound-effects`<br>`@playback`<br>`@audio` | 1. **User can play, inspect pill, and stop a sound effect from library**<br>2. **Sound effect plays concurrently with music playlist playback** | Tests individual and concurrent sound effect playback, player bar pill lifecycle, and independent audio mix. |
| [`tests/features/main/library-search-playback.feature`](./features/main/library-search-playback.feature) | `@library`<br>`@playback`<br>`@audio`<br>`@search` | 1. **User can filter tracks in library using search**<br>2. **User can play tracks directly from library table**<br>3. **Deleting a playing track from library stops playback and clears it from the player** | Tests library search bar filtering, zero-results state, search reset, direct track playback with audibility check, and stopping/clearing playback when a playing track is deleted. |
| [`tests/features/main/create-playlist.feature`](./features/main/create-playlist.feature) | `@playlists` | 1. **User creates a new playlist through the modal** | Playlist creation modal, form inputs, validation, and appearance on the landing page grid. |
| [`tests/features/main/playlist-tracks.feature`](./features/main/playlist-tracks.feature) | `@playlists`<br>`@library`<br>`@playback`<br>`@audio` | 1. **User adds library tracks to a playlist via the add tracks modal**<br>2. **Removing a playing track from a playlist stops playback and clears it from the player**<br>3. **Removing a non-playing track from a playlist keeps playback running** | Multi-track selection modal, assigning tracks to a playlist, and stopping or preserving playback when removing tracks from a playlist. |
| [`tests/features/main/child-playlists.feature`](./features/main/child-playlists.feature) | `@playlists`<br>`@child-playlists`<br>`@playback`<br>`@audio` | 1. **User creates child playlists, reorders them persistently, moves a track, and plays a child card** | Child playlist creation, horizontal drag-and-drop reordering persistence (>600 ms after reload), moving parent tracks to a child playlist, and playing a child playlist card with audible sound verification. |
| [`tests/features/main/scenes-and-sessions.feature`](./features/main/scenes-and-sessions.feature) | `@scenes`<br>`@sessions`<br>`@search`<br>`@images` | 1. **User creates a Scene via autocomplete, verifies tags and artwork fallback, switches playlists via modal without store pollution, and re-assigns an unassigned playlist inside Session detail**<br>2. **User drag-reorders Scenes and Sessions and custom order persists across reload**<br>3. **User can search sessions by description and session cards inherit playlist artwork collage**<br>4. **Deleting a scene removes its managed image file from disk and clears session references** | `PlaylistSelectComponent` autocomplete, Scene grid tag rendering, Scene & Session image/collage fallback, `PlaylistSelectionModal` search isolation, `SessionDetail` playlist re-assignment, relative drag-reordering persistence, Session description search, and disk image + session reference cleanup on Scene delete. |
| [`tests/features/main/tags-management.feature`](./features/main/tags-management.feature) | `@tags`<br>`@search` | 1. **Tags used only on scenes or sound effects survive startup cleanup and support case-insensitive search** | Verifies Scene-only and Sound-Effect-only tags survive `clearOrphanedTags()` across reload and case-insensitive tag search. |
| [`tests/features/main/playlists-management.feature`](./features/main/playlists-management.feature) | `@playlists`<br>`@search`<br>`@images`<br>`@scenes` | 1. **User can search playlists by tag title and description**<br>2. **Deleting a playlist removes its managed image file from disk and clears scene playlist links** | Verifies Playlist search by tag title and description, disk removal of managed playlist `.jpg` files on delete, and clearing `Scene.playlistId`. |
| [`tests/features/main/sound-effects-management.feature`](./features/main/sound-effects-management.feature) | `@sound-effects`<br>`@search`<br>`@tags`<br>`@scenes` | 1. **User can add a new tag to a sound effect and search sound effects by tag**<br>2. **Deleting a sound effect removes its references from assigned scenes** | Verifies adding a new tag via Sound Effect edit modal, Sound Effect search by tag title, and Scene ambience/stinger cleanup on Sound Effect delete. |
| [`tests/features/main/library-upload.feature`](./features/main/library-upload.feature) | `@library` | 1. **User uploads audio files via drag & drop** | Drag & drop file ingestion using CDP sessions, multi-step metadata upload wizard, and library listing. |
| [`tests/features/main/auto-update.feature`](./features/main/auto-update.feature) | `@updates`<br>`@settings` | 1. **User skips an update and the modal does not reappear on reload or restart**<br>2. **User installs an update and modal does not appear after restarting into the new version**<br>3. **A newer version becomes available after user skipped a previous version**<br>4. **Application is up to date and does not display update modal**<br>5. **Modal does not unexpectedly reopen while navigating through application**<br>6. **User manually checks for updates in settings when application is up to date**<br>7. **User manually checks for updates in settings when a new update is available** | Verifies update notification modal lifecycle, skip persistence, upgrade workflow, manual check from settings, and toast notifications. |
| [`tests/features/sidebar/sidebar-navigation.feature`](./features/sidebar/sidebar-navigation.feature) | `@sidebar` | 1. **User navigates to playlists landing**<br>2. **Creating a playlist immediately updates the sidebar without restarting**<br>3. **Detail page Back to link returns to its landing page** | Navigation between views (`Library`, `Playlists`, `Sound Effects`, `Tags`, `Settings`), live Sidebar playlist sync on create, and `"Back to …"` detail header navigation. |
| [`tests/features/sidebar/discord-voice-connection.feature`](./features/sidebar/discord-voice-connection.feature) | `@sidebar`<br>`@discord`<br>`@discord-mock` | 1. **User connects to a mock Discord voice channel from the sidebar** | Connects an active mock bot token to `dungeon-jam-mock-server`, selects a voice room via the sidebar destination menu, and verifies both the UI status and the mock server's ready voice connection state. |

---

## Test Architecture & Conventions

* **Features (`tests/features/`)**: Gherkin specifications categorized by domain (`main`, `sidebar`).
* **Page Objects (`tests/pages/`)**: Encapsulate UI interactions; extend `BaseMainPage` or `BaseSidebarPage`.
* **Selectors (`tests/selectors/`)**: Static selector constants categorized by domain. Keep selectors decoupled from step definitions.
* **Steps (`tests/steps/`)**: TypeScript classes decorated with `@binding([TestContext])` from `cucumber-tsflow`.
* **Data Preparation (`tests/steps/main/data-preparation.steps.ts`)**: Direct database / IPC helpers for seeding fixtures (`tests/fixtures/sounds/`) without unnecessary UI friction.
* **Audio Audibility Inspection (`tests/utils/audio-playback-inspector.ts`)**: Injects into Chromium renderer via Playwright `evaluate()` to measure Root Mean Square (RMS) signal from Howler HTML5 `<audio>` elements (`captureStream()`) and Web Audio API nodes. Ensures deterministic audio testing in CI without physical audio hardware.
* **Mock Update Server (`tests/utils/mock-update-server.ts`)**: In-memory ephemeral HTTP server simulating `electron-updater` generic releases (`latest.yml`) for deterministic and offline auto-update testing.
* **Mock Discord Server (`tests/utils/mock-discord-server.ts`)**: Wrapper around `dungeon-jam-mock-server` (defaulting to sibling `../dungeon-jam-mock-server/dist/index.js`, overridable via `MOCK_DISCORD_SERVER_PATH`) for offline Discord REST, Gateway, and Voice WSS/UDP E2E tests.
