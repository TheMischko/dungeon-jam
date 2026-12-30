@sound-effects @search @tags
Feature: Sound effects tagging, search, and deletion cleanup

  @sound-effects @search @tags
  Scenario: User can add a new tag to a sound effect and search sound effects by tag
    Given a sound effect "Distant Owl" with tag "NightForest" and a sound effect "Sword Clash" are prepared
    When the user clicks on "Sound Effects" in navigation menu
    And the user edits sound effect "Sword Clash" to add new tag "metallic" and saves
    Then the sound effect card "Sword Clash" should display tag "metallic"
    When the user searches "FOREST" on the sound effects page
    Then the sound effects grid should show "Distant Owl"

  @sound-effects @scenes
  Scenario: Deleting a sound effect removes its references from assigned scenes
    Given a scene "Cozy Hearth" using sound effect "Crackling Fire" as ambience is prepared
    When the user clicks on "Sound Effects" in navigation menu
    And the user deletes sound effect "Crackling Fire" from the sound effects page
    And the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Cozy Hearth"
    Then the scene console should have no assigned ambience or stingers
