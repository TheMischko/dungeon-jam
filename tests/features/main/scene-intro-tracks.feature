@scenes @playback
Feature: Scene intro tracks

  Background:
    Given there is a playlist prepared called "Tavern Night" containing track from fixture "e-minor"
    And there are tracks prepared from fixtures "a-minor, b-minor"
    And there is a scene prepared called "Starting Inn" using playlist "Tavern Night"

  Scenario: User adds intro tracks to a scene in a custom order and they persist across reload
    When the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Starting Inn"
    Then the scene console should be in "Playlist" music mode
    When the user switches the scene console to "Intro" music mode
    Then the scene console should be in "Intro" music mode
    And the intro tracks button in the scene console should read "Add intro tracks"
    And the scene console should list no tracks
    When the user opens the intro tracks editor in the scene console
    And the user selects the track "B Minor" in the select tracks modal
    And the user selects the track "A Minor" in the select tracks modal
    Then the select tracks modal should list selected tracks in order "B Minor, A Minor"
    When the user clicks save in the select tracks modal
    Then the scene console should list tracks "B Minor, A Minor" in order
    And the intro tracks button in the scene console should read "Edit intro tracks"
    When the user switches the scene console to "Playlist" music mode
    Then the scene console should list tracks "E Minor" in order
    When the application is reloaded
    And the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Starting Inn"
    And the user switches the scene console to "Intro" music mode
    Then the scene console should list tracks "B Minor, A Minor" in order

  Scenario: User edits existing intro tracks and removing all of them restores the add label
    Given the scene "Starting Inn" has intro tracks "A Minor, B Minor" prepared
    And the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Starting Inn"
    When the user switches the scene console to "Intro" music mode
    Then the scene console should list tracks "A Minor, B Minor" in order
    And the intro tracks button in the scene console should read "Edit intro tracks"
    When the user opens the intro tracks editor in the scene console
    Then the select tracks modal should list selected tracks in order "A Minor, B Minor"
    When the user unselects the track "A Minor" in the select tracks modal
    And the user clicks save in the select tracks modal
    Then the scene console should list tracks "B Minor" in order
    When the user opens the intro tracks editor in the scene console
    And the user unselects the track "B Minor" in the select tracks modal
    And the user clicks save in the select tracks modal
    Then the scene console should list no tracks
    And the intro tracks button in the scene console should read "Add intro tracks"

  Scenario: Cancelling the intro tracks editor keeps the existing intro tracks
    Given the scene "Starting Inn" has intro tracks "A Minor" prepared
    And the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Starting Inn"
    When the user switches the scene console to "Intro" music mode
    And the user opens the intro tracks editor in the scene console
    And the user unselects the track "A Minor" in the select tracks modal
    And the user cancels the select tracks modal
    Then the scene console should list tracks "A Minor" in order

  Scenario: Playing a scene plays intro tracks in order before the playlist and the console follows the intro playback
    Given the scene "Starting Inn" has intro tracks "B Minor, A Minor" prepared
    And the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Starting Inn"
    When the user clicks play scene in the scene console
    Then the active track in player should be "B Minor"
    When the user clicks the active track name in the player
    Then the scene console should be in "Intro" music mode
    When the user clicks next track in the player
    Then the active track in player should be "A Minor"
    When the user clicks the active track name in the player
    Then the scene console should be in "Intro" music mode
    When the user clicks next track in the player
    Then the active track in player should be "E Minor"

  Scenario: Playing a scene without intro tracks starts with the playlist
    When the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Starting Inn"
    When the user clicks play scene in the scene console
    Then the active track in player should be "E Minor"
    When the user clicks the active track name in the player
    Then the scene console should be in "Playlist" music mode
