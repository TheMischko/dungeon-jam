@playlists @search @images
Feature: Playlist search and deletion cleanup

  @playlists @search
  Scenario: User can search playlists by tag title and description
    Given a playlist "Misty Marsh" with description "Foggy bog theme" and tag "SwampMood" is prepared
    And there is a playlist prepared called "Royal Fanfare"
    When the user clicks on "Playlists" in navigation menu
    And the user searches "SWAMP" on the playlists page
    Then the playlists grid should show "Misty Marsh"
    When the user searches "foggy" on the playlists page
    Then the playlists grid should show "Misty Marsh"

  @playlists @images @scenes
  Scenario: Deleting a playlist removes its managed image file from disk and clears scene playlist links
    Given a playlist "Tavern Night" with image fixture "blue-bg.jpg" assigned to scene "Cozy Hearth" is prepared
    Then the stored image file for "Tavern Night" should exist on disk
    When the user clicks on "Playlists" in navigation menu
    And the user opens and deletes playlist "Tavern Night"
    Then the stored image file for "Tavern Night" should be deleted from disk
    When the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Cozy Hearth"
    Then the Select playlist button should be visible in the scene console
