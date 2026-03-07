import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Paper,
  Title,
  Text,
  Group,
  Button,
  Stack,
  ThemeIcon,
  Box,
} from '@mantine/core';
import { IconMicrophone } from '@tabler/icons-react';
import { AppointmentCard, RecentNoteCard } from '../../../components/doctor/DashboardCards.jsx';

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const appointments = [
    {
      id: 1,
      initials: 'JD',
      color: 'red',
      name: 'John Doe',
      waitTime: 'Urgent · 24m',
      status: 'urgent',
      urgent: true,
    },
    {
      id: 2,
      initials: 'MT',
      color: 'red',
      name: 'Marcus Thorne',
      waitTime: 'Urgent · 15m',
      status: 'urgent',
      urgent: true,
    },
    {
      id: 3,
      initials: 'EL',
      color: 'yellow',
      name: 'Elena Lopez',
      waitTime: 'Pending · 42m',
      status: 'review',
      urgent: false,
    },
  ];

  const recentNotes = [
    {
      id: 1,
      name: 'Sarah Miller',
      time: '10:45 AM',
      snippet: 'Patient reports history of chronic migraines, prescribed magnesium...',
      status: 'FINALIZED',
    },
    {
      id: 2,
      name: 'David Chen',
      time: '09:15 AM',
      snippet: 'Post-op follow up for ACL reconstruction. Wound healing well...',
      status: 'PENDING REVIEW',
    },
    {
      id: 3,
      name: 'Amara Okafor',
      time: 'Yesterday',
      snippet: 'Routine physical examination. Lab tests ordered for metabolic panel...',
      status: 'FINALIZED',
    },
  ];

  return (
    <Box>
      {/* Quick Start Label */}
      <Text size="sm" fw={600} c="dimmed" mb="md" tt="uppercase" ls={0.5}>
        QUICK START
      </Text>

      {/* Quick-start section */}
      <Paper p="lg" radius="md" withBorder mb="xl">
        <Group justify="space-between" align="center">
          <Stack gap="sm">
            <Title order={2}>Ready for your next patient?</Title>
            <Text c="dimmed" size="md">
              Launch the AI Voice Scribe to start digitizing clinical notes in real-time.
            </Text>
          </Stack>
          <Button leftSection={<IconMicrophone size={16} />} color="blue" size="lg" onClick={() => navigate('/doctor/voice-scribe')}>
            New Post-Exam Voice Scribe
          </Button>
        </Group>
      </Paper>

      {/* Main grid: appointments left, notes right */}
      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stack gap="md">
            <Group justify="space-between" align="center">
              <Text size="sm" fw={600} c="dimmed" tt="uppercase" ls={0.5}>
                Priority Appointments
              </Text>
              <Button variant="subtle" size="sm">
                View Daily Queue
              </Button>
            </Group>
            <Stack gap="md">
              {appointments.map((apt) => (
                <AppointmentCard key={apt.id} appointment={apt} />
              ))}
            </Stack>
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Stack gap="md">
            <Group justify="space-between" align="center">
              <Text size="sm" fw={600} c="dimmed" tt="uppercase" ls={0.5}>
                Recent Notes
              </Text>
              <Button variant="subtle" size="sm">
                See All
              </Button>
            </Group>
            <Stack gap="md">{recentNotes.map((note) => (
                <RecentNoteCard key={note.id} note={note} />
              ))}
            </Stack>
          </Stack>
        </Grid.Col>
      </Grid>
    </Box>
  );
}
