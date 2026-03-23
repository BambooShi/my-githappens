import { describe, expect, it } from 'vitest';

import {
  AVAILABILITY_CONFIG,
  PRIORITY_CONFIG,
  QUEUE_STATUS_CONFIG,
  QUEUE_STATUS_TRANSITIONS,
  getStatusConfig,
  getStatusConfigsByType,
  isStatusCompleted,
  isStatusUrgent,
  isValidTransition,
} from '../statusConfig.js';

describe('statusConfig utilities', () => {
  it('returns status config by type/status and handles unknown entries', () => {
    expect(getStatusConfig('queue', 'checked_in')).toEqual(QUEUE_STATUS_CONFIG.checked_in);
    expect(getStatusConfig('priority', 'high')).toEqual(PRIORITY_CONFIG.high);
    expect(getStatusConfig('availability', 'busy')).toEqual(AVAILABILITY_CONFIG.busy);
    expect(getStatusConfig('unknown', 'x')).toBeNull();
  });

  it('returns all configs by type or empty object', () => {
    expect(getStatusConfigsByType('queue')).toEqual(QUEUE_STATUS_CONFIG);
    expect(getStatusConfigsByType('priority')).toEqual(PRIORITY_CONFIG);
    expect(getStatusConfigsByType('badType')).toEqual({});
  });

  it('detects completion and urgency states', () => {
    expect(isStatusCompleted('queue', 'completed')).toBe(true);
    expect(isStatusCompleted('queue', 'in_service')).toBe(false);

    expect(isStatusUrgent('queue', 'cancelled')).toBe(true);
    expect(isStatusUrgent('priority', 'critical')).toBe(true);
    expect(isStatusUrgent('availability', 'available')).toBe(false);
  });

  it('validates queue status transitions', () => {
    expect(isValidTransition('checked_in', 'in_triage')).toBe(true);
    expect(isValidTransition('in_service', 'ready_discharge')).toBe(true);
    expect(isValidTransition('completed', 'in_service')).toBe(false);

    expect(QUEUE_STATUS_TRANSITIONS.cancelled).toEqual([]);
  });
});
