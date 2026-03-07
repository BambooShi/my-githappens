import React from 'react';
import { Card, Text, Button, Stack } from '@mantine/core';
import styles from '../../pages/patient/Dashboard/Dashboard.module.css';

/**
 * DocumentCard - shows an essential document with arbitrary lines and optional action
 */
export function DocumentCard({ doc }) {
  const { title, lines = [], actionText } = doc;

  return (
    <Card
      shadow="sm"
      padding="lg"
      radius="md"
      withBorder
      className={styles.appointmentCard}
    >
      <Stack spacing="xs">
        <Text fw={700} size="md">
          {title}
        </Text>
        {lines.map((line, idx) => (
          <Text key={idx} size="sm">
            {line}
          </Text>
        ))}
        {actionText && (
          <Button variant="filled" color="blue" fullWidth>
            {actionText}
          </Button>
        )}
      </Stack>
    </Card>
  );
}
