@tags @search
Feature: Tags preservation and search

  Scenario: Tags used only on scenes or sound effects survive startup cleanup and support case-insensitive search
    Given a scene "Campfire Clearing" with tag "RestCamp" and a sound effect "Distant Owl" with tag "NightForest" are prepared
    When the application is reloaded
    And the user clicks on "Playlists" in navigation menu
    And the user clicks on "Tags" in navigation menu
    Then the tags page should list tags "RestCamp, NightForest"
    When the user searches "FOREST" on the tags page
    Then the tags page should list tags "NightForest"
    And the tag "RestCamp" should not be visible on the tags page
