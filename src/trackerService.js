/**
 * Package Delivery Tracker Service
 * Provides in-memory package status lookup with normalization and dual-environment export.
 */

(function (root, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    // Node.js CommonJS environment
    module.exports = factory();
  } else {
    // Browser environment
    root.TrackerService = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // In-memory mock package repository
  var packageDatabase = {
    'PKG-1001': { trackingNumber: 'PKG-1001', status: 'Order Received' },
    'PKG-1002': { trackingNumber: 'PKG-1002', status: 'In Transit' },
    'PKG-1003': { trackingNumber: 'PKG-1003', status: 'Out for Delivery' },
    'PKG-1004': { trackingNumber: 'PKG-1004', status: 'Delivered' }
  };

  var TRACKING_FORMAT = /^PKG-\d{4}$/i;
  var DEFAULT_MOCK_LATENCY_MS = 300;
  var mockLatencyMs = DEFAULT_MOCK_LATENCY_MS;

  /**
   * Sets the simulated lookup delay in milliseconds (use 0 in tests).
   * @param {number} ms
   */
  function setMockLatency(ms) {
    mockLatencyMs = ms;
  }

  /**
   * Builds the lookup result synchronously.
   * Normalizes input by trimming whitespace and converting to uppercase.
   *
   * @param {*} trackingNumber - The tracking number to lookup.
   * @returns {{ success: boolean, data?: { trackingNumber: string, status: string }, error?: string }}
   */
  function lookup(trackingNumber) {
    if (typeof trackingNumber !== 'string') {
      return {
        success: false,
        error: 'Invalid input. Please enter a valid tracking number.'
      };
    }

    var trimmed = trackingNumber.trim();

    if (!trimmed) {
      return {
        success: false,
        error: 'Please enter a tracking number.'
      };
    }

    if (!TRACKING_FORMAT.test(trimmed)) {
      return {
        success: false,
        error: 'Tracking number format must be PKG-1234.'
      };
    }

    var pkg = packageDatabase[trimmed.toUpperCase()];

    if (pkg) {
      return {
        success: true,
        data: {
          trackingNumber: pkg.trackingNumber,
          status: pkg.status
        }
      };
    }

    return {
      success: false,
      error: 'Package not found. Please check the tracking number.'
    };
  }

  /**
   * Retrieves delivery status for a given tracking number.
   * Always resolves (never rejects) after the mock latency.
   *
   * @param {string} trackingNumber - The tracking number to lookup.
   * @returns {Promise<{ success: boolean, data?: { trackingNumber: string, status: string }, error?: string }>}
   */
  function getPackageStatus(trackingNumber) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve(lookup(trackingNumber));
      }, mockLatencyMs);
    });
  }

  /**
   * Returns a copy of the available sample tracking keys (useful for quick reference / testing).
   * @returns {string[]}
   */
  function getSampleTrackingNumbers() {
    return Object.keys(packageDatabase);
  }

  return {
    getPackageStatus: getPackageStatus,
    getSampleTrackingNumbers: getSampleTrackingNumbers,
    setMockLatency: setMockLatency
  };
});
