@playlists @child-playlists @playback @audio
Feature: Child playlists management and playback

  Scenario: User creates child playlists, reorders them persistently, moves a track, and plays a child card
    Given there is a playlist prepared called "Campaign Music" containing track from fixture "a-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user opens the playlist detail for "Campaign Music"
    And the user creates a child playlist named "Tavern Songs"
    And the user creates a child playlist named "Boss Battle"
    Then the child playlists should appear in order "Tavern Songs, Boss Battle"
    When the user drags child playlist "Tavern Songs" to "Boss Battle"
    Then the child playlists should appear in order "Boss Battle, Tavern Songs"
    When the application is reloaded
    And the user clicks on "Playlists" in navigation menu
    And the user opens the playlist detail for "Campaign Music"
    And the user waits 700 milliseconds
    Then the child playlists should appear in order "Boss Battle, Tavern Songs"
    When the user moves track "A Minor" to child playlist "Boss Battle"
    Then the playlist detail page should not display the track "A Minor"
    When the user hovers over child playlist card "Boss Battle" and clicks play
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"
