import React from 'react';
import { Card, Text, Button, Stack, Group } from '@mantine/core';
// reuse doctor dashboard styles for consistent card behaviour/hover
import styles from '../../pages/patient/Dashboard/Dashboard.module.css';

/**
 * PastAppointmentCard - displays a previously completed appointment
 */
export function PastAppointmentCard({ appointment }) {
  const { title, date, doctor, room } = appointment;

  return (
    <Card
      shadow="sm"
      padding="lg"
      radius="md"
      withBorder
      className={styles.appointmentCard}
    >
      <Stack spacing="xs">
        <Group position="apart">
          <Text fw={700} size="md">
            {title}
          </Text>
          <Text size="sm" c="dimmed">
            {date}
          </Text>
        </Group>
        <Text size="sm">Dr. {doctor}</Text>
        <Text size="sm">Room {room}</Text>
        <Button variant="filled" color="blue" fullWidth>
          View Appointment Notes
        </Button>
      </Stack>
    </Card>
  );
}

/* DocumentCard has been moved to its own file (DocumentCards.jsx) */
