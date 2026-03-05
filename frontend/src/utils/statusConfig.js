/**
 * Status Configuration Module
 * Centralized definition of all status types, colors, labels, and icons.
 *
 * This module provides:
 * - Status mappings for different contexts (queue, priority, intake, etc.)
 * - Color schemes
 * - Icon associations
 * - Status transitions validation
 * 
 * 
 * Design Pattern Notes:
 * - Factory Pattern: `getStatusConfig()` and related helpers create an access layer
 *   for status metadata (instead of exposing raw component-level conditionals).
 * - Module Singleton: this config registry is loaded once and shared,
 *   acting as a single source of truth for status semantics across the frontend.
 *
 * Why this was used:
 * - Multiple screens need identical status metadata (label/color/icon/severity).
 * - Keeping this in each component caused drift and repeated updates.
 *
 * Problem it solves:
 * - Eliminates scattered hardcoded mappings and inconsistent visual behavior.
 * - Makes backend status changes easier to reflect in one place.
 *
 * Extensibility/Maintainability impact:
 * - Add or change a status in one registry entry and all consumers inherit it.
 * - Enables helpers (urgency checks, transition validation) without touching UI components.
 */

import {
  IconCheck,
  IconClock,
  IconAlertCircle,
  IconHourglass,
  IconFlask,
  IconDoorExit,
  IconX,
} from '@tabler/icons-react';

/**
 * Queue Status Configuration
 * Maps queue entry statuses to visual properties and metadata
 */
export const QUEUE_STATUS_CONFIG = {
  checked_in: {
    label: 'Checked In',
    color: 'blue',
    icon: IconCheck,
    description: 'Patient has checked in',
    severity: 0, // informational
  },
  in_triage: {
    label: 'In Triage',
    color: 'cyan',
    icon: IconClock,
    description: 'Nurse is performing triage',
    severity: 1, // low
  },
  pending_assignment: {
    label: 'Pending Assignment',
    color: 'yellow',
    icon: IconHourglass,
    description: 'Waiting to be assigned to a doctor',
    severity: 2, // medium
  },
  assigned: {
    label: 'Assigned',
    color: 'green',
    icon: IconCheck,
    description: 'Patient is assigned to a doctor',
    severity: 1, // low
  },
  in_service: {
    label: 'In Service',
    color: 'violet',
    icon: IconClock,
    description: 'Doctor is attending to patient',
    severity: 1, // low
  },
  awaiting_labs: {
    label: 'Awaiting Labs',
    color: 'orange',
    icon: IconFlask,
    description: 'Waiting for lab results',
    severity: 2, // medium
  },
  ready_discharge: {
    label: 'Ready for Discharge',
    color: 'teal',
    icon: IconDoorExit,
    description: 'Patient can be discharged',
    severity: 0, // informational
  },
  completed: {
    label: 'Completed',
    color: 'gray',
    icon: IconCheck,
    description: 'Visit is complete',
    severity: 0, // informational
  },
  cancelled: {
    label: 'Cancelled',
    color: 'red',
    icon: IconX,
    description: 'Visit was cancelled',
    severity: 3, // high
  },
};

/**
 * Priority Level Configuration
 * Maps priority levels to visual properties
 */
export const PRIORITY_CONFIG = {
  low: {
    label: 'Low',
    color: 'green',
    icon: null,
    severity: 0,
  },
  medium: {
    label: 'Medium',
    color: 'cyan',
    icon: null,
    severity: 1,
  },
  high: {
    label: 'High',
    color: 'orange',
    icon: IconAlertCircle,
    severity: 2,
  },
  critical: {
    label: 'Critical',
    color: 'red',
    icon: IconAlertCircle,
    severity: 3,
  },
};

/**
 * Intake/Transcription Status Configuration
 * Maps intake record statuses to visual properties
 */
export const INTAKE_STATUS_CONFIG = {
  success: {
    label: 'Success',
    color: 'green',
    icon: IconCheck,
    severity: 0,
  },
  review: {
    label: 'Needs Review',
    color: 'yellow',
    icon: IconAlertCircle,
    severity: 2,
  },
  transcribing: {
    label: 'Transcribing',
    color: 'orange',
    icon: IconClock,
    severity: 1,
  },
};

/**
 * Availability Status Configuration
 * Maps doctor/resource availability to visual properties
 */
export const AVAILABILITY_CONFIG = {
  available: {
    label: 'Available',
    color: 'green',
    icon: IconCheck,
    severity: 0,
  },
  busy: {
    label: 'Busy',
    color: 'orange',
    icon: IconClock,
    severity: 1,
  },
  offline: {
    label: 'Offline',
    color: 'gray',
    icon: IconX,
    severity: 2,
  },
};

/**
 * Status Configuration Registry
 * Central place to get configs for different status types
 */
export const STATUS_CONFIG_REGISTRY = {
  queue: QUEUE_STATUS_CONFIG,
  priority: PRIORITY_CONFIG,
  intake: INTAKE_STATUS_CONFIG,
  availability: AVAILABILITY_CONFIG,
};

/**
 * Get status configuration for a specific type and status
 * @param {string} statusType - Type of status (queue, priority, intake, availability)
 * @param {string} status - The specific status value
 * @returns {Object|null} Configuration object or null if not found
 */
export const getStatusConfig = (statusType, status) => {
  const normalizedType = statusType?.toLowerCase() || '';
  const normalizedStatus = status?.toLowerCase() || '';
  return STATUS_CONFIG_REGISTRY[normalizedType]?.[normalizedStatus] || null;
};

/**
 * Get all configurations for a status type
 * @param {string} statusType - Type of status
 * @returns {Object} All configurations for that type
 */
export const getStatusConfigsByType = (statusType) => {
  const normalizedType = statusType?.toLowerCase() || '';
  return STATUS_CONFIG_REGISTRY[normalizedType] || {};
};

/**
 * Check if a status is in a "success" or "completed" state
 * @param {string} statusType - Type of status
 * @param {string} status - The status value
 * @returns {boolean}
 */
export const isStatusCompleted = (statusType, status) => {
  const config = getStatusConfig(statusType, status);
  return config?.severity === 0 && 
    (status.toLowerCase().includes('completed') || status.toLowerCase().includes('success'));
};

/**
 * Check if a status indicates urgent/critical condition
 * @param {string} statusType - Type of status
 * @param {string} status - The status value
 * @returns {boolean}
 */
export const isStatusUrgent = (statusType, status) => {
  const config = getStatusConfig(statusType, status);
  return config?.severity >= 2;
};

/**
 * Get all valid transitions for a status
 * Can be extended for workflow validation
 */
export const QUEUE_STATUS_TRANSITIONS = {
  checked_in: ['in_triage', 'cancelled'],
  in_triage: ['pending_assignment', 'cancelled'],
  pending_assignment: ['assigned', 'cancelled'],
  assigned: ['in_service', 'cancelled'],
  in_service: ['awaiting_labs', 'ready_discharge', 'completed', 'cancelled'],
  awaiting_labs: ['in_service', 'ready_discharge', 'completed', 'cancelled'],
  ready_discharge: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

/**
 * Validate if a status transition is allowed
 * @param {string} fromStatus - Current status
 * @param {string} toStatus - Desired status
 * @returns {boolean}
 */
export const isValidTransition = (fromStatus, toStatus) => {
  const normalizedFrom = fromStatus?.toLowerCase() || '';
  const normalizedTo = toStatus?.toLowerCase() || '';
  return QUEUE_STATUS_TRANSITIONS[normalizedFrom]?.includes(normalizedTo) ?? false;
};
