import React from 'react';
import { Box, Text, Card, Group, Stack, Avatar, Button } from '@mantine/core';
import { IconCheck, IconClock, IconAlertCircle } from '@tabler/icons-react';
import styles from '../../pages/doctor/Dashboard/Dashboard.module.css';
import { useNavigate } from 'react-router-dom';

/**
 * StatusPill - Doctor Version
 * Shows urgency/status indicator for appointments with icon
 */
export function StatusPill({ status = 'success' }) {
  const statusLower = status.toLowerCase();
  
  const statusConfig = {
    finalized: { label: 'FINALIZED', color: 'green', icon: IconCheck },
    'pending review': { label: 'PENDING REVIEW', color: 'yellow', icon: IconClock },
    review: { label: 'PENDING REVIEW', color: 'yellow', icon: IconClock },
    urgent: { label: 'URGENT', color: 'red', icon: IconAlertCircle },
  };
  
  const config = statusConfig[statusLower] || statusConfig.finalized;
  const Icon = config.icon;
  
  // Map colors to specific hex values for inline icon styling
  const colorMap = {
    green: '#51cf66',
    yellow: '#ffd43b',
    red: '#ff6b6b',
  };
  
  return (
    <Group gap={4} style={{ alignItems: 'center' }}>
      <Icon size={16} style={{ color: colorMap[config.color] }} />
      <Text size="xs" fw={700} c={config.color}>{config.label}</Text>
    </Group>
  );
}

/**
 * AppointmentCard - Shows a single appointment in priority list
 */
export function AppointmentCard({ appointment }) {
  const navigate = useNavigate();
  const { id, patient, initials, color, name, waitTime, status, urgent } = appointment;

  console.log("Rendering AppointmentCard - Props:", { appointment }); // Debugging
  
  // Parse waitTime string (e.g., "Urgent · 24m" or "Pending · 42m")
  const [statusKeyword, timeStr] = waitTime.split(' · ');
  
  const getStatusColor = (keyword) => {
    if (keyword.toLowerCase() === 'urgent') return 'red';
    if (keyword.toLowerCase() === 'pending') return 'yellow';
    return 'gray';
  };
  
  const statusColor = getStatusColor(statusKeyword);

  const getPatientProfile = (appointmentId) => {
    navigate(`/doctor/patient-profile/${appointmentId}`);
  }

  const startSession = () => {
    navigate(`/doctor/sessions/${id}`, {
      state: {
        patientUserId: patient,
        patientName: name,
      },
    });
  };
  
  return (
    <Card shadow="sm" padding="lg" radius="md" withBorder>
      <Group justify="space-between" mb="md">
        <Group>
          <Avatar size="lg" color={color} radius="xl" name={initials} />
          <Stack gap={0}>
            <Text fw={700} size="md">{name}</Text>
            <Group gap={4}>
              <Text size="sm" c="dimmed">Wait Time:</Text>
              <Text size="sm" c={statusColor} fw={600}>
                {statusKeyword}
              </Text>
              <Text size="sm" c="dimmed">·</Text>
              <Text size="sm" c={statusColor} fw={600}>
                {timeStr}
              </Text>
            </Group>
          </Stack>
        </Group>
        <Button 
          size="md"
          variant="filled"
          className={styles.startSessionButton}
          onClick={startSession}
        >
          Start Session
        </Button>
        <Button 
          size="md"
          variant="filled"
          className={styles.startSessionButton}
          onClick={() => getPatientProfile(patient)}
        >
          View Profile
        </Button>
      </Group>
    </Card>
  );
}

/**
 * RecentNoteCard - Shows a recent note in the notes list
 */
export function RecentNoteCard({ note }) {
  const { name, time, snippet, status } = note;
  
  return (
    <Card shadow="xs" padding="lg" radius="md" withBorder>
      <Group justify="space-between">
        <Stack gap={4} style={{ flex: 1 }}>
          <Text fw={700} size="md">{name}</Text>
          <Text size="sm" c="dimmed">{snippet}</Text>
        </Stack>
        <Stack gap={4} align="flex-end">
          <Text size="sm" c="dimmed">{time}</Text>
          <StatusPill status={status.toLowerCase()} />
        </Stack>
      </Group>
    </Card>
  );
}
