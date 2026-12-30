@sidebar @discord @discord-mock
Feature: Discord Voice Channel Connection
  As a user
  I want to connect Dungeon Jam to a Discord voice channel
  So that the application can stream session audio to my Discord server

  Scenario: User connects to a mock Discord voice channel from the sidebar
    Given the mock Discord server is running with an active mock bot token
    When the user joins Discord voice channel "General" in guild "Tavern Test Guild"
    Then the sidebar should show Discord channel "General" in guild "Tavern Test Guild"
    And the mock Discord server should show the bot connected to voice channel "General" in guild "Tavern Test Guild"
