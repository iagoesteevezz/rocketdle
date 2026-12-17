import { describe, expect, it } from 'vitest';
import { MAX_WAIT_MS, nextCheckDelay, notifySupport, shouldAnnounce } from './notify';

describe('notifySupport', () => {
  it('reports missing API, insecure pages and the permission state', () => {
    expect(notifySupport({ hasNotification: false, isSecureContext: true })).toBe('unsupported');
    expect(notifySupport({ hasNotification: true, isSecureContext: false, permission: 'granted' })).toBe('insecure');
    expect(notifySupport({ hasNotification: true, isSecureContext: true, permission: 'denied' })).toBe('denied');
    expect(notifySupport({ hasNotification: true, isSecureContext: true, permission: 'granted' })).toBe('granted');
    expect(notifySupport({ hasNotification: true, isSecureContext: true })).toBe('default');
  });
});

describe('nextCheckDelay', () => {
  it('waits until just past midnight UTC when it is close', () => {
    const now = new Date(Date.UTC(2026, 11, 17, 23, 59, 0));
    expect(nextCheckDelay(now)).toBe(60_000 + 1500);
  });

  it('never waits longer than the cap', () => {
    const now = new Date(Date.UTC(2026, 11, 17, 3, 0, 0));
    expect(nextCheckDelay(now)).toBe(MAX_WAIT_MS);
  });
});

describe('shouldAnnounce', () => {
  it('stays quiet on the day the tab was opened', () => {
    expect(shouldAnnounce(20804, 20804, 0)).toBe(false);
  });

  it('announces a new day once', () => {
    expect(shouldAnnounce(20805, 20804, 20804)).toBe(true);
    expect(shouldAnnounce(20805, 20804, 20805)).toBe(false);
  });
});
