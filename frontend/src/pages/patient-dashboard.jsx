import { useEffect, useState } from 'react'
import axios from 'axios'
import { Stack, Title, Text, Loader, SimpleGrid, Tabs, Divider, Card, Grid, Button, Textarea } from '@mantine/core'
import '@mantine/core/styles.css';

import { healthCheck } from '../services/api'
import "./globals.css";

// A health check component to verify frontend-backend connectivity
// To be changed to a proper Home page later
export function PatientDashboard() {
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    healthCheck()
      .then((res) => {
        setStatus(res.data.status)
        setMessage(res.data.message)
      })
      .catch((err) => {
        setStatus('error')
        setMessage('Failed to connect to backend')
        console.error('API fetch error:', err); // log
      })
  }, [])

  return (
    
    <Stack spacing="lg">

        <Tabs defaultValue="dashboard" orientation="vertical" color="blue">
          <Tabs.List>
            <Text order={1} className="tab-title" >One-Click Med</Text>
            <Text order={2} className="tab-title" size="sm" c="dimmed">Secure Patient Portal</Text>
            <div>&nbsp;</div>
            <Tabs.Tab value="dashboard">Dashboard</Tabs.Tab>
            <Tabs.Tab value="my-documents">My Documents</Tabs.Tab>
            <Tabs.Tab value="record-timeline">Record Timeline</Tabs.Tab>
            <Tabs.Tab value="treatment-plans">Treatment Plans</Tabs.Tab>
            <Tabs.Tab value="security-logs">Security Logs</Tabs.Tab>
          </Tabs.List>

          {/* Patient Dashboard Container */}
          <Tabs.Panel value="dashboard">
            <div className="dashboard-container">

            <Title order={1}>Patient Dashboard</Title>
            <Text c="dimmed">Welcome Back, (Name)</Text>
            <div>&nbsp;</div>
            
            {/* Actions */}
            <Title order={2}>Actions</Title>
            <SimpleGrid cols={3}>
              <Card shadow="sm" padding="lg" radius="md">
                <Title order={3}>
                  Patient Check-In
                </Title>
                <Text size="sm">Wait Time: 15 mins</Text>
                <div>&nbsp;</div>
                <Button fullWidth color="blue">Check In</Button>
              </Card>
              <Card shadow="sm" padding="lg" radius="md">
                <Title order={3}>Add Document</Title>
                <Text>Records Added: 42</Text>
                <div>&nbsp;</div>
                <Button fullWidth color="blue">Add Document</Button>
              </Card>
              <Card shadow="sm" padding="lg" radius="md">
                <Title order={3}>Add Appointment</Title>
                <Text>Oct 12, 2024</Text>
                <div>&nbsp;</div>
                <Button fullWidth color="blue">Add Appointment</Button>
              </Card>
            </SimpleGrid>

            {/* Voice Symptom Note */}
            <Card shadow="sm" padding="lg" radius="md">
              <Grid>
                <Grid.Col span={5}>
                  <Title order={3}>Voice Symptom Note</Title>
                  <Text size="sm">Record your current health status</Text>
                  <div>&nbsp;</div>
                  <Button 
                    fullWidth
                    color="blue" 
                    size="md"
                    variant="gradient"
                    gradient={{ from: 'blue', to: 'cyan', deg: 90 }}>
                    Describe Your Symptoms
                  </Button>
                  <Text size="xs" fs="italic" c="dimmed">
                    <div>&nbsp;</div>
                    AI will automatically transcribe and structure your notes.
                  </Text>
                </Grid.Col>
        
                <Grid.Col span={7}>
                  <Textarea
                    variant="filled"
                    size="xl"
                    label="Transcribed Text (Editable)"
                    placeholder="No Text Transcribed."
                  />
                  <Button variant="transparent" size="compact-sm" c="blue" td="underline" fw={700}>
                    Save to Voice Symptom Notes
                  </Button>
                </Grid.Col>
              </Grid>

            </Card>
            <div>&nbsp;</div>

            {/* Essential Documents */}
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
                <div>&nbsp;</div>
                <Button fullWidth color="blue">View All Documents</Button>
              </Grid.Col>

              {/* Past Appointment */}
              <Grid.Col span={6}>
                <Title order={2}>Past Appointments</Title>
                  <Card shadow="sm" padding="lg" radius="md">
                    <Title order={3}>General Consultation</Title>
                    <Text>Oct 12, 2024</Text>
                    <Text>Dr. Andrew Williams</Text>
                    <Text>Room 402</Text>
                    <Button variant="filled" color="blue">View Appointment Notes</Button>
                  </Card>
                  <div>&nbsp;</div>
                  <Card shadow="sm" padding="lg" radius="md">
                    <Title order={3}>Psychiatric Evaluation</Title>
                    <Text>Aug 01, 2024</Text>
                    <Text>Dr. Anthony Walter</Text>
                    <Text>Room 102A</Text>
                    <Button variant="filled" color="blue">View Appointment Notes</Button>
                  </Card>
                  <div>&nbsp;</div>
                  <Card shadow="sm" padding="lg" radius="md">
                    <Title order={3}>Physical Therapy</Title>
                    <Text>May 29, 2024</Text>
                    <Text>Dr. Angela Warner</Text>
                    <Text>Room 304</Text>
                    <Button variant="filled" color="blue">View Appointment Notes</Button>
                  </Card>
                  <div>&nbsp;</div>
                  <Button fullWidth color="blue">View More</Button>
              </Grid.Col>
            </Grid>
          
            </div>
          </Tabs.Panel>

          {/* Other Tabs */}
          <Tabs.Panel value="my-documents">n/a</Tabs.Panel>
          <Tabs.Panel value="record-timeline">n/a</Tabs.Panel>
          <Tabs.Panel value="treatment-plans">n/a</Tabs.Panel>
          <Tabs.Panel value="security-logs">n/a</Tabs.Panel>
        </Tabs>

      {/* conditional rendering based on status from API */}
      {status === 'loading' ? (
        <Loader variant="dots" />
      ) : (
        <>
          <Text>Status: {status}</Text>
          <Text>Message: {message}</Text>
        </>
      )}
    </Stack>
  )
} 