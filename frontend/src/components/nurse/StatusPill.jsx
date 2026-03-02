import React from 'react';
import { Badge } from '@mantine/core';

/**
 * Generic reusable status badge component
 * Supports different status types with custom labels and colors
 */
export default function StatusPill({ status, type = 'intake', size = 'xs' }) {
  const statusConfigs = {
    // Intake record statuses
    intake: {
      success: { color: 'green', label: 'Success' },
      review: { color: 'yellow', label: 'Needs Review' },
      transcribing: { color: 'orange', label: 'Transcribing' },
    },
    // Patient assignment statuses
    assignment: {
      unassigned: { color: 'yellow', label: 'Unassigned' },
      assigned: { color: 'green', label: 'Assigned' },
      inService: { color: 'blue', label: 'In Service' },
      completed: { color: 'gray', label: 'Completed' },
    },
    // Priority levels
    priority: {
      low: { color: 'green', label: 'Low' },
      medium: { color: 'orange', label: 'Medium' },
      high: { color: 'red', label: 'High' },
    },
    // Doctor availability
    availability: {
      available: { color: 'green', label: 'Available' },
      busy: { color: 'orange', label: 'Busy' },
      offline: { color: 'gray', label: 'Offline' },
    },
  };

  const config = statusConfigs[type]?.[status];
  
  if (!config) {
    return null;
  }

  return (
    <Badge 
      variant="light" 
      color={config.color} 
      radius="xl" 
      size={size} 
      tt="uppercase" 
      fw={800}
    >
      {config.label}
    </Badge>
  );
}