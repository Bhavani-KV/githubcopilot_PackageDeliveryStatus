const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const TrackerService = require('../src/trackerService.js');

TrackerService.setMockLatency(0);

describe('TrackerService Unit Tests', () => {
  describe('Successful Lookups (AC-01 & AC-02)', () => {
    test('should return Order Received for PKG-1001', async () => {
      const result = await TrackerService.getPackageStatus('PKG-1001');
      assert.equal(result.success, true);
      assert.deepEqual(result.data, {
        trackingNumber: 'PKG-1001',
        status: 'Order Received'
      });
    });

    test('should return In Transit for PKG-1002', async () => {
      const result = await TrackerService.getPackageStatus('PKG-1002');
      assert.equal(result.success, true);
      assert.deepEqual(result.data, {
        trackingNumber: 'PKG-1002',
        status: 'In Transit'
      });
    });

    test('should return Out for Delivery for PKG-1003', async () => {
      const result = await TrackerService.getPackageStatus('PKG-1003');
      assert.equal(result.success, true);
      assert.deepEqual(result.data, {
        trackingNumber: 'PKG-1003',
        status: 'Out for Delivery'
      });
    });

    test('should return Delivered for PKG-1004', async () => {
      const result = await TrackerService.getPackageStatus('PKG-1004');
      assert.equal(result.success, true);
      assert.deepEqual(result.data, {
        trackingNumber: 'PKG-1004',
        status: 'Delivered'
      });
    });

    test('should handle lowercase input and whitespace trimming (DR-04)', async () => {
      const result = await TrackerService.getPackageStatus('  pkg-1001  ');
      assert.equal(result.success, true);
      assert.deepEqual(result.data, {
        trackingNumber: 'PKG-1001',
        status: 'Order Received'
      });
    });
  });

  describe('Error Handling (AC-03 & AC-04)', () => {
    test('should return error for unknown tracking number (AC-03)', async () => {
      const result = await TrackerService.getPackageStatus('PKG-9999');
      assert.equal(result.success, false);
      assert.equal(result.error, 'Package not found. Please check the tracking number.');
      assert.equal(result.data, undefined);
    });

    test('should report the format message for UNKNOWN-999', async () => {
      const result = await TrackerService.getPackageStatus('UNKNOWN-999');
      assert.equal(result.success, false);
      assert.equal(result.error, 'Tracking number format must be PKG-1234.');
      assert.equal(result.data, undefined);
    });

    test('should return validation error for empty string (AC-04)', async () => {
      const result = await TrackerService.getPackageStatus('');
      assert.equal(result.success, false);
      assert.equal(result.error, 'Please enter a tracking number.');
    });

    test('should return validation error for whitespace-only string', async () => {
      const result = await TrackerService.getPackageStatus('    ');
      assert.equal(result.success, false);
      assert.equal(result.error, 'Please enter a tracking number.');
    });

    test('should return validation error for non-string input', async () => {
      const result = await TrackerService.getPackageStatus(null);
      assert.equal(result.success, false);
      assert.equal(result.error, 'Invalid input. Please enter a valid tracking number.');
    });
  });

  describe('Tracking Number Format Rule', () => {
    const formatMessage = 'Tracking number format must be PKG-1234.';

    test('should accept well-formed numbers (known and unknown) without a format error', async () => {
      for (const input of ['PKG-1001', 'PKG-9999', 'pkg-1002', '  PKG-1003  ', 'Pkg-1004']) {
        const result = await TrackerService.getPackageStatus(input);
        assert.notEqual(result.error, formatMessage, `"${input}" should be a valid format`);
      }
    });

    test('should accept lowercase and padded input for a known number', async () => {
      const result = await TrackerService.getPackageStatus('\t pkg-1003 \n');
      assert.equal(result.success, true);
      assert.equal(result.data.trackingNumber, 'PKG-1003');
    });

    test('should reject wrong formats with the format message', async () => {
      const wrong = ['PKG-12', 'PKG-12345', 'PKG1234', 'PKG-ABCD', 'ABC-1234', 'PKG-1234X', 'XPKG-1234', 'PKG- 1234', 'PKG-12 34'];
      for (const input of wrong) {
        const result = await TrackerService.getPackageStatus(input);
        assert.equal(result.success, false, `"${input}" should fail`);
        assert.equal(result.error, formatMessage, `"${input}" should report the format message`);
      }
    });

    test('should keep the empty-input message for empty input', async () => {
      const result = await TrackerService.getPackageStatus('');
      assert.equal(result.error, 'Please enter a tracking number.');
    });
  });

  describe('Async Contract', () => {
    test('should return a Promise', () => {
      const promise = TrackerService.getPackageStatus('PKG-1001');
      assert.ok(promise instanceof Promise);
      return promise;
    });

    test('should resolve with the same shape for a known number', async () => {
      const result = await TrackerService.getPackageStatus('PKG-1002');
      assert.deepEqual(result, {
        success: true,
        data: { trackingNumber: 'PKG-1002', status: 'In Transit' }
      });
    });

    test('should resolve (not reject) for bad input', async () => {
      const inputs = [null, undefined, 42, {}, '', '   ', 'UNKNOWN-999', 'PKG-12', 'PKG-9999'];
      for (const input of inputs) {
        const result = await TrackerService.getPackageStatus(input);
        assert.equal(result.success, false);
        assert.equal(typeof result.error, 'string');
      }
    });
  });

  describe('Sample Keys Helper', () => {
    test('should return list of all 4 sample tracking keys', () => {
      const samples = TrackerService.getSampleTrackingNumbers();
      assert.equal(samples.length, 4);
      assert.deepEqual(samples, ['PKG-1001', 'PKG-1002', 'PKG-1003', 'PKG-1004']);
    });
  });
});
