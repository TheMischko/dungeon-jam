@playlists @playback @audio @player-controls
Feature: Bottom player controls

  Scenario: User can pause, resume, and skip between tracks in bottom player
    Given there is a playlist prepared called "Player Controls Playlist" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Player Controls Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"
    And the player play-pause button should be in "pause" state

    When the user clicks pause in the player
    Then the application should not be producing audible sound
    And the player play-pause button should be in "play" state

    When the user clicks play in the player
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"
    And the player play-pause button should be in "pause" state

    When the user clicks next track in the player
    Then the active track in player should be "B Minor"
    And the application should be producing audible sound within 5 seconds

    When the user clicks previous track in the player
    Then the active track in player should be "A Minor"
    And the application should be producing audible sound within 5 seconds

  Scenario: Hold to fade out and stop cues next track at position 0
    Given there is a playlist prepared called "Stop Queue Playlist" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Stop Queue Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"

    When the user holds the play-pause button until stop is triggered
    Then the active track in player should be "B Minor"
    And the active track position in player should be "--:--"
    And the player play-pause button should be in "play" state
    And the application should not be producing audible sound

    When the user clicks play in the player
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "B Minor"

  Scenario: Click during fade-out stops immediately and cues next track
    Given there is a playlist prepared called "Immediate Stop Playlist" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Immediate Stop Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"

    When the user holds the play-pause button until stop is triggered
    And the user clicks play in the player
    Then the active track in player should be "B Minor"
    And the active track position in player should be "--:--"
    And the player play-pause button should be in "play" state

  Scenario: Releasing before fill completes cancels stop and keeps playing
    Given there is a playlist prepared called "Cancel Hold Playlist" containing track fixtures "a-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Cancel Hold Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds

    When the user holds the play-pause button for 700 ms
    Then the player play-pause button should be in "stop" state
    When the user releases the "left" mouse button
    Then the player play-pause button should be in "pause" state
    And the application should be producing audible sound within 5 seconds

  Scenario: Hold to stop clears player when queue is empty and repeat is off
    Given there is a playlist prepared called "Single Track Clear Playlist" containing track fixtures "a-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user sets repeat mode in the player to "none"
    And the user hovers over playlist card "Single Track Clear Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds

    When the user holds the play-pause button until stop is triggered
    Then the player should have no active track
    And the player play-pause button should be in "play" state
    And the application should not be producing audible sound

  Scenario: Hold to stop cues current track on Single repeat
    Given there is a playlist prepared called "Single Repeat Stop Playlist" containing track fixtures "a-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user sets repeat mode in the player to "single"
    And the user hovers over playlist card "Single Repeat Stop Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds

    When the user holds the play-pause button until stop is triggered
    Then the active track in player should be "A Minor"
    And the active track position in player should be "--:--"
    And the player play-pause button should be in "play" state
    And the application should not be producing audible sound

  Scenario: Hold to stop cues first history track on All repeat
    Given there is a playlist prepared called "All Repeat Stop Playlist" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user sets repeat mode in the player to "all"
    And the user hovers over playlist card "All Repeat Stop Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds
    When the user clicks next track in the player
    Then the active track in player should be "B Minor"

    When the user holds the play-pause button until stop is triggered
    Then the active track in player should be "A Minor"
    And the active track position in player should be "--:--"
    And the player play-pause button should be in "play" state

  Scenario: Play-pause button does nothing when player is empty
    Given the playback is stopped
    Then the player should have no active track
    When the user tries to click play in the player
    Then the player play-pause button should be in "play" state
    And the player should have no active track
    When the user holds the play-pause button for 700 ms
    Then the player play-pause button should be in "play" state
    When the user releases the "left" mouse button
    Then the player play-pause button should be in "play" state

  Scenario: Right and middle clicks do not trigger hold-to-stop or pause
    Given there is a playlist prepared called "Mouse Button Guard Playlist" containing track fixtures "a-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Mouse Button Guard Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds

    When the user holds the play-pause button for 700 ms with "right" mouse button
    Then the player play-pause button should be in "pause" state
    When the user releases the "right" mouse button
    Then the player play-pause button should be in "pause" state
    And the application should be producing audible sound within 5 seconds

    When the user holds the play-pause button for 700 ms with "middle" mouse button
    Then the player play-pause button should be in "pause" state
    When the user releases the "middle" mouse button
    Then the player play-pause button should be in "pause" state
    And the application should be producing audible sound within 5 seconds

  Scenario: Moving mouse out and back in before fill completes cancels stop
    Given there is a playlist prepared called "Drag Out Hold Playlist" containing track fixtures "a-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Drag Out Hold Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds

    When the user holds the play-pause button for 700 ms
    Then the player play-pause button should be in "stop" state
    When the user moves the mouse away from the play-pause button and back before releasing
    Then the player play-pause button should be in "pause" state
    And the application should be producing audible sound within 5 seconds

  Scenario: Focus loss cancels hold-to-stop
    Given there is a playlist prepared called "Blur Hold Playlist" containing track fixtures "a-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Blur Hold Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds

    When the user holds the play-pause button for 700 ms
    Then the player play-pause button should be in "stop" state
    When the play-pause button loses focus
    Then the player play-pause button should be in "pause" state
    When the user releases the "left" mouse button
    Then the application should be producing audible sound within 5 seconds

  Scenario: Space key short press pauses and hold-to-stop cues next track
    Given there is a playlist prepared called "Space Key Playlist" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Space Key Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"

    When the user holds the Space key on the play-pause button for 150 ms
    And the user releases the Space key
    Then the player play-pause button should be in "play" state
    And the application should not be producing audible sound

    When the user clicks play in the player
    Then the application should be producing audible sound within 5 seconds

    When the user holds the Space key on the play-pause button for 700 ms
    Then the player play-pause button should be in "stop" state
    When the user releases the Space key
    Then the player play-pause button should be in "pause" state
    And the application should be producing audible sound within 5 seconds

    When the user holds the Space key on the play-pause button for 1550 ms
    And the user releases the Space key
    Then the active track in player should be "B Minor"
    And the active track position in player should be "--:--"
    And the player play-pause button should be in "play" state

  Scenario: Global Space key short press pauses and hold-to-stop cues next track
    Given there is a playlist prepared called "Global Space Key Playlist" containing track fixtures "a-minor, b-minor"
    And the user clicks on "Playlists" in navigation menu
    When the user hovers over playlist card "Global Space Key Playlist" and clicks play
    Then the application should be producing audible sound within 5 seconds
    And the active track in player should be "A Minor"

    When the user holds the Space key globally for 150 ms
    And the user releases the Space key
    Then the player play-pause button should be in "play" state
    And the application should not be producing audible sound

    When the user holds the Space key globally for 150 ms
    And the user releases the Space key
    Then the player play-pause button should be in "pause" state
    And the application should be producing audible sound within 5 seconds

    When the user holds the Space key globally for 1550 ms
    And the user releases the Space key
    Then the active track in player should be "B Minor"
    And the active track position in player should be "--:--"
    And the player play-pause button should be in "play" state
