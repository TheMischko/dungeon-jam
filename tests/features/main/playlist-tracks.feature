@playlists @library
Feature: Manage tracks in a playlist

  Scenario: User adds library tracks to a playlist via the add tracks modal
    Given there is a playlist prepared called "Rock Essentials"
    And there is a track prepared from fixture "a-minor"
    And there is a track prepared from fixture "b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user opens the playlist detail for "Rock Essentials"
    And the user clicks "Add tracks from library" on the playlist detail page
    And the user selects the track "A Minor" in the select tracks modal
    And the user selects the track "B Minor" in the select tracks modal
    And the user clicks save in the select tracks modal
    Then the playlist detail page should display the track "A Minor"
    And the playlist detail page should display the track "B Minor"

  @playback @audio
  Scenario: Removing a playing track from a playlist stops playback and clears it from the player
    Given there is a playlist prepared called "Battle Theme" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user opens the playlist detail for "Battle Theme"
    And the user starts playback of the current playlist
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"
    When the user removes track "A Minor" from the playlist
    Then the playlist detail page should not display the track "A Minor"
    And the player should have no active track
    And the application should not be producing audible sound

  @playback @audio
  Scenario: Removing a non-playing track from a playlist keeps playback running
    Given there is a playlist prepared called "Tavern Mix" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user opens the playlist detail for "Tavern Mix"
    And the user starts playback of the current playlist
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"
    When the user removes track "B Minor" from the playlist
    Then the playlist detail page should not display the track "B Minor"
    And the active track in player should be "A Minor"
    And the application should be producing audible sound within 5 seconds
