/**
 * StatusPill Component
 * Status badge with support for multiple status types.
 * 
 * This component supports:
 * - Queue statuses (checked_in, in_triage, assigned, etc.)
 * - Priority levels (low, medium, high, critical)
 * - Intake records (success, review, transcribing)
 * - Availability (available, busy, offline)
 * 
 * @example
 * // Queue status with icon
 * <StatusPill type="queue" status="in_service" showIcon={true} />
 * 
 * // Using as detail badge
 * <StatusPill type="queue" status="pending_assignment" variant="filled" />
 * 
 * 
 * Design Pattern Notes:
 * - Strategy Pattern: this module exposes multiple rendering strategies
 *   (`StatusPill`, `StatusPillCompact`, `StatusPillWithIcon`, `StatusBadgeGroup`)
 *   so each UI context can pick the right display behavior without branching everywhere.
 * - Factory Pattern (via `getStatusConfig` from `statusConfig`): configuration lookup
 *   is delegated instead of hardcoded in the component.
 *
 * Why this was used:
 * - The same status data must be rendered differently in tables, cards, and detail views.
 * - A single component with many `if/else` branches becomes hard to maintain.
 *
 * Problem it solves:
 * - Prevents duplicated status-render logic across nurse pages.
 * - Avoids inconsistent labels/colors/icons when backend status options evolve.
 *
 * Extensibility/Maintainability impact:
 * - New UI variants can be added as new strategies with minimal risk.
 * - New statuses are handled by updating configuration rather than rewriting component logic.
 */

import React from 'react';
import { Badge, Group, Text, Tooltip } from '@mantine/core';
import { getStatusConfig } from '@/utils/statusConfig';

/**
 * StatusPill Component
 * 
 * @param {Object} props
 * @param {string} props.type - Status type: 'queue', 'priority', 'intake', 'availability'
 * @param {string} props.status - The status value to display
 * @param {string} [props.variant='light'] - Badge variant: 'light', 'filled', 'outline', 'dot'
 * @param {string} [props.size='xs'] - Badge size: 'xs', 'sm', 'md', 'lg'
 * @param {boolean} [props.showIcon=false] - Whether to show the status icon
 * @param {boolean} [props.showTooltip=true] - Whether to show tooltip with description
 * @param {string} [props.className] - Custom CSS class
 * @param {function} [props.onClick] - Click handler
 * @returns {JSX.Element|null}
 */
export default function StatusPill({
  type = 'queue',
  status,
  variant = 'light',
  size = 'xs',
  showIcon = false,
  showTooltip = true,
  className,
  onClick,
}) {
  // Get configuration for this status
  const config = getStatusConfig(type, status);
  
  // Return null if status not found (prevents rendering unknown statuses)
  if (!config) {
    console.warn(`Unknown status: type="${type}", status="${status}"`);
    return null;
  }

  const { label, color, icon: Icon, description } = config;

  // Build badge content (label + optional icon)
  const badgeContent = (
    <Group gap={4} wrap="nowrap">
      {showIcon && Icon && (
        <Icon
          size={size === 'xs' ? 12 : size === 'sm' ? 14 : size === 'md' ? 16 : 18}
          stroke={2.5}
        />
      )}
      <Text size={size} fw={800} component="span">
        {label}
      </Text>
    </Group>
  );

  // Wrap in tooltip if description provided
  const BadgeElement = (
    <Badge
      variant={variant}
      color={color}
      radius="xl"
      size={size}
      fw={800}
      className={className}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default', textTransform: 'none' }}
    >
      {badgeContent}
    </Badge>
  );

  if (showTooltip && description) {
    return (
      <Tooltip label={description} withArrow>
        {BadgeElement}
      </Tooltip>
    );
  }

  return BadgeElement;
}

/**
 * StatusPillCompact Component
 * Minimal version showing only color-coded badge without text
 * Useful for tables or tight layouts
 * 
 * @param {Object} props
 * @param {string} props.type - Status type
 * @param {string} props.status - Status value
 * @returns {JSX.Element|null}
 */
export function StatusPillCompact({ type = 'queue', status }) {
  const config = getStatusConfig(type, status);
  
  if (!config) return null;

  const { label, color, description } = config;

  const badgeElement = (
    <Badge
      variant="dot"
      color={color}
      size="xs"
      radius="xl"
      leftSection={<div />}
      style={{ textTransform: 'none' }}
    >
      {label}
    </Badge>
  );

  if (description) {
    return (
      <Tooltip label={description} withArrow>
        {badgeElement}
      </Tooltip>
    );
  }

  return badgeElement;
}

/**
 * StatusPillWithIcon Component
 * Always shows icon and description
 * 
 * @param {Object} props
 * @param {string} props.type - Status type
 * @param {string} props.status - Status value
 * @param {string} [props.size='sm'] - Icon size
 * @returns {JSX.Element|null}
 */
export function StatusPillWithIcon({ type = 'queue', status, size = 'sm' }) {
  return (
    <StatusPill
      type={type}
      status={status}
      variant="light"
      size={size}
      showIcon={true}
      showTooltip={true}
    />
  );
}

/**
 * StatusBadgeGroup Component
 * Display multiple status badges in a group
 * 
 * @param {Object} props
 * @param {Array} props.statuses - Array of { type, status } objects
 * @param {string} [props.size='xs'] - Badge size
 * @returns {JSX.Element}
 */
export function StatusBadgeGroup({ statuses = [], size = 'xs' }) {
  return (
    <Group gap="xs">
      {statuses.map((item, idx) => (
        <StatusPill
          key={idx}
          type={item.type}
          status={item.status}
          size={size}
          showIcon={false}
        />
      ))}
    </Group>
  );
}