/**
 * QueueSection Component
 * 
 * Extracts repeated status and queue section rendering into a
 * reusable, configurable component.
 * - Eliminates repeated .filter().map() and styling code
 * - Maintains consistent section appearance
 */

import React from 'react';
import { Box, Group, Text, Stack, Center, Alert } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import styles from './DailyQueue.module.css';

export const QueueSection = ({ 
  title, 
  dotColor, 
  patients, 
  renderCard,
}) => {
  if (patients.length === 0) {
    return null; // Don't render the section at all if there are no patients in this group
  }

  return (
    <Box>
      <Group gap="xs" mb="md">
        <Box 
          className={styles.sectionDot} 
          style={{ backgroundColor: dotColor }} 
        />
        <Text size="md" tt="uppercase" fw={900}>
          {title}
        </Text>
      </Group>
      <Stack gap="sm">
        {patients.map(renderCard)}
      </Stack>
    </Box>
  );
};

/**
 * EmptyQueueState Component
 * 
 * Single Responsibility: Displays the "no patients" message.
 */
export const EmptyQueueState = ({ hasAnyPatients, filterTab }) => {
  if (hasAnyPatients) {
    return null;
  }

  return (
    <Center py="xl">
      <Stack align="center" gap="sm">
        <IconAlertCircle size={48} color="gray" />
        <Text c="dimmed" size="lg" fw={600}>
          No patients to display
        </Text>
        <Text c="dimmed" size="sm">
          {filterTab === 'all'
            ? 'Add a patient to get started'
            : 'No patients in this section'}
        </Text>
      </Stack>
    </Center>
  );
};
