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
          <Card shadow="sm" padding="lg" radius="md">
            <Title order={3}>Add Document</Title>
            <Text size="sm">Records Added: 42</Text>

            <Button fullWidth color="blue">Add Document</Button>
          </Card>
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
            <Grid.Col span={5}> 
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
          <Grid.Col span={7}>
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
            <SimpleGrid cols={1}>
              <Card shadow="sm" padding="lg" radius="md">
                <Title order={3}>Insurance ID Card</Title>
                <Text>Bluecross Shield</Text>
                <Text>Expires 3/15/2025</Text> 
              </Card>
              <Card shadow="sm" padding="lg" radius="md">
                <Title order={3}>Prescriptions</Title>
                  <Text>Active: 3</Text>
                  <Text>Inactive: 2</Text>
              </Card>
              <Card shadow="sm" padding="lg" radius="md">
                <Title order={3}>Treatment Plans</Title>
                  <Text>Active: 1</Text>
                  <Text>Inactive: 2</Text>
              </Card>
              <Card shadow="sm" padding="lg" radius="md">
                <Title order={3}>Voice Symptom Notes</Title>
                  <Text>Notes Added: 38</Text>
              </Card>
            </SimpleGrid>

            <Button fullWidth color="blue">View All Documents</Button>
          </Grid.Col>
          
          <Grid.Col span={6}>
            <Title order={2}>Past Appointments</Title>
            <Card shadow="sm" padding="lg" radius="md">
              <Title order={3}>General Consultation</Title>
              <Text>Oct 12, 2024</Text>
              <Text>Dr. Andrew Williams</Text>
              <Text>Room 402</Text>
              <Button variant="filled" color="blue">View Appointment Notes</Button>
            </Card>

            <Card shadow="sm" padding="lg" radius="md">
              <Title order={3}>Psychiatric Evaluation</Title>
              <Text>Aug 01, 2024</Text>
              <Text>Dr. Anthony Walter</Text>
              <Text>Room 102A</Text>
              <Button variant="filled" color="blue">View Appointment Notes</Button>
            </Card>

            <Card shadow="sm" padding="lg" radius="md">
              <Title order={3}>Physical Therapy</Title>
              <Text>May 29, 2024</Text>
              <Text>Dr. Angela Warner</Text>
              <Text>Room 304</Text>
              <Button variant="filled" color="blue">View Appointment Notes</Button>
            </Card>

            <Button fullWidth color="blue">View More</Button>
          </Grid.Col>
        </Grid>
      </Paper>
    )
  }

  // ===== Layout composition ======================================================

  return (
    <Grid gutter="md">
      <Grid.Col span={{ base: 12, lg: 8 }}>
        <Stack gap="md">
          <ActionSection />
          <TranscribeSection />
        </Stack>
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 4 }}>
        <DocumentSection />
      </Grid.Col>
    </Grid>
  );
}