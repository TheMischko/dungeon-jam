@scenes @sessions
Feature: Scene playlist assignment, artwork fallback, and Scene & Session ordering

  @scenes @sessions
  Scenario: User creates a Scene via autocomplete, verifies tags and artwork fallback, switches playlists via modal without store pollution, and re-assigns an unassigned playlist inside Session detail
    Given there is a playlist prepared called "Tavern Night" with image fixture "blue-bg.jpg" and track fixture "a-minor"
    And there is a playlist prepared called "Crypt Ambush" containing track from fixture "b-minor"
    And there is a session prepared called "Campaign Session"
    And the user clicks on "Scenes" in navigation menu
    When the user creates a scene named "Starting Inn" with tag "tavern" selecting playlist "Tavern Night" via autocomplete query "Tavern"
    Then the scene card "Starting Inn" should display tag "tavern"
    And the scene card "Starting Inn" should display a fallback artwork image
    When the user opens the scene detail for "Starting Inn"
    Then the scene console should display a fallback artwork image
    And the scene console should show playlist "Tavern Night" and track "A Minor"
    When the user searches "Crypt" in the select playlist modal and cancels
    Then the scene console should show playlist "Tavern Night" and track "A Minor"
    When the user changes the scene playlist to "Crypt Ambush" via the select playlist modal after searching "Crypt"
    Then the scene console should show playlist "Crypt Ambush" and track "B Minor"
    When the user clicks on "Sessions" in navigation menu
    And the user opens the session detail for "Campaign Session" and assigns scene "Starting Inn"
    And the user unassigns playlist "Crypt Ambush" via the scene pencil icon
    Then the Select playlist button should be visible in the scene console
    When the user clicks Select playlist and assigns "Tavern Night"
    Then the scene console should show playlist "Tavern Night" and track "A Minor"

  @scenes @sessions
  Scenario: User drag-reorders Scenes and Sessions and custom order persists across reload
    Given there is a scene prepared called "Scene Alpha"
    And there is a scene prepared called "Scene Beta"
    And there is a session prepared called "Session One"
    And there is a session prepared called "Session Two"
    And the user clicks on "Scenes" in navigation menu
    Then the scenes should appear in order "Scene Alpha, Scene Beta"
    When the user drags scene "Scene Alpha" to "Scene Beta"
    Then the scenes should appear in order "Scene Beta, Scene Alpha"
    When the user clicks on "Sessions" in navigation menu
    Then the sessions should appear in order "Session One, Session Two"
    When the user drags session "Session One" to "Session Two"
    Then the sessions should appear in order "Session Two, Session One"
    When the application is reloaded
    And the user clicks on "Scenes" in navigation menu
    Then the scenes should appear in order "Scene Beta, Scene Alpha"
    When the user clicks on "Sessions" in navigation menu
    Then the sessions should appear in order "Session Two, Session One"

  @sessions @search @scenes
  Scenario: User can search sessions by description and session cards inherit playlist artwork collage
    Given a session "Chapter One" with description "Ambush in the Whispering Woods" and scene "Cozy Hearth" using playlist "Tavern Night" with image "blue-bg.jpg" is prepared
    And there is a session prepared called "Chapter Two"
    When the user clicks on "Sessions" in navigation menu
    Then the session card "Chapter One" should display a generated collage image
    When the user searches "whispering" on the sessions page
    Then the sessions should appear in order "Chapter One"

  @scenes @sessions @images
  Scenario: Deleting a scene removes its managed image file from disk and clears session references
    Given a scene "Image Cleanup Scene" with image fixture "green-bg.jpg" assigned to session "Campaign Ep 1" is prepared
    Then the stored image file for "Image Cleanup Scene" should exist on disk
    When the user clicks on "Scenes" in navigation menu
    And the user opens the scene detail for "Image Cleanup Scene"
    And the user deletes the current scene from scene detail
    Then the stored image file for "Image Cleanup Scene" should be deleted from disk
    When the user clicks on "Sessions" in navigation menu
    Then the user opens the session detail for "Campaign Ep 1" and verifies no scenes remain
