import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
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
  // Demo data - replace with API calls later
  // const appointments = [
  //   {
  //     id: 1,
  //     initials: 'JD',
  //     color: 'red',
  //     name: 'John Doe',
  //     waitTime: 'Urgent · 24m',
  //     status: 'urgent',
  //     urgent: true,
  //   },
  //   {
  //     id: 2,
  //     initials: 'MT',
  //     color: 'red',
  //     name: 'Marcus Thorne',
  //     waitTime: 'Urgent · 15m',
  //     status: 'urgent',
  //     urgent: true,
  //   },
  //   {
  //     id: 3,
  //     initials: 'EL',
  //     color: 'yellow',
  //     name: 'Elena Lopez',
  //     waitTime: 'Pending · 42m',
  //     status: 'review',
  //     urgent: false,
  //   },
  // ];
  const [appointments, setAppointments] = useState([]);
  const [recentNotes, setRecentNotes] = useState([]);
  const navigate = useNavigate();
  
  const formatSessionTime = (checkInTime) => {
    if (!checkInTime) return '';
    const time = new Date(checkInTime);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const isToday = time.toDateString() === today.toDateString();
    const isYesterday = time.toDateString() === yesterday.toDateString();

    if (isToday) {
      return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (isYesterday) {
      return 'Yesterday';
    }
    return time.toLocaleDateString();
  };

  const formatSessionStatus = (isFinalized) => {
    return isFinalized ? 'FINALIZED' : 'PENDING REVIEW';
  };

  const fetchDoctorId = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/me/`, {
        headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.role !== 'doctor') {
          console.error('User is not a doctor');
          return null;
        }
        return data.user_id;
      } else {
        console.error('Failed to fetch doctor ID');
        return null;
      }
    } catch (error) {
      console.error('Error fetching doctor ID:', error);
      return null;
    }
  };

  useEffect(() => {
    // Fetch appointments from API
    const fetchAppointments = async () => {
      try {
        const doc_id = await fetchDoctorId();
        if (!doc_id) {
          console.error('Failed to fetch doctor ID');
          return;
        }
        const response = await fetch(`${import.meta.env.VITE_API_URL}/queue/doctor/${doc_id}`, {
          headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
        });
        if (response.ok) {
          const data = await response.json();
          console.log('Fetched appointments:', data); // Debugging
          // Transform API data to match the structure expected by AppointmentCard
          const transformedAppointments = data.map((apt) => ({
            id: apt.id,
            patient: apt.patient, // Store patient ID for profile navigation
            initials: apt.patient_name.split(' ').map(n => n[0]).join(''), // Get initials from name
            color: apt.urgent ? 'red' : 'yellow',
            name: apt.patient_name,
            waitTime: `${apt.urgent ? 'Urgent' : 'Pending'} · ${apt.wait_time_minutes}m`, // Assuming wait_time() is a method that calculates wait time in minutes
            // waitTime: `${apt.urgent ? 'Urgent' : 'Pending'} · ${apt.wait_time()}m`,
            status: apt.urgent ? 'urgent' : 'review',
            urgent: apt.urgent,
          }));
          setAppointments(transformedAppointments);
        } else {
          console.error('Failed to fetch appointments');
        }
      } catch (error) {
        console.error('Error fetching appointments:', error);
      }
    };

    // Fetch recent notes from archived sessions
    const fetchRecentNotes = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/doctor-patient-sessions/`, {
          headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
        });
        if (response.ok) {
          const data = await response.json();
          const sessions = Array.isArray(data.results) ? data.results : data;
          
          // Transform to recent notes format - limit to 3 most recent
          const notes = sessions.slice(0, 3).map((session) => ({
            id: session.sessionId,
            name: session.patientName,
            time: formatSessionTime(session.checkInTime),
            snippet: session.diagnosis?.primaryDiagnosis || 'No diagnosis available',
            status: formatSessionStatus(session.finalized_at !== null),
          }));
          
          setRecentNotes(notes);
        } else {
          console.error('Failed to fetch recent notes');
        }
      } catch (error) {
        console.error('Error fetching recent notes:', error);
      }
    };

    fetchAppointments();
    fetchRecentNotes();
  }, []);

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
