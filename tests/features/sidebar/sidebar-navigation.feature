@sidebar
Feature: Sidebar navigation

  Scenario: User navigates to playlists landing
    When the user clicks on "Library" in navigation menu
    Then the page title should be "Library"
    When the user clicks on "Playlists" in navigation menu
    Then the page title should be "Playlists"
    When the user clicks on "Sound Effects" in navigation menu
    Then the page title should be "Sound Effects"
    When the user clicks on "Tags" in navigation menu
    Then the page title should be "Tags"
    When the user clicks on "Settings" in navigation menu
    Then the page title should be "Settings"

  Scenario: Creating a playlist immediately updates the sidebar without restarting
    When the user clicks on "Playlists" in navigation menu
    And the user opens create playlist modal
    And the user enters "Sidebar Sync Playlist" as playlist name in create playlist modal
    And the user clicks on save in create playlist modal
    Then the sidebar should list "Sidebar Sync Playlist" under "Playlists"

  Scenario: Detail page Back to link returns to its landing page
    Given a scene "Back Link Scene" exists
    When the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Back Link Scene"
    And the user clicks the back link "Scenes"
    Then the page title should be "Scenes"