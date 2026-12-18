/**
 * Package Delivery Tracker UI Controller
 * Handles user interactions, form submissions, and secure DOM rendering.
 */

document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  var form = document.getElementById('tracking-form');
  var trackingInput = document.getElementById('tracking-input');
  var sampleNumbers = document.getElementById('sample-numbers');
  var errorContainer = document.getElementById('error-container');
  var errorMessage = document.getElementById('error-message');
  var resultContainer = document.getElementById('result-container');
  var resultTrackingNum = document.getElementById('result-tracking-num');
  var resultStatusBadge = document.getElementById('result-status-badge');

  /**
   * Clears all feedback panels and resets state.
   */
  function clearFeedback() {
    errorContainer.classList.add('hidden');
    resultContainer.classList.add('hidden');
    errorMessage.textContent = '';
    resultTrackingNum.textContent = '';
    resultStatusBadge.textContent = '';
    resultStatusBadge.className = 'status-badge';
  }

  /**
   * Displays an error message safely using textContent (DR-02).
   * @param {string} msg
   */
  function showError(msg) {
    clearFeedback();
    errorMessage.textContent = msg;
    errorContainer.classList.remove('hidden');
  }

  /**
   * Map status string to CSS modifier class.
   * @param {string} status
   * @returns {string}
   */
  function getStatusBadgeClass(status) {
    switch (status) {
      case 'Order Received':
        return 'order-received';
      case 'In Transit':
        return 'in-transit';
      case 'Out for Delivery':
        return 'out-for-delivery';
      case 'Delivered':
        return 'delivered';
      default:
        return '';
    }
  }

  /**
   * Displays tracking lookup results safely using textContent (DR-02).
   * @param {{ trackingNumber: string, status: string }} data
   */
  function showResult(data) {
    clearFeedback();
    resultTrackingNum.textContent = data.trackingNumber;
    resultStatusBadge.textContent = data.status;

    var badgeClass = getStatusBadgeClass(data.status);
    resultStatusBadge.className = 'status-badge ' + badgeClass;

    resultContainer.classList.remove('hidden');
  }

  function renderSampleTrackingNumbers() {
    var service = window.TrackerService;
    if (!service || typeof service.getSampleTrackingNumbers !== 'function') {
      sampleNumbers.textContent = 'Sample tracking numbers unavailable.';
      return;
    }

    service.getSampleTrackingNumbers().forEach(function (trackingNumber, index) {
      if (index > 0) {
        sampleNumbers.appendChild(document.createTextNode(', '));
      }

      var code = document.createElement('code');
      code.textContent = trackingNumber;
      sampleNumbers.appendChild(code);
    });
  }

  /**
   * Form submission handler.
   * @param {Event} event
   */
  function handleFormSubmit(event) {
    event.preventDefault();

    if (typeof window.TrackerService === 'undefined' || typeof window.TrackerService.getPackageStatus !== 'function') {
      showError('Tracking service unavailable. Please reload the page.');
      return;
    }

    var result = window.TrackerService.getPackageStatus(trackingInput.value);

    if (result && result.success === true && result.data) {
      showResult(result.data);
    } else if (result && result.success === false && typeof result.error === 'string') {
      showError(result.error);
    } else {
      throw new Error('Tracking service returned an invalid lookup result.');
    }
  }

  if (form) {
    form.addEventListener('submit', handleFormSubmit);
  }

  renderSampleTrackingNumbers();
});
