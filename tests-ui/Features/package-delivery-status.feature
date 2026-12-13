Feature: Package Delivery Status lookup
  The user can enter a tracking number to see the package status.
  Errors are shown in the error container and successful results are shown in the result container.

  Background:
    Given I open the Package Delivery Status page

  Scenario: PKG-1001 shows Order Received
    When I fill in "#tracking-input" with "PKG-1001"
    And I click "#track-btn"
    Then "#result-container" is visible
    And "#result-tracking-num" shows "PKG-1001"
    And "#result-status-badge" shows "Order Received"

  Scenario: PKG-1002 shows In Transit
    When I fill in "#tracking-input" with "PKG-1002"
    And I click "#track-btn"
    Then "#result-container" is visible
    And "#result-tracking-num" shows "PKG-1002"
    And "#result-status-badge" shows "In Transit"

  Scenario: PKG-1003 shows Out for Delivery
    When I fill in "#tracking-input" with "PKG-1003"
    And I click "#track-btn"
    Then "#result-container" is visible
    And "#result-tracking-num" shows "PKG-1003"
    And "#result-status-badge" shows "Out for Delivery"

  Scenario: PKG-1004 shows Delivered
    When I fill in "#tracking-input" with "PKG-1004"
    And I click "#track-btn"
    Then "#result-container" is visible
    And "#result-tracking-num" shows "PKG-1004"
    And "#result-status-badge" shows "Delivered"

  Scenario: Lowercase and padded input is accepted
    When I fill in "#tracking-input" with "  pkg-1001  "
    And I click "#track-btn"
    Then "#result-container" is visible
    And "#result-tracking-num" shows "PKG-1001"
    And "#result-status-badge" shows "Order Received"

  Scenario: Empty input shows required message
    When I fill in "#tracking-input" with ""
    And I click "#track-btn"
    Then "#error-container" is visible
    And "#error-message" shows "Please enter a tracking number."

  Scenario: Wrong format UNKNOWN-999 shows format message
    When I fill in "#tracking-input" with "UNKNOWN-999"
    And I click "#track-btn"
    Then "#error-container" is visible
    And "#error-message" shows "Tracking number format must be PKG-1234."

  Scenario: Wrong format PKG-12 shows format message
    When I fill in "#tracking-input" with "PKG-12"
    And I click "#track-btn"
    Then "#error-container" is visible
    And "#error-message" shows "Tracking number format must be PKG-1234."

  Scenario: Well-formed unknown number shows not found message
    When I fill in "#tracking-input" with "PKG-9999"
    And I click "#track-btn"
    Then "#error-container" is visible
    And "#error-message" shows "Package not found. Please check the tracking number."

  Scenario: Loading state disables controls and shows Looking up…
    When I fill in "#tracking-input" with "PKG-1002"
    And I click "#track-btn"
    Then "#loading-indicator" is visible
    And "#loading-indicator" shows "Looking up…"
    And "#tracking-input" is disabled
    And "#track-btn" is disabled
    And eventually "#loading-indicator" is hidden
    And "#tracking-input" is enabled
    And "#track-btn" is enabled

  Scenario: Two quick submits cause only one lookup
    When I fill in "#tracking-input" with "PKG-1003"
    And I click "#track-btn" twice quickly
    Then "#loading-indicator" is visible
    And eventually "#result-container" is visible
    And "#result-tracking-num" shows "PKG-1003"
    And "#result-status-badge" shows "Out for Delivery"
