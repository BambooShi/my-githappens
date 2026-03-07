import axios from 'axios';
import '@mantine/core/styles.css';
import "./Dashboard.module.css";
import React, { useEffect, useState } from 'react';
import {
  Grid, Paper,
  Title,
  Text,
  Group,
  Button,
  Stack,
  Table,
  Divider,
  Box,
  ThemeIcon,
  SimpleGrid,
  Checkbox,
  Loader,
  Tabs,
  Card,
  Textarea,
} from '@mantine/core';
import { useNavigate } from 'react-router-dom';

// components
import { PastAppointmentCard } from '../../../components/patient/AppointmentCards';
import { DocumentCard } from '../../../components/patient/DocumentCards';

export default function PatientDashboard() {
    const navigate = useNavigate();
  // ===== Data (demo, replace with API data later) =====================================

  const recentRows = [
    {
      initials: 'JM',
      color: 'blue',
      name: 'James Miller',
      type: 'Handwritten Intake',
      time: '10:24 AM',
      status: 'success', // success | review | transcribing
      disabledAction: false,
    },
    {
      initials: 'SA',
      color: 'violet',
      name: 'Sarah Alvardo',
      type: 'Voice Note',
      time: '10:15 AM',
      status: 'transcribing',
      disabledAction: true,
    },
    {
      initials: 'RH',
      color: 'red',
      name: 'Robert Hughes',
      type: 'Consent Form',
      time: '09:42 AM',
      status: 'review',
      disabledAction: false,
    },
  ];

  const essentialDocs = [
    {
      title: 'Health Card',
      lines: ['Status: Verified', 'Last updated: Mar 1, 2026'],
      actionText: 'View Document',
    },
    {
      title: 'Insurance Information',
      lines: ['Provider: GreenShield', 'Plan: Standard Care'],
      actionText: 'Update Details',
    },
  ];

  const pastAppointments = [
    {
      title: 'General Checkup',
      date: 'Mar 02, 2026',
      doctor: 'Chen',
      room: '204',
    },
    {
      title: 'Follow-up Visit',
      date: 'Feb 20, 2026',
      doctor: 'Patel',
      room: '109',
    },
  ];

  function navigateToProfile() {
    // Implement navigation to profile page
    navigate('/patient/profile');
  }

  // ===== Page Sections =======================================================
  function ActionSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Title order={2}>Actions</Title>
        {/* <Button onClick={navigateToProfile}>View Profile</Button> */}
        <SimpleGrid cols={3}>
          <Card shadow="sm" padding="lg" radius="md">
            <Title order={3}>
              Patient Check-In
            </Title>
            <Text size="sm">Wait Time: 15 mins</Text>

            <Button fullWidth color="blue">Check In</Button>
          </Card>
          {/* <Card shadow="sm" padding="lg" radius="md">
            <Title order={3}>Add Document</Title>
            <Text size="sm">Records Added: 42</Text>

            <Button fullWidth color="blue">Add Document</Button>
          </Card> */}
          <Card shadow="sm" padding="lg" radius="md">
            <Title order={3}>Add Appointment</Title>
            <Text size="sm"> Next Appointment: Oct 12, 2024</Text>

            <Button fullWidth color="blue">Add Appointment</Button>
          </Card>
        </SimpleGrid>
      </Paper>
    )
  }

  function TranscribeSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Title order={2} style={{ paddingLeft: 5, paddingTop: 5 }}> Voice Symptom Note</Title>
        <Card shadow="sm" padding="lg" radius="md">
          <Grid>
            <Grid.Col span={{ base: 12, md: 5 }}> 
              <Text size="sm">Record your current health status</Text>
              <Button 
              fullWidth
              color="blue" 
              size="md"
              variant="gradient"
              gradient={{ from: 'blue', to: 'cyan', deg: 90 }}>
              Describe Your Symptoms
            </Button>
            <Text size="xs" fs="italic" c="dimmed">

              AI will automatically transcribe and structure your notes.
            </Text>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Text size="sm" fs="italic" c="dimmed">
              Transcribed Text (Editable)
            </Text>
            <Textarea
              variant="filled"
              size="lg"
              placeholder="No Text Transcribed."
            />
            <Button variant="transparent" size="compact-sm" c="blue" td="underline" fw={700}>
              Save to Voice Symptom Notes
            </Button>
          </Grid.Col>
        </Grid>
        </Card>
      </Paper>
    )
  }

  function DocumentSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Grid>
          <Grid.Col span={6}>
            <Title order={2}>Essential Documents</Title>
            <Button variant="transparent" size="compact-sm" c="blue" td="underline" fw={700}>
              View All
            </Button>
            <Stack gap="md">
              {essentialDocs.map((doc, i) => (
                <DocumentCard key={i} doc={doc} />
              ))}
            </Stack>
          </Grid.Col>
          
          <Grid.Col span={6}>
            <Title order={2}>Past Appointments</Title>
            <Button variant="transparent" size="compact-sm" c="blue" td="underline" fw={700}>
              View All
            </Button>

            <Stack gap="md">
              {pastAppointments.map((appt, i) => (
                <PastAppointmentCard key={i} appointment={appt} />
              ))}
            </Stack>
          </Grid.Col>
        </Grid>
      </Paper>
    )
  }

  // ===== Layout composition ======================================================

  return (
    <Box mx="auto" w="100%" px="md">
      <Stack gap="md">
        <ActionSection />
        <TranscribeSection />
        <DocumentSection />
      </Stack>
    </Box>
  );
}